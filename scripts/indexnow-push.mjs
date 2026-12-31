#!/usr/bin/env node
/**
 * Submit sitemap URLs to IndexNow (Bing, Yandex, Seznam, Naver share it).
 * Bing's index also feeds ChatGPT search and Copilot, so this is our main
 * fast-discovery path outside Google/Baidu.
 *
 * The key is public by design: it must be served at /<key>.txt (public/).
 *
 * Flags:
 *   --all        submit every sitemap URL (first run, or after big changes)
 *   --priority   submit selection pages only (after changing their titles or copy)
 *   --days N     submit URLs with lastmod in the last N days (default 3)
 *   --dry-run    print what would be sent
 */

import { priorityUrls } from "./lib/push-priority.mjs";
import { sitemapEntries } from "./lib/traffic-sources.mjs";

const SITE = "https://skillnav.dev";
const HOST = "skillnav.dev";
const KEY = "9093912a647408bb122f6b7801a37a7c";
const ENDPOINT = "https://api.indexnow.org/indexnow";
const BATCH = 10_000; // protocol maximum per request
const DAY = 86_400_000;

// Hubs whose content changes daily but carry no lastmod in the sitemap.
const ALWAYS = ["/", "/models", "/models/leaderboard", "/articles", "/mcp", "/trending"];

const args = process.argv.slice(2);
const all = args.includes("--all");
const priority = args.includes("--priority");
const dryRun = args.includes("--dry-run");
const daysIdx = args.indexOf("--days");
const days = daysIdx >= 0 ? Number(args[daysIdx + 1]) : 3;

async function main() {
  const entries = await sitemapEntries(`${SITE}/sitemap.xml`);
  const since = Date.now() - days * DAY;
  const picked = all
    ? entries.map((e) => e.loc)
    : priority
      ? priorityUrls(entries)
    : entries.filter((e) => e.lastmod && Date.parse(e.lastmod) >= since).map((e) => e.loc);
  const urls = [...new Set([...ALWAYS.map((p) => `${SITE}${p === "/" ? "" : p}`), ...picked])];

  console.log(`Sitemap ${entries.length} URLs; submitting ${urls.length} (${all ? "all" : priority ? "priority" : `last ${days}d`})`);
  if (dryRun) {
    console.log(urls.slice(0, 20).join("\n"));
    return;
  }

  for (let i = 0; i < urls.length; i += BATCH) {
    const urlList = urls.slice(i, i + BATCH);
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
      signal: AbortSignal.timeout(60_000),
    });
    const text = await res.text();
    // 200 = accepted, 202 = accepted pending key validation
    if (res.status !== 200 && res.status !== 202) {
      throw new Error(`IndexNow ${res.status}: ${text.slice(0, 300)}`);
    }
    console.log(`Batch ${i / BATCH + 1}: ${urlList.length} URLs → ${res.status}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
