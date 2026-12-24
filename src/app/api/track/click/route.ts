import { NextRequest } from "next/server";

/**
 * Records an outbound link click in Supabase (issue #53).
 * Called via navigator.sendBeacon from src/lib/track.ts; always answers 204
 * so analytics never affects the page.
 */

const EVENT_RE = /^[a-z0-9_]{1,64}$/;

function str(value: unknown, max: number): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const s = String(value).trim();
  return s ? s.slice(0, max) : null;
}

export async function POST(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const done = new Response(null, { status: 204 });
  if (!url || !key) {
    console.error("[outbound_clicks] missing configuration");
    return done;
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(await request.text());
  } catch {
    return done;
  }

  if (!body || typeof body !== "object") return done;
  const event = str(body.event, 64);
  const copy = event === "skill_install_copy" || event === "mcp_install_copy";
  if (!event || !EVENT_RE.test(event) || (!copy && !event.endsWith("_outbound_click"))) {
    return done;
  }

  // Store only the kind of copy, never the command or source page.
  const row = copy ? { event } : {
    event,
    // Topic and HackerAgain links send kind/target and category/slug instead
    // of tab/model_or_item; keep their link identity so the report can tell
    // which outbound or affiliate link was clicked.
    tab: str(body.tab ?? body.kind ?? body.category, 64),
    provider: str(body.provider, 128),
    item: str(body.model_or_item ?? body.item ?? body.target ?? body.slug, 256),
    is_affiliate: body.is_affiliate === true || body.is_affiliate === "true",
    path: str(body.path, 512),
  };

  try {
    const result = await fetch(`${url}/rest/v1/outbound_clicks`, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(row),
    });
    if (!result.ok) {
      console.error("[outbound_clicks] insert rejected", result.status);
    }
  } catch {
    // Never log request data, credentials, or the upstream response body.
    console.error("[outbound_clicks] insert unavailable");
  }
  return done;
}
