#!/usr/bin/env node
/**
 * Daily Baidu push of selection pages (普通收录 API). The weekly traffic
 * baseline pushes the same day's batch for its own report, so on Mondays this
 * run finds the quota used up and sends nothing more.
 *
 * Env: BAIDU_PUSH_TOKEN, BAIDU_PUSH_LIMIT (default 10)
 * Flags: --dry-run  print the batch without sending
 */

import { baiduPush, sitemapEntries } from "./lib/traffic-sources.mjs";
import { dailyBatch } from "./lib/push-priority.mjs";

const SITE = "https://skillnav.dev";
const token = process.env.BAIDU_PUSH_TOKEN;
const dryRun = process.argv.includes("--dry-run");

if (!token && !dryRun) {
  console.log("BAIDU_PUSH_TOKEN is not set, nothing pushed.");
} else {
  const urls = dailyBatch(await sitemapEntries(`${SITE}/sitemap.xml`), Number(process.env.BAIDU_PUSH_LIMIT || 10));
  console.log(urls.join("\n"));
  // Never print the raw error: the request URL carries the token.
  if (!dryRun) {
    try {
      const { success, remain } = await baiduPush({ token, site: SITE, urls });
      console.log(`Baidu accepted ${success}, quota left ${remain}`);
    } catch (err) {
      console.error(`Baidu push failed: ${String(err.message).replaceAll(token.trim(), "***").slice(0, 300)}`);
      process.exitCode = 1;
    }
  }
}
