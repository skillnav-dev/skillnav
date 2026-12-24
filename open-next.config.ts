import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";

export default defineCloudflareConfig({
  // Read R2 directly. withRegionalCache() re-reads and rewrites the whole page
  // on every hit, which doubles the CPU time of a cached page.
  incrementalCache: r2IncrementalCache,
  queue: doQueue,
  // Serve cached pages without loading the Next.js server, to save CPU time.
  enableCacheInterception: true,
});
