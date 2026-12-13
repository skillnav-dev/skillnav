import { NextRequest, NextResponse } from "next/server";
import { siteConfig } from "@/lib/constants";
import {
  createConfirmToken,
  getNewsletterEnv,
  normalizeEmail,
  sendConfirmEmail,
} from "@/lib/newsletter";

/**
 * POST /api/newsletter/subscribe — step 1 of double opt-in (ADR-010).
 * Sends a confirm link; nothing is stored until the reader clicks it.
 * The answer never says whether an address is already subscribed.
 */

const SOURCE_RE = /^[a-z0-9_-]{1,32}$/;

export async function POST(request: NextRequest) {
  const env = getNewsletterEnv();
  if (!env) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  // Honeypot: real readers never see or fill this field.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  const email = normalizeEmail(body.email);
  if (!email) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }
  const source =
    typeof body.source === "string" && SOURCE_RE.test(body.source)
      ? body.source
      : "unknown";

  const token = await createConfirmToken(email, source, env.secret);
  const confirmUrl = `${siteConfig.url}/api/newsletter/confirm?token=${encodeURIComponent(token)}`;
  const sent = await sendConfirmEmail(env, email, confirmUrl);
  if (!sent) {
    return NextResponse.json({ error: "send_failed" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
