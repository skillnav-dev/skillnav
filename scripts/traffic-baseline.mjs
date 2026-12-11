#!/usr/bin/env node
/**
 * Weekly traffic baseline (issue #53).
 * Pulls Umami + Google Search Console numbers, submits the sitemap to Google,
 * pushes recent URLs to Baidu, and appends one row to the weekly table in
 * docs/operations-manual.md §7.5 (between the traffic-weekly markers).
 *
 * Every source is optional: a missing secret or a failed call leaves "—" in
 * that column and a warning, so one broken source never blocks the others.
 *
 * Env:
 *   UMAMI_API_KEY, UMAMI_WEBSITE_ID       Umami Cloud
 *   GSC_SERVICE_ACCOUNT_JSON              Google service account key (whole JSON)
 *   GSC_SITE_URL                          default https://skillnav.dev/ (or sc-domain:skillnav.dev)
 *   BAIDU_PUSH_TOKEN                      百度普通收录 API token
 *   BAIDU_PUSH_LIMIT                      default 10 (new sites get a small daily quota)
 *
 * Flags: --dry-run  print the row, do not write the file
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  umamiStats,
  umamiEventSplit,
  gscReport,
  baiduPush,
  sitemapEntries,
} from "./lib/traffic-sources.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MANUAL_PATH = join(ROOT, "docs/operations-manual.md");
const END_MARKER = "<!-- traffic-weekly:end -->";
const SITE = "https://skillnav.dev";
const SITEMAP_URL = `${SITE}/sitemap.xml`;
const DAY = 86_400_000;
const DRY_RUN = process.argv.includes("--dry-run");

const env = process.env;
const warnings = [];

/** Runs a source; on failure records a warning and returns null. */
async function attempt(label, needed, fn) {
  if (!needed.every((k) => env[k])) {
    warnings.push(`${label}: skipped, missing ${needed.filter((k) => !env[k]).join(", ")}`);
    return null;
  }
  try {
    return await fn();
  } catch (err) {
    warnings.push(`${label}: ${err.message}`);
    return null;
  }
}

// Windows end at today 00:00 Asia/Shanghai, so a run on Monday covers Mon–Sun.
const cstOffset = 8 * 3600_000;
const endAt = Math.floor((Date.now() + cstOffset) / DAY) * DAY - cstOffset;
const runDate = new Date(endAt + cstOffset).toISOString().slice(0, 10);
const ymd = (ms) => new Date(ms + cstOffset).toISOString().slice(0, 10);

const umamiArgs = { apiKey: env.UMAMI_API_KEY, websiteId: env.UMAMI_WEBSITE_ID, endAt };
const UMAMI_ENV = ["UMAMI_API_KEY", "UMAMI_WEBSITE_ID"];

const week = await attempt("Umami 7d", UMAMI_ENV, () =>
  umamiStats({ ...umamiArgs, startAt: endAt - 7 * DAY }),
);
const month = await attempt("Umami 30d", UMAMI_ENV, () =>
  umamiStats({ ...umamiArgs, startAt: endAt - 30 * DAY }),
);
const clicks = await attempt("Umami clicks", UMAMI_ENV, () =>
  umamiEventSplit({
    ...umamiArgs,
    startAt: endAt - 7 * DAY,
    event: "model_outbound_click",
    property: "is_affiliate",
  }),
);

// GSC data lags 2-3 days; use the 28 days ending 3 days before the window end.
const gsc = await attempt("GSC", ["GSC_SERVICE_ACCOUNT_JSON"], () =>
  gscReport({
    serviceAccountJson: env.GSC_SERVICE_ACCOUNT_JSON,
    siteUrl: env.GSC_SITE_URL || `${SITE}/`,
    sitemapUrl: SITEMAP_URL,
    startDate: ymd(endAt - 31 * DAY),
    endDate: ymd(endAt - 4 * DAY),
    submit: !DRY_RUN,
  }),
);

const baidu = await attempt("Baidu push", ["BAIDU_PUSH_TOKEN"], async () => {
  const limit = Number(env.BAIDU_PUSH_LIMIT || 10);
  const urls = (await sitemapEntries(SITEMAP_URL)).slice(0, limit).map((e) => e.loc);
  if (DRY_RUN) return { success: 0, remain: null, planned: urls.length };
  return baiduPush({ token: env.BAIDU_PUSH_TOKEN, site: SITE, urls });
});

const v = (x) => (x === null || x === undefined ? "—" : String(x));
const row = [
  runDate,
  v(week?.visitors),
  v(week?.pageviews),
  v(month?.visitors),
  v(month?.pageviews),
  v(clicks?.true),
  v(clicks?.false),
  v(gsc?.pagesWithImpressions),
  v(gsc?.clicks),
  v(gsc?.impressions),
  v(gsc?.sitemapSubmitted),
  baidu ? `${baidu.success}/${v(baidu.remain)}` : "—",
];
const line = `| ${row.join(" | ")} |`;

console.log(line);
for (const w of warnings) console.warn(`⚠️  ${w}`);

if (!DRY_RUN) {
  const doc = readFileSync(MANUAL_PATH, "utf8");
  if (!doc.includes(END_MARKER)) throw new Error(`Marker ${END_MARKER} not found in ${MANUAL_PATH}`);
  if (doc.includes(`| ${runDate} |`)) {
    console.log(`Row for ${runDate} already exists, not writing.`);
  } else {
    writeFileSync(MANUAL_PATH, doc.replace(END_MARKER, `${line}\n${END_MARKER}`));
    console.log(`Appended row for ${runDate}.`);
  }
}

// Fail the job only when every source failed, so Slack flags a real outage.
if ([week, month, clicks, gsc, baidu].every((x) => x === null)) process.exit(1);
