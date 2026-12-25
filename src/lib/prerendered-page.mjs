// Serves pages that were rendered at build time straight from static assets.
// Rendering a long article in the Worker takes far more than the free plan's
// 10 ms CPU limit, so scripts/stage-prerendered-pages.mjs copies the finished
// pages into the assets and the Worker only forwards them.

// Paths under /cdn-cgi/ are reachable by the Worker but not by visitors.
export const PAGES_DIR = "cdn-cgi/_pages";

const PAGE_PATH = /^\/((?:articles|mcp|en\/mcp)\/[a-z0-9][a-z0-9-]*)$/;
const VARY =
  "RSC, Next-Router-State-Tree, Next-Router-Prefetch, Next-Router-Segment-Prefetch";

/** Asset path of a page file, or null when the page type is not staged. */
export function pageAsset(pathname, kind) {
  const match = PAGE_PATH.exec(pathname);
  return match ? `${PAGES_DIR}/${match[1]}.${kind}` : null;
}

/**
 * Returns the prerendered response, or undefined when the page is not staged
 * (for example an article published after the last deploy).
 */
export async function prerenderedPage(request, assets) {
  if (!["GET", "HEAD"].includes(request.method)) return;
  const isRsc = request.headers.has("rsc");
  const segment = isRsc && request.headers.get("next-router-segment-prefetch");
  const kind = segment ? "segments.json" : isRsc ? "rsc.txt" : "html.txt";
  const path = pageAsset(new URL(request.url).pathname, kind);
  if (!path) return;

  // Always GET: a HEAD response has no body to read segments from.
  const asset = await assets.fetch(`http://assets.local/${path}`);
  if (!asset.ok) {
    await asset.body?.cancel();
    return;
  }

  const headers = new Headers({
    "Content-Type": isRsc ? "text/x-component" : "text/html; charset=utf-8",
    // Every deploy replaces the page, so clients must ask again.
    "Cache-Control": "public, max-age=0, must-revalidate",
    Vary: VARY,
    "x-nextjs-prerender": "1",
    "x-nextjs-stale-time": "300",
    "x-skillnav-static": "1",
  });
  let body = asset.body;
  if (segment) {
    const segments = await asset.json();
    // Unknown segment: let Next.js answer it.
    if (!Object.hasOwn(segments, segment)) return;
    body = segments[segment];
    headers.set("x-nextjs-postponed", "2");
  }
  if (request.method === "HEAD") {
    if (!segment) await asset.body?.cancel();
    body = null;
  }
  return new Response(body, { headers });
}
