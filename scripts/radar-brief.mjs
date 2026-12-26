// Local-only. Renders review cards into a Chinese Markdown brief.
// No network, no model calls: URLs are identifiers only.
import { canonical } from "./radar-inbox.mjs";

const PRIVATE_NOTE = /只收藏|仅收藏|不发布|私密/;
const COUNTER_NOTE = /反证/;
const EXCERPT_MAX = 80;
const TITLE_MAX = 120;
const SHORT_MAX = 40;

// Strip control chars / HTML tags, collapse whitespace, cap length by code point.
function clean(value, max) {
  if (typeof value !== "string") return "";
  const text = value
    .replace(/<[^>]*>/g, " ")
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const chars = Array.from(text);
  return chars.length > max ? chars.slice(0, max).join("").trimEnd() + "…" : text;
}

// Escape Markdown so card text cannot inject links, headings, tables or HTML.
function md(value) {
  return value.replace(/[\\`*_{}[\]()<>#+|!~=-]/g, ch => "\\" + ch);
}

function host(url) {
  return new URL(url).hostname.replace(/^www\./, "");
}

function day(value) {
  const t = Date.parse(value);
  return Number.isNaN(t) ? "" : new Date(t).toISOString().slice(0, 10);
}

function notesOf(card) {
  return Array.isArray(card.notes) ? card.notes.filter(n => typeof n === "string") : [];
}

// Returns { kind: "ok", item } or { kind: "ignored" | "private" | "invalid" }.
function classify(card) {
  if (!card || typeof card !== "object") return { kind: "invalid" };
  const notes = notesOf(card);
  if (card.state === "仅本地收藏" || card.private === true || notes.some(n => PRIVATE_NOTE.test(n)))
    return { kind: "private" };
  if (card.feedback === "忽略") return { kind: "ignored" };
  let url;
  try { url = canonical(String(card.url ?? "")); } catch { return { kind: "invalid" }; }
  const event = clean(card.event, 80);
  return {
    kind: "ok",
    item: {
      url,
      host: host(url),
      title: clean(card.title, TITLE_MAX),
      author: clean(card.author, SHORT_MAX),
      excerpt: clean(card.excerpt, EXCERPT_MAX),
      date: day(card.date),
      urgent: card.priority === "优先核实",
      counter: notes.some(n => COUNTER_NOTE.test(n)),
      feedback: card.feedback === "采用" || card.feedback === "稍后看" ? card.feedback : "",
      pending: !card.title || card.state === "待补原文",
      event,
    },
  };
}

function compare(a, b) {
  if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.url < b.url ? -1 : a.url > b.url ? 1 : 0;
}

// Keep at most `cap` items per host; counterevidence is never folded.
function capBySource(items, cap) {
  const seen = new Map();
  const kept = [];
  const folded = new Map();
  for (const item of items) {
    const n = seen.get(item.host) ?? 0;
    if (item.counter || n < cap) {
      kept.push(item);
      seen.set(item.host, n + 1);
    } else folded.set(item.host, (folded.get(item.host) ?? 0) + 1);
  }
  return { kept, folded };
}

function advice(item) {
  const tips = [];
  if (item.urgent) tips.push("优先核实");
  if (item.pending) tips.push("待补原文：打开原链接确认标题、作者和发布日期，再判断是否入选");
  else if (item.excerpt) tips.push("已提取正文片段，请核对原文上下文和可复现证据");
  else tips.push("仅匹配元数据：通读原文，核对关键结论是否有原始材料或可复现步骤");
  if (item.counter) tips.push("反证：与同事件其他来源逐条对照分歧点，不要合并结论");
  if (item.feedback === "采用") tips.push("已标采用，仍需完成全文核实后再写作");
  if (item.feedback === "稍后看") tips.push("已标稍后看，本轮不急于下结论");
  return tips.join("；") + "。";
}

function line(item) {
  const title = item.title ? md(item.title) : "（标题待补）";
  const href = item.url.replace(/\(/g, "%28").replace(/\)/g, "%29");
  const meta = [item.counter ? "反证" : "", item.author ? md(item.author) : "",
    item.date || "日期未知", md(item.host)].filter(Boolean).join(" · ");
  const rows = [`- [${title}](${href})　${meta}`];
  if (item.excerpt) rows.push(`  - 摘录：${md(item.excerpt)}`);
  rows.push(`  - 核验建议：${advice(item)}`);
  return rows.join("\n");
}

function foldedLine(folded) {
  if (!folded.size) return [];
  const parts = [...folded].sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([h, n]) => `${md(h)} ${n} 条`);
  return [`- 同源已折叠：${parts.join("，")}（限制高频来源占比，需要时到收件箱查看）`];
}

/**
 * Render review cards into a Chinese Markdown brief.
 * @param {Array<object>} cards review records (url/title/date/author/excerpt/priority/event/feedback/notes/state)
 * @param {{ perSource?: number }} [options] max items per host within each section
 * @returns {string}
 */
export function renderBrief(cards, { perSource = 3 } = {}) {
  if (!Array.isArray(cards)) throw new TypeError("cards must be an array");
  if (!Number.isInteger(perSource) || perSource < 1) throw new RangeError("perSource must be >= 1");

  const counts = { ignored: 0, private: 0, invalid: 0, duplicate: 0 };
  const byUrl = new Map();
  for (const card of cards) {
    const result = classify(card);
    if (result.kind !== "ok") { counts[result.kind]++; continue; }
    const { item } = result;
    const prev = byUrl.get(item.url);
    if (!prev) { byUrl.set(item.url, item); continue; }
    counts.duplicate++;
    // Same URL submitted twice: keep the stronger signals, never a second row.
    prev.urgent ||= item.urgent;
    prev.counter ||= item.counter;
    if (!prev.event) prev.event = item.event;
  }
  const items = [...byUrl.values()].sort(compare);

  const events = new Map();
  const loose = [];
  for (const item of items) {
    if (!item.event) { loose.push(item); continue; }
    if (!events.has(item.event)) events.set(item.event, []);
    events.get(item.event).push(item);
  }
  const groups = [...events].sort(([na, a], [nb, b]) => compare(a[0], b[0]) || (na < nb ? -1 : 1));

  const hostTotals = new Map();
  for (const item of items) hostTotals.set(item.host, (hostTotals.get(item.host) ?? 0) + 1);

  const out = ["# 信息雷达简报", ""];
  out.push(`收录 ${items.length} 条，事件 ${groups.length} 组，未归组 ${loose.length} 条。` +
    `已排除：忽略 ${counts.ignored}、私密 ${counts.private}、无效链接 ${counts.invalid}、重复链接 ${counts.duplicate}。`);
  const adopted = items.filter(item => item.feedback === "采用").length;
  const excerpts = items.filter(item => item.excerpt).length;
  out.push(`有正文摘录 ${excerpts} 条，标记采用 ${adopted} 条。采用仅表示编辑意向。`);
  out.push("根据本地记录和可用摘录生成，排版时未联网、未调用模型；所有条目发布前都需人工核实。");
  if (items.length >= 4) {
    const [top, n] = [...hostTotals].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
    if (n * 2 > items.length)
      out.push(`来源偏置提示：${md(top)} 占 ${n}/${items.length}，每组最多展开 ${perSource} 条同源条目，请主动补充其他来源。`);
  }
  out.push("");

  if (!items.length) {
    out.push("本轮没有可展示的条目。");
    return out.join("\n") + "\n";
  }

  if (groups.length) out.push("## 按事件分组", "");
  for (const [name, members] of groups) {
    const hosts = new Set(members.map(m => m.host));
    const counter = members.filter(m => m.counter).length;
    out.push(`### 事件：${md(name)}`, "");
    out.push(`${members.length} 个独立链接，来自 ${hosts.size} 个来源` + (counter ? `，含反证 ${counter} 条` : "") + "。");
    if (hosts.size === 1) out.push("组内只有单一来源：需要找到独立来源佐证后再下结论。");
    if (counter) out.push("组内存在反证：先列出双方分歧，再决定是否成稿。");
    out.push("");
    const { kept, folded } = capBySource(members, perSource);
    out.push(...kept.map(line), ...foldedLine(folded), "");
  }

  if (loose.length) {
    const { kept, folded } = capBySource(loose, perSource);
    out.push("## 未归组条目", "");
    out.push("未指定事件的链接各自独立，不做自动合并。", "");
    out.push(...kept.map(line), ...foldedLine(folded), "");
  }

  return out.join("\n").replace(/\n+$/, "\n");
}
