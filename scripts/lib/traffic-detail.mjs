/**
 * Weekly traffic detail for the ops review (top pages, referrers, click breakdown).
 * Written by scripts/traffic-baseline.mjs to docs/ops-data/traffic-detail/<date>.md
 * so the scheduled weekly/monthly review can read it from the repo.
 *
 * Every section is optional: a failed source becomes a one-line note in its section.
 */

import { CF_GRAPHQL, getJson, googleAccessToken, GSC_BASE } from "./traffic-sources.mjs";

const TOP_N = 15;

/** Pageloads grouped by one RUM dimension (requestPath, refererHost, deviceType, countryName). */
export async function cloudflareTop({ apiToken, accountId, host, startAt, endAt, dimension }) {
  const query = `query ($account: String!, $filter: AccountRumPageloadEventsAdaptiveGroupsFilter_InputObject!) {
    viewer { accounts(filter: { accountTag: $account }) {
      rumPageloadEventsAdaptiveGroups(limit: ${TOP_N}, filter: $filter, orderBy: [count_DESC]) {
        count sum { visits } dimensions { ${dimension} }
      }
    } }
  }`;
  const filter = {
    requestHost: host,
    datetime_geq: new Date(startAt).toISOString(),
    datetime_lt: new Date(endAt).toISOString(),
  };
  const data = await getJson(CF_GRAPHQL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { account: accountId, filter } }),
  });
  if (data.errors?.length) throw new Error(data.errors.map((e) => e.message).join("; "));
  const groups = data.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups ?? [];
  return groups.map((g) => ({
    key: g.dimensions?.[dimension] || "(direct/none)",
    pageviews: Number(g.count ?? 0),
    visits: Number(g.sum?.visits ?? 0),
  }));
}

/** All outbound clicks in the window, aggregated by provider, link and source path. */
export async function outboundClickDetail({ supabaseUrl, serviceKey, startAt, endAt }) {
  const params = new URLSearchParams({
    select: "id,event,provider,item,is_affiliate,path",
    order: "id.asc",
    created_at: `gte.${new Date(startAt).toISOString()}`,
    limit: "500",
  });
  params.append("created_at", `lt.${new Date(endAt).toISOString()}`);
  // Use a stable cursor even when the server caps pages below the requested limit.
  const rows = [];
  let skillCopies = 0;
  let mcpCopies = 0;
  for (;;) {
    const batch = await getJson(`${supabaseUrl}/rest/v1/outbound_clicks?${params}`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    });
    if (!Array.isArray(batch)) throw new Error("Invalid click data");
    if (!batch.length) break;
    for (const row of batch) {
      if (row.event === "skill_install_copy") skillCopies++;
      else if (row.event === "mcp_install_copy") mcpCopies++;
      else if (row.event?.endsWith("_outbound_click")) rows.push(row);
    }
    const last = batch.at(-1).id;
    if (!Number.isSafeInteger(last) || params.get("id") === `gt.${last}`) {
      throw new Error("Invalid click cursor");
    }
    params.set("id", `gt.${last}`);
  }
  const tally = (keyOf) => {
    const map = new Map();
    for (const r of rows) {
      const k = keyOf(r);
      const cur = map.get(k) ?? { key: k, total: 0, affiliate: 0 };
      cur.total += 1;
      if (r.is_affiliate) cur.affiliate += 1;
      map.set(k, cur);
    }
    return [...map.values()].sort((a, b) => b.total - a.total).slice(0, TOP_N);
  };
  return {
    skillCopies, mcpCopies,
    total: rows.length,
    byEvent: tally((r) => r.event),
    byProvider: tally((r) => r.provider || "—"),
    byItem: tally((r) => r.item || "—"),
    byPath: tally((r) => r.path || "—"),
  };
}

/** Top pages and queries from Search Console (clicks, impressions, CTR, position). */
export async function gscTop({ credentialJson, siteUrl, startDate, endDate }) {
  const token = await googleAccessToken(credentialJson);
  const site = encodeURIComponent(siteUrl);
  const run = async (dimension) => {
    const data = await getJson(`${GSC_BASE}/sites/${site}/searchAnalytics/query`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ startDate, endDate, dimensions: [dimension], rowLimit: TOP_N }),
    });
    return (data.rows ?? []).map((r) => ({
      key: r.keys[0],
      clicks: r.clicks,
      impressions: r.impressions,
      ctr: `${(r.ctr * 100).toFixed(1)}%`,
      position: r.position.toFixed(1),
    }));
  };
  return { pages: await run("page"), queries: await run("query") };
}

// ---------- Markdown ----------

function table(headers, rows) {
  if (!rows.length) return "_无数据_\n";
  const esc = (s) => String(s).replace(/\|/g, "\\|");
  return [
    `| ${headers.join(" | ")} |`,
    `|${headers.map(() => "---").join("|")}|`,
    ...rows.map((r) => `| ${r.map(esc).join(" | ")} |`),
  ].join("\n") + "\n";
}

const section = (title, result, render) =>
  `## ${title}\n\n${result?.error ? `_未采集：${result.error}_\n` : render(result)}\n`;

/** Builds the detail page; each input is either data or { error }. */
export function renderDetail({ runDate, window, pages, referrers, devices, clicks, gsc }) {
  const cf = (r) => table(["键", "PV", "访问", "PV/访问"], r.map((x) => [
    x.key, x.pageviews, x.visits, x.visits ? (x.pageviews / x.visits).toFixed(2) : "—",
  ]));
  const clk = (r) => table(["键", "点击", "其中推广"], r.map((x) => [x.key, x.total, x.affiliate]));
  const gscT = (r) => table(["键", "点击", "展示", "CTR", "排名"], r.map((x) => [
    x.key, x.clicks, x.impressions, x.ctr, x.position,
  ]));
  return [
    `# 流量明细 ${runDate}\n`,
    `> 自动生成（scripts/traffic-baseline.mjs）。窗口：${window}。Cloudflare 为抽样估算。周检和月度复盘读这里。\n`,
    section("热门页面（Cloudflare，7 天）", pages, cf),
    section("流量来源（Cloudflare，7 天）", referrers, cf),
    section("设备（Cloudflare，7 天）", devices, cf),
    section("出站点击（outbound_clicks，7 天）", clicks, (c) =>
      `合计 ${c.total}\n\n### 按事件\n\n${clk(c.byEvent)}\n### 按服务商\n\n${clk(c.byProvider)}\n### 按具体链接\n\n${clk(c.byItem)}\n### 按来源页\n\n${clk(c.byPath)}`),
    section("安装内容复制（7 天）", clicks, (c) =>
      `Skill ${c.skillCopies} 次 · MCP ${c.mcpCopies} 次。按复制成功事件计数，未去重，不代表安装成功。启用采集前的数据未补录。\n`),
    section("搜索（GSC，28 天）", gsc, (g) =>
      `### 页面\n\n${gscT(g.pages)}\n### 查询词\n\n${gscT(g.queries)}`),
  ].join("\n");
}
