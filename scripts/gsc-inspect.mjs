#!/usr/bin/env node
/**
 * Google index status for a sample of sitemap URLs (Search Console URL
 * Inspection API, quota 2,000/day). Writes docs/ops-data/index-status/<date>.md
 * so the ops review can see whether pages are indexed, merely crawled, or
 * not yet discovered, per section.
 *
 * Env: GSC_OAUTH_JSON (or GSC_SERVICE_ACCOUNT_JSON), GSC_SITE_URL (optional)
 * Flags: --per-section N (default 8)  --dry-run
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  getJson,
  googleAccessToken,
  sitemapEntries,
} from "./lib/traffic-sources.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://skillnav.dev";
const INSPECT =
  "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect";

// Money and hub pages always inspected, whatever the sample picks.
const KEY_PATHS = [
  "/",
  "/models",
  "/models/leaderboard",
  "/models/free",
  "/models/coding-plans",
  "/models/best",
  "/models/compare",
  "/topics/ai-coding",
  "/mcp",
  "/articles",
  "/tools/cost-calculator",
];

const SECTIONS = [
  ["模型详情", /^\/models\/[^/]+$/],
  ["模型对比", /^\/models\/compare\/.+/],
  ["按任务选模型", /^\/models\/best\/.+/],
  ["厂商页", /^\/models\/providers\/.+/],
  ["MCP 详情", /^\/mcp\/.+/],
  ["Skill 详情", /^\/skills\/.+/],
  ["文章", /^\/articles\/.+/],
  ["专题", /^\/topics\/.+/],
];

const args = process.argv.slice(2);
const perIdx = args.indexOf("--per-section");
const perSection = perIdx >= 0 ? Number(args[perIdx + 1]) : 8;
const dryRun = args.includes("--dry-run");

function pickSample(entries) {
  const paths = entries.map((e) => new URL(e.loc).pathname);
  const picked = KEY_PATHS.map((p) => ["入口页", p]);
  const seen = new Set(KEY_PATHS);
  for (const [label, re] of SECTIONS) {
    // Sitemap is sorted newest first; take half newest, half spread across the rest.
    const matches = paths.filter((p) => re.test(p) && !seen.has(p));
    const head = matches.slice(0, Math.ceil(perSection / 2));
    const rest = matches.slice(head.length);
    const step = Math.max(
      1,
      Math.floor(rest.length / Math.max(1, perSection - head.length)),
    );
    const spread = rest
      .filter((_, i) => i % step === 0)
      .slice(0, perSection - head.length);
    for (const p of [...head, ...spread]) {
      seen.add(p);
      picked.push([label, p]);
    }
  }
  return picked;
}

async function inspect(token, siteUrl, path) {
  const data = await getJson(INSPECT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      inspectionUrl: `${SITE}${path}`,
      siteUrl,
      languageCode: "zh-CN",
    }),
  });
  const r = data.inspectionResult?.indexStatusResult ?? {};
  return {
    verdict: r.verdict ?? "?",
    coverage: r.coverageState ?? "?",
    lastCrawl: r.lastCrawlTime ? r.lastCrawlTime.slice(0, 10) : "—",
    canonicalOk: !r.googleCanonical || r.googleCanonical === r.userCanonical,
  };
}

function render(date, rows) {
  const bySection = new Map();
  for (const row of rows) {
    const s = bySection.get(row.section) ?? { total: 0, pass: 0 };
    s.total += 1;
    if (row.verdict === "PASS") s.pass += 1;
    bySection.set(row.section, s);
  }
  const byCoverage = new Map();
  for (const row of rows)
    byCoverage.set(row.coverage, (byCoverage.get(row.coverage) ?? 0) + 1);

  const lines = [
    `# Google 收录抽查 ${date}`,
    "",
    "> 自动生成（scripts/gsc-inspect.mjs，URL Inspection API）。按栏目从 sitemap 抽样，PASS = 已收录。",
    "",
    "## 按栏目",
    "",
    "| 栏目 | 抽查 | 已收录 |",
    "|---|---|---|",
    ...[...bySection].map(([k, v]) => `| ${k} | ${v.total} | ${v.pass} |`),
    "",
    "## 按状态",
    "",
    "| 状态 | 数量 |",
    "|---|---|",
    ...[...byCoverage]
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `| ${k} | ${v} |`),
    "",
    "## 明细",
    "",
    "| 栏目 | 路径 | 结论 | 状态 | 上次抓取 | canonical 一致 |",
    "|---|---|---|---|---|---|",
    ...rows.map(
      (r) =>
        `| ${r.section} | ${r.path} | ${r.verdict} | ${r.coverage} | ${r.lastCrawl} | ${r.canonicalOk ? "是" : "否"} |`,
    ),
    "",
  ];
  return lines.join("\n");
}

async function main() {
  const credentialJson =
    process.env.GSC_OAUTH_JSON || process.env.GSC_SERVICE_ACCOUNT_JSON;
  if (!credentialJson)
    throw new Error("GSC_OAUTH_JSON or GSC_SERVICE_ACCOUNT_JSON required");
  const siteUrl = process.env.GSC_SITE_URL || `${SITE}/`;

  const sample = pickSample(await sitemapEntries(`${SITE}/sitemap.xml`));
  console.log(`Inspecting ${sample.length} URLs`);
  const token = await googleAccessToken(credentialJson);

  const rows = [];
  for (const [section, path] of sample) {
    try {
      rows.push({ section, path, ...(await inspect(token, siteUrl, path)) });
    } catch (err) {
      rows.push({
        section,
        path,
        verdict: "ERROR",
        coverage: String(err.message).slice(0, 80),
        lastCrawl: "—",
        canonicalOk: true,
      });
    }
  }

  const date = new Date().toISOString().slice(0, 10);
  const md = render(date, rows);
  if (dryRun) {
    console.log(md);
    return;
  }
  const dir = join(ROOT, "docs/ops-data/index-status");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${date}.md`), md);
  console.log(md.split("## 明细")[0]);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
