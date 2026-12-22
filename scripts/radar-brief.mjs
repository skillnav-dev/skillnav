// Local-only. Renders review cards into a Chinese Markdown brief.
// No network, no model calls: URLs are identifiers only.
import { canonical, readNote } from "./radar-inbox.mjs";

const PRIVATE_NOTE = /只收藏|仅收藏|不发布|私密/;
const EXCERPT_MAX = 80;
const TITLE_MAX = 120;
const SHORT_MAX = 40;

// Strip control chars, collapse whitespace, cap length by code point.
// Text such as "<100ms" or "Vec<T>" is content: md() escapes it, nothing is deleted.
function clean(value, max) {
  if (typeof value !== "string") return "";
  const text = value
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const chars = Array.from(text);
  return chars.length > max ? chars.slice(0, max).join("").trimEnd() + "…" : text;
}

// Escape Markdown so card text cannot inject links, headings, tables or HTML.
function md(value) {
  return value.replace(/[\\`*_{}[\]()<>#+|!~=&-]/g, ch => (ch === "<" ? "&lt;" : "\\" + ch));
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

// Replay notes in order. `past` lists every event this card belonged to while marked as
// counterevidence, so moving it to another event cannot clear the first one silently.
function evidence(card, notes) {
  let event = "";
  let counter = false;
  let mention = false;
  const past = new Set();
  for (const note of notes) {
    const read = readNote(note);
    event = read.event || event;
    counter ||= read.counter;
    mention ||= read.mention;
    if (counter && event) past.add(event);
  }
  const current = clean(card.event, 80);
  if (counter && current) past.add(current);
  return { event: current, counter, mention, past: [...past] };
}

// Returns { kind: "ok", item }, { kind: "ignored", url, counter } or { kind: "private" | "invalid" }.
function classify(card) {
  if (!card || typeof card !== "object") return { kind: "invalid" };
  const notes = notesOf(card);
  if (card.state === "仅本地收藏" || card.private === true || notes.some(n => PRIVATE_NOTE.test(n)))
    return { kind: "private" };
  const ignored = card.feedback === "忽略";
  const found = evidence(card, notes);
  let url;
  try { url = canonical(String(card.url ?? "")); }
  catch { return ignored ? { kind: "ignored", counter: found.counter } : { kind: "invalid" }; }
  if (ignored) return { kind: "ignored", url, counter: found.counter };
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
      feedback: card.feedback === "采用" || card.feedback === "稍后看" ? card.feedback : "",
      pending: !card.title || card.state === "待补原文",
      ...found,
    },
  };
}

// Merge records of one URL. The fullest copy leads and the others only fill gaps;
// the ordering is total, so file order cannot change the result.
function merge(copies) {
  const rank = item => (item.excerpt ? 2 : 0) + (item.title ? 1 : 0);
  const [first, ...rest] = copies.map(item => ({ item, key: JSON.stringify(item) }))
    .sort((a, b) => rank(b.item) - rank(a.item) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map(entry => entry.item);
  const item = { ...first };
  for (const copy of rest) {
    for (const field of ["title", "author", "excerpt", "date", "feedback", "event"]) item[field] ||= copy[field];
    for (const flag of ["urgent", "counter", "mention"]) item[flag] ||= copy[flag];
    item.pending &&= copy.pending;
    item.past = [...item.past, ...copy.past];
  }
  return item;
}

function compare(a, b) {
  if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.url < b.url ? -1 : a.url > b.url ? 1 : 0;
}

// Keep at most `cap` items per host. Marked or possible counterevidence is never folded
// and does not use the quota, so it cannot push out the claim it disputes.
function capBySource(items, cap) {
  const seen = new Map();
  const kept = [];
  const folded = new Map();
  for (const item of items) {
    if (item.counter || item.mention) { kept.push(item); continue; }
    const n = seen.get(item.host) ?? 0;
    if (n < cap) {
      kept.push(item);
      seen.set(item.host, n + 1);
    } else folded.set(item.host, (folded.get(item.host) ?? 0) + 1);
  }
  return { kept, folded };
}

function advice(item, comparable) {
  const tips = [];
  if (item.urgent) tips.push("优先核实");
  if (item.excerpt) {
    tips.push("已提取正文片段，请核对原文上下文和可复现证据");
    if (!item.title) tips.push("标题缺失，请对照原文补全");
  } else if (item.pending) tips.push("待补原文：打开原链接确认标题、作者和发布日期，再判断是否入选");
  else tips.push("仅匹配元数据：通读原文，核对关键结论是否有原始材料或可复现步骤");
  if (item.counter) tips.push(comparable
    ? "反证：与同事件其他来源逐条对照分歧点，不要合并结论"
    : "反证：暂无可对照的原始说法，请补充被质疑的原文链接，并用事件标签归组");
  else if (item.mention) tips.push("备注提到反证但未明确标记，请回收件箱确认");
  if (item.feedback === "采用") tips.push("已标采用，仍需完成全文核实后再写作");
  if (item.feedback === "稍后看") tips.push("已标稍后看，本轮不急于下结论");
  return tips.join("；") + "。";
}

function line(item, comparable) {
  const title = item.title ? md(item.title) : "（标题待补）";
  const href = item.url.replace(/\(/g, "%28").replace(/\)/g, "%29");
  const meta = [item.counter ? "反证" : "", item.author ? md(item.author) : "",
    item.date || "日期未知", md(item.host)].filter(Boolean).join(" · ");
  const rows = [`- [${title}](${href})　${meta}`];
  if (item.excerpt) rows.push(`  - 摘录：${md(item.excerpt)}`);
  rows.push(`  - 核验建议：${advice(item, comparable)}`);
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
  const ignoredUrls = new Set();
  const ignoredCounter = new Set();
  for (const card of cards) {
    const result = classify(card);
    if (result.kind !== "ok") {
      counts[result.kind]++;
      if (result.url) ignoredUrls.add(result.url);
      if (result.counter) ignoredCounter.add(result.url ?? card);
      continue;
    }
    const { item } = result;
    if (byUrl.has(item.url)) byUrl.get(item.url).push(item);
    else byUrl.set(item.url, [item]);
  }
  // One ignored copy withholds the URL: older files may hold the same page under another name.
  let withheld = 0;
  const items = [];
  for (const [url, copies] of byUrl) {
    if (ignoredUrls.has(url)) {
      withheld += copies.length;
      if (copies.some(copy => copy.counter)) ignoredCounter.add(url);
      continue;
    }
    counts.duplicate += copies.length - 1;
    items.push(merge(copies));
  }
  items.sort(compare);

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
  // Counts only: ignored links, titles, hosts and event names must not appear.
  if (ignoredCounter.size)
    out.push(`已忽略的链接中有 ${ignoredCounter.size} 条标记了反证，内容未展示，请到收件箱复核。`);
  if (withheld) out.push(`另有 ${withheld} 条记录与已忽略的链接相同，按忽略处理。`);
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
    const claims = members.filter(m => !m.counter);
    const claimHosts = new Set(claims.map(m => m.host));
    const counter = members.length - claims.length;
    const moved = items.filter(m => m.event !== name && m.past.includes(name)).length;
    out.push(`### 事件：${md(name)}`, "");
    out.push(`${members.length} 个独立链接，来自 ${hosts.size} 个来源` + (counter ? `，含反证 ${counter} 条` : "") + "。");
    if (claimHosts.size === 1)
      out.push(`${counter ? "除反证外" : "组内"}只有单一来源：需要找到独立来源佐证后再下结论。`);
    if (!claims.length) out.push("组内只有反证：请补充被质疑的原文链接。");
    else if (counter) out.push("组内存在反证：先列出双方分歧，再决定是否成稿。");
    if (moved) out.push(`另有 ${moved} 条反证曾归入本事件，现已改归其他事件，请确认是否仍影响本组结论。`);
    out.push("");
    const { kept, folded } = capBySource(members, perSource);
    out.push(...kept.map(item => line(item, claims.length > 0)), ...foldedLine(folded), "");
  }

  if (loose.length) {
    const { kept, folded } = capBySource(loose, perSource);
    out.push("## 未归组条目", "");
    out.push("未指定事件的链接各自独立，不做自动合并。", "");
    out.push(...kept.map(item => line(item, false)), ...foldedLine(folded), "");
  }

  return out.join("\n").replace(/\n+$/, "\n");
}
