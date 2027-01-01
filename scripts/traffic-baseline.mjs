#!/usr/bin/env node
import { appendFileSync } from "node:fs";
/**
 * Weekly traffic baseline (issue #53).
 * Pulls Cloudflare Web Analytics, outbound clicks from Supabase and Google
 * Search Console numbers, submits the sitemap to Google,
 * pushes the day's batch of selection pages to Baidu, and appends one row to the weekly table in
 * docs/operations-manual.md §7.5 (between the traffic-weekly markers).
 *
 * Every source is optional: a missing secret or a failed call leaves "—" in
 * that column and a warning, so one broken source never blocks the others.
 *
 * Env:
 *   CF_ANALYTICS_TOKEN, CLOUDFLARE_ACCOUNT_ID   Cloudflare Web Analytics (Account Analytics: Read)
 *   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY   outbound_clicks
 *   GSC_OAUTH_JSON                        Google OAuth token from scripts/gsc-auth.mjs (preferred)
 *   GSC_SERVICE_ACCOUNT_JSON              or a Google service account key (whole JSON)
 *   GSC_SITE_URL                          default https://skillnav.dev/ (or sc-domain:skillnav.dev)
 *   BAIDU_PUSH_TOKEN                      百度普通收录 API token
 *   BAIDU_PUSH_LIMIT                      default 10 (new sites get a small daily quota)
 *
 * Also writes docs/ops-data/traffic-detail/<date>.md (top pages, referrers,
 * click breakdown, GSC top pages/queries) for the scheduled ops review.
 *
 * Flags: --dry-run  print the row and detail, do not write files
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  cloudflareRum,
  outboundClickSplit,
  gscReport,
  baiduPush,
  sitemapEntries,
} from "./lib/traffic-sources.mjs";
import { dailyBatch } from "./lib/push-priority.mjs";
import { cloudflareTop, outboundClickDetail, gscTop, renderDetail } from "./lib/traffic-detail.mjs";

import { qualityReport } from "./lib/traffic-quality.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MANUAL_PATH = join(ROOT, "docs/operations-manual.md");
const DETAIL_DIR = join(ROOT, "docs/ops-data/traffic-detail");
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

const cfArgs = {
  apiToken: env.CF_ANALYTICS_TOKEN,
  accountId: env.CLOUDFLARE_ACCOUNT_ID,
  host: "skillnav.dev",
  endAt,
};
const CF_ENV = ["CF_ANALYTICS_TOKEN", "CLOUDFLARE_ACCOUNT_ID"];

const week = await attempt("Cloudflare 7d", CF_ENV, () =>
  cloudflareRum({ ...cfArgs, startAt: endAt - 7 * DAY }),
);
const month = await attempt("Cloudflare 30d", CF_ENV, () =>
  cloudflareRum({ ...cfArgs, startAt: endAt - 30 * DAY }),
);
const clicks = await attempt(
  "Outbound clicks",
  ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"],
  () =>
    outboundClickSplit({
      supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL,
      serviceKey: env.SUPABASE_SERVICE_ROLE_KEY,
      event: "model_outbound_click",
      startAt: endAt - 7 * DAY,
      endAt,
    }),
);

// GSC data lags 2-3 days; use the 28 days ending 3 days before the window end.
const GSC_ENV = env.GSC_OAUTH_JSON ? ["GSC_OAUTH_JSON"] : ["GSC_SERVICE_ACCOUNT_JSON"];
const gsc = await attempt("GSC", GSC_ENV, () =>
  gscReport({
    credentialJson: env.GSC_OAUTH_JSON || env.GSC_SERVICE_ACCOUNT_JSON,
    siteUrl: env.GSC_SITE_URL || `${SITE}/`,
    sitemapUrl: SITEMAP_URL,
    startDate: ymd(endAt - 31 * DAY),
    endDate: ymd(endAt - 4 * DAY),
    submit: !DRY_RUN,
  }),
);

const baidu = await attempt("Baidu push", ["BAIDU_PUSH_TOKEN"], async () => {
  const limit = Number(env.BAIDU_PUSH_LIMIT || 10);
  const urls = dailyBatch(await sitemapEntries(SITEMAP_URL), limit);
  if (DRY_RUN) return { success: 0, remain: null, planned: urls.length };
  return baiduPush({ token: env.BAIDU_PUSH_TOKEN, site: SITE, urls });
});

const v = (x) => (x === null || x === undefined ? "—" : String(x));
const row = [
  runDate,
  v(week?.visits),
  v(week?.pageviews),
  v(month?.visits),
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
  // A re-run on the same day (e.g. after adding a secret) replaces that day's row.
  const sameDay = new RegExp(`^\\| ${runDate} \\|.*$`, "m");
  if (sameDay.test(doc)) {
    writeFileSync(MANUAL_PATH, doc.replace(sameDay, line));
    console.log(`Replaced row for ${runDate}.`);
  } else {
    writeFileSync(MANUAL_PATH, doc.replace(END_MARKER, `${line}\n${END_MARKER}`));
    console.log(`Appended row for ${runDate}.`);
  }
}

// ---------- Detail page for the ops review ----------

/** Like attempt(), but returns { error } so the detail page can say why a section is empty. */
async function detail(needed, fn) {
  const missing = needed.filter((k) => !env[k]);
  if (missing.length) return { error: `缺少 ${missing.join(", ")}` };
  try {
    return await fn();
  } catch (err) {
    return { error: String(err.message).slice(0, 200) };
  }
}

