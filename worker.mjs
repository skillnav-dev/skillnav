import app from "./.open-next/worker.js";
import { trafficEvent, isInternal } from "./src/lib/traffic.mjs";
export * from "./.open-next/worker.js";

const worker = {
  ...app,
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    const signal = path === "/api/traffic/engaged";
    const internal = request.headers.get("x-skillnav-internal") === "1";
    if (path === "/api/track/click" && isInternal(request.headers)) {
      return new Response(null, { status: 204 });
    }
    const response = signal ? new Response(null, { status: 204 }) : await app.fetch(request, env, ctx);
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
