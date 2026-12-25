import { previewAsset } from "./src/lib/preview-asset.mjs";
import { prerenderedPage } from "./src/lib/prerendered-page.mjs";
import app from "./.open-next/worker.js";
import { trafficEvent, isInternal } from "./src/lib/traffic.mjs";
export * from "./.open-next/worker.js";

const worker = {
  ...app,
  async fetch(request, env, ctx) {
    const preview = previewAsset(request, env.ASSETS);
    if (preview) return preview;
    const path = new URL(request.url).pathname;
    // Relative links in imported READMEs can point to nested paths with no
    // corresponding app route. Avoid booting the SSR renderer for those files.
    if (["GET", "HEAD"].includes(request.method) &&
        /^\/(skills|mcp)\/(?:[^/]+\/)+[^/]+\.md$/i.test(path)) {
      return new Response(null, { status: 404 });
    }
    const signal = path === "/api/traffic/engaged";
    const internal = request.headers.get("x-skillnav-internal") === "1";
    if (path === "/api/track/click" && isInternal(request.headers)) {
      return new Response(null, { status: 204 });
    }
    const response = signal
      ? new Response(null, { status: 204 })
      : (await prerenderedPage(request, env.ASSETS)) ?? (await app.fetch(request, env, ctx));
    try {
      const event = trafficEvent(request, response, signal);
      if (event) {
        const region = request.cf?.country === "SG" ? "SG" : "other";
        env.TRAFFIC.writeDataPoint({ indexes: [event[0]], blobs: [...event, region] });
      }
    } catch {
      console.warn("[traffic] measurement unavailable");
    }
    if (internal && response.headers.get("content-type")?.startsWith("text/html")) {
      // Mark this browser context before any client analytics loads.
      const marked = new Response(response.body, response);
      marked.headers.append("Set-Cookie", "sn_internal=1; Path=/; Secure; SameSite=Lax");
      marked.headers.set("Cache-Control", "private, no-store");
      return marked;
    }
    return response;
  },
};
export default worker;