const SUPA_ENV = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"];
const weekArgs = { ...cfArgs, startAt: endAt - 7 * DAY };
const detailMd = renderDetail({
  runDate,
  window: `${ymd(endAt - 7 * DAY)} 至 ${ymd(endAt - DAY)}`,
  pages: await detail(CF_ENV, () => cloudflareTop({ ...weekArgs, dimension: "requestPath" })),
  referrers: await detail(CF_ENV, () => cloudflareTop({ ...weekArgs, dimension: "refererHost" })),
  devices: await detail(CF_ENV, () => cloudflareTop({ ...weekArgs, dimension: "deviceType" })),
  clicks: await detail(SUPA_ENV, () =>
    outboundClickDetail({
      supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL,
      serviceKey: env.SUPABASE_SERVICE_ROLE_KEY,
      startAt: endAt - 7 * DAY,
      endAt,
    }),
  ),
  gsc: await detail(GSC_ENV, () =>
    gscTop({
      credentialJson: env.GSC_OAUTH_JSON || env.GSC_SERVICE_ACCOUNT_JSON,
      siteUrl: env.GSC_SITE_URL || `${SITE}/`,
      startDate: ymd(endAt - 31 * DAY),
      endDate: ymd(endAt - 4 * DAY),
    }),
  ),
});

let quality;
try {
  quality = await qualityReport({ ...cfArgs, apiToken: env.CF_TRAFFIC_READ_TOKEN || cfArgs.apiToken });
} catch (error) {
  const reason = /^(Analytics Engine HTTP \d+|未配置 Analytics Engine 读取凭据|无分类数据，检查部署和写入|分类数据格式异常)$/.test(error.message)
    ? error.message : "查询异常";
  quality = { complete: false, md: "## 访问质量与抓取\n\n⚠️ 分类数据不可用（" + reason + "），不能视为零流量。" };
}
if (!quality.complete) console.warn("::warning::Traffic classification incomplete. Check binding, dataset and read permissions.");
if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, quality.md + "\n");
const report = detailMd.replace(/^(# [^\n]+\n)/, "$1\n" + quality.md + "\n");
if (DRY_RUN) {
  console.log(`\n${report}`);
} else {
  mkdirSync(DETAIL_DIR, { recursive: true });
  writeFileSync(join(DETAIL_DIR, `${runDate}.md`), report);
  console.log(`Wrote docs/ops-data/traffic-detail/${runDate}.md`);
}

// Fail the job only when every source failed, so Slack flags a real outage.
if ([week, month, clicks, gsc, baidu].every((x) => x === null)) process.exit(1);
