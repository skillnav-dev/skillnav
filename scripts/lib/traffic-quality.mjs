const DAY = 86400000;
const labels = {
  engaged: "真人参考 · 有交互的标签页会话",
  ai: "AI 抓取请求",
  search: "搜索引擎抓取请求",
  automation: "未知自动化请求（有工具特征）",
  browser: "普通浏览器标识请求（身份未定）",
  unresolved: "其他未判定请求",
  internal: "自有测试和监控请求（已排除）",
};

export async function qualityReport({ accountId, apiToken, endAt }, send = fetch) {
  if (!accountId || !apiToken) throw new Error("未配置 Analytics Engine 读取凭据");
  const start = endAt - 7 * DAY;
  const sql = `SELECT blob1 AS kind, blob2 AS agent, blob3 AS region,
    floor((toUnixTimestamp(timestamp) - ${start / 1000}) / 86400) AS daynum,
    SUM(_sample_interval) AS hits FROM skillnav_traffic_v1
    WHERE toUnixTimestamp(timestamp) >= ${start / 1000}
      AND toUnixTimestamp(timestamp) < ${endAt / 1000}
    GROUP BY kind, agent, region, daynum FORMAT JSON`;
  const response = await send(`https://api.cloudflare.com/client/v4/accounts/${accountId}/analytics_engine/sql`, {
    method: "POST", headers: { Authorization: "Bearer " + apiToken },
    body: sql, signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error("Analytics Engine HTTP " + response.status);
  const { data } = await response.json();
  if (!Array.isArray(data) || !data.length) throw new Error("无分类数据，检查部署和写入");
  const days = new Set();
  const totals = new Map();
  const bots = new Map();
  for (const { kind, agent, region, daynum, hits } of data) {
    const n = Number(hits);
    if (!Object.hasOwn(labels, kind) || !["SG", "other"].includes(region) ||
        !Number.isSafeInteger(n) || n < 1 || !/^[0-6]$/.test(String(daynum)) ||
        !/^[A-Za-z]+$/.test(agent)) throw new Error("分类数据格式异常");
    if (kind !== "engaged" && kind !== "internal") days.add(Number(daynum));
    function add(map, key) {
      const counts = map.get(key) ?? [0, 0];
      counts[0] += n;
      if (region === "SG") counts[1] += n;
      map.set(key, counts);
    }
    add(totals, kind);
    if (kind === "ai" || kind === "search") add(bots, agent);
  }
  const row = (name, counts = [0, 0]) => `| ${name} | ${counts.join(" | ")} |`;
  const date = ms => new Date(ms + 8 * 3600000).toISOString().slice(0, 10);
  const md = [
    "## 访问质量与抓取", "",
    `${date(start)} 至 ${date(endAt - DAY)}（北京时间）。有页面数据的天数为 ${days.size}/7。`,
    days.size < 7 ? "**数据不完整，仅展示已采集部分，不作整周推算。**" : "",
    "", "| 指标 | 全球（含新加坡） | 新加坡 |", "|---|---:|---:|",
    ...Object.entries(labels).map(([key, name]) => row(name, totals.get(key))),
    "", "### 爬虫明细（按客户端声明）", "",
    "| 名称 | 全球请求 | 新加坡请求 |", "|---|---:|---:|",
    ...[...bots].sort((a,b) => b[1][0] - a[1][0]).map(([name, counts]) => row(name, counts)),
    "", "真人参考只计前台可信交互，标签页连续 30 分钟无交互后重新计数。无法证明自然人身份，也不等于 UV。不能与请求数相加或相除。",
    "请求统计只含站点公开 HTML 成功加载，排除预取及静态资源。UA 可伪造，未按地区或云厂商推断身份。数值已按抽样权重估算，零表示未观测到。旧版 Web Analytics 仅作对照。",
  ].join("\n");
  return { md, complete: days.size === 7 };
}
