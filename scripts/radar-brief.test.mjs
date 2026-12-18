import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderBrief } from "./radar-brief.mjs";

const card = (path, extra = {}) => ({
  url: "https://example.org/" + path,
  title: "Title " + path,
  date: "2026-12-10T00:00:00.000Z",
  notes: [],
  priority: "常规",
  state: "待审 · 仅匹配元数据",
  ...extra,
});

const section = (text, heading) => {
  const start = text.indexOf(heading);
  assert.notEqual(start, -1, "missing " + heading);
  const next = text.indexOf("\n#", start + heading.length);
  return text.slice(start, next === -1 ? undefined : next);
};

test("returns Chinese Markdown with summary header", () => {
  const out = renderBrief([card("a")]);
  assert.equal(typeof out, "string");
  assert.match(out, /^# 信息雷达简报\n/);
  assert.match(out, /收录 1 条，事件 0 组，未归组 1 条/);
  assert.match(out, /未调用模型/);
  assert.match(out, /\[Title a\]\(https:\/\/example\.org\/a\)/);
  assert.ok(out.endsWith("\n") && !out.endsWith("\n\n"));
});

test("empty input renders an explicit empty brief", () => {
  const out = renderBrief([]);
  assert.match(out, /收录 0 条/);
  assert.match(out, /本轮没有可展示的条目/);
  assert.doesNotMatch(out, /## /);
});

test("rejects non-array input and bad options", () => {
  assert.throws(() => renderBrief(null), TypeError);
  assert.throws(() => renderBrief({}), TypeError);
  assert.throws(() => renderBrief([], { perSource: 0 }), RangeError);
});

test("groups only by explicit event and keeps every distinct URL", () => {
  const out = renderBrief([
    card("a", { event: "录屏" }),
    card("b", { event: "录屏", notes: ["反证"] }),
    card("c", { url: "https://other.net/c", event: "录屏" }),
    card("d", { title: "Title a" }), // same title, no event: never merged
  ]);
  const group = section(out, "### 事件：录屏");
  for (const u of ["example.org/a", "example.org/b", "other.net/c"]) assert.ok(group.includes(u), u);
  assert.match(group, /3 个独立链接，来自 2 个来源，含反证 1 条/);
  assert.match(group, /组内存在反证/);
  assert.ok(!group.includes("example.org/d"));
  assert.ok(section(out, "## 未归组条目").includes("example.org/d"));
});

test("counterevidence from different URLs is labelled and never folded", () => {
  const cards = [1, 2, 3, 4, 5].map(i => card("p" + i, { event: "争议" }));
  cards.push(card("x1", { event: "争议", notes: ["反证"] }), card("x2", { event: "争议", notes: ["反证 需复核"] }));
  const out = renderBrief(cards, { perSource: 2 });
  const group = section(out, "### 事件：争议");
  assert.ok(group.includes("example.org/x1") && group.includes("example.org/x2"));
  assert.equal((group.match(/· 反证 ·|　反证 ·/g) ?? []).length, 2);
  assert.match(group, /同源已折叠：example\.org 3 条/);
  assert.match(group, /反证：与同事件其他来源逐条对照/);
});

test("single-source event asks for independent corroboration", () => {
  const out = renderBrief([card("a", { event: "单源" }), card("b", { event: "单源" })]);
  assert.match(section(out, "### 事件：单源"), /单一来源：需要找到独立来源佐证/);
  const multi = renderBrief([card("a", { event: "多源" }), card("b", { url: "https://b.dev/b", event: "多源" })]);
  assert.doesNotMatch(multi, /单一来源/);
});

test("ignored and private cards are excluded and counted", () => {
  const out = renderBrief([
    card("keep"),
    card("ign", { feedback: "忽略" }),
    { url: "https://example.org/priv1", state: "仅本地收藏", duplicate: false },
    card("priv2", { notes: ["私密 内部线索"] }),
    card("priv3", { notes: ["不发布"] }),
    card("priv4", { private: true }),
  ]);
  for (const p of ["ign", "priv1", "priv2", "priv3", "priv4"]) assert.ok(!out.includes("/" + p), p);
  assert.match(out, /已排除：忽略 1、私密 4/);
  assert.match(out, /收录 1 条/);
});

test("private wins over ignore and over events", () => {
  const out = renderBrief([card("p", { feedback: "忽略", notes: ["只收藏"], event: "秘" })]);
  assert.match(out, /忽略 0、私密 1/);
  assert.doesNotMatch(out, /秘/);
});

test("invalid links and malformed records are dropped safely", () => {
  const out = renderBrief([
    null, 42, "https://example.org/str",
    card("ok"),
    { url: "javascript:alert(1)", title: "xss" },
    { url: "https://user:pw@example.org/a", title: "cred" },
    { url: "file:///etc/passwd", title: "file" },
    { title: "no url" },
  ]);
  assert.match(out, /无效链接 7/);
  for (const bad of ["javascript", "user:pw", "passwd", "xss", "cred"]) assert.ok(!out.includes(bad), bad);
});

test("tracking parameters are stripped and duplicate URLs collapse", () => {
  const out = renderBrief([
    card("same", { url: "https://example.org/same?utm_source=x" }),
    card("same", { url: "https://example.org/same", notes: ["热点"], priority: "优先核实" }),
  ]);
  assert.equal((out.match(/example\.org\/same/g) ?? []).length, 1);
  assert.ok(!out.includes("utm_source"));
  assert.match(out, /重复链接 1/);
  assert.match(out, /优先核实/);
});

test("output never contains notes, and excerpts are capped", () => {
  const secret = "编辑内部备注-不应出现";
  const long = "原文".repeat(500);
  const out = renderBrief([card("a", { notes: [secret, "事件=x 反馈=采用"], excerpt: long, event: "e" })]);
  assert.ok(!out.includes(secret));
  assert.ok(!out.includes("反馈=采用"));
  const excerpt = out.split("\n").find(l => l.includes("摘录："));
  assert.ok(excerpt.endsWith("…"));
  assert.ok(Array.from(excerpt.split("摘录：")[1]).length <= 81);
  assert.ok(!out.includes("原文".repeat(41)));
});

test("does not leak arbitrary extra fields", () => {
  const out = renderBrief([card("a", { content: "FULLTEXT-BODY", token: "sk-secret", created: "2026-01-01" })]);
  for (const s of ["FULLTEXT-BODY", "sk-secret", "2026-01-01"]) assert.ok(!out.includes(s), s);
});

test("Markdown and HTML in card text cannot inject structure", () => {
  const out = renderBrief([card("a", {
    title: "Evil](https://evil.test) <script>alert(1)</script>\n# Heading | x",
    author: "**bold**",
    excerpt: "<img src=x onerror=1>[link](https://evil.test)",
    event: "e](https://evil.test)",
  })]);
  assert.ok(!out.includes("](https://evil.test)"));
  assert.ok(!out.includes("<script>") && !out.includes("<img"));
  assert.ok(!/\n# Heading/.test(out));
  assert.ok(!out.includes("**bold**"));
  assert.ok(out.includes("[Evil\\]\\(https://evil.test\\)"));
});

test("parentheses in URLs are percent-encoded inside link targets", () => {
  const out = renderBrief([card("x", { url: "https://example.org/a_(b)" })]);
  assert.ok(out.includes("(https://example.org/a_%28b%29)"));
});

test("high-frequency source is capped and flagged in loose items", () => {
  const cards = Array.from({ length: 8 }, (_, i) => card("s" + i, { url: "https://simonwillison.net/s" + i }));
  cards.push(card("e1", { url: "https://eugeneyan.com/e1" }), card("l1", { url: "https://lucumr.pocoo.org/l1" }));
  const out = renderBrief(cards);
  const loose = section(out, "## 未归组条目");
  assert.equal((loose.match(/simonwillison\.net\/s/g) ?? []).length, 3);
  assert.match(loose, /同源已折叠：simonwillison\.net 5 条/);
  assert.ok(loose.includes("eugeneyan.com/e1") && loose.includes("lucumr.pocoo.org/l1"));
  assert.match(out, /来源偏置提示：simonwillison\.net 占 8\/10/);
});

test("no bias warning when sources are balanced; www prefix shares a host", () => {
  const balanced = renderBrief(["a.dev", "b.dev", "c.dev", "d.dev"].map(h => card(h, { url: `https://${h}/x` })));
  assert.doesNotMatch(balanced, /来源偏置提示/);
  const out = renderBrief([
    card("1", { url: "https://www.example.org/1" }), card("2", { url: "https://example.org/2" }),
  ], { perSource: 1 });
  assert.match(out, /同源已折叠：example\.org 1 条/);
});

test("urgent items sort first and survive the source cap", () => {
  const cards = Array.from({ length: 5 }, (_, i) => card("n" + i, { date: `2026-12-1${i}` }));
  cards.push(card("hot", { date: "2026-11-01", priority: "优先核实" }));
  const out = renderBrief(cards, { perSource: 2 });
  const links = out.split("\n").filter(l => l.startsWith("- ["));
  assert.ok(links[0].includes("/hot"));
  assert.ok(links[1].includes("/n4"));
  assert.ok(!out.includes("/n0"));
});

test("events ordered by urgency then recency; items by date desc", () => {
  const out = renderBrief([
    card("old", { event: "旧", date: "2026-10-01" }),
    card("new", { event: "新", date: "2026-12-14" }),
    card("hot", { event: "急", date: "2026-09-01", priority: "优先核实" }),
  ]);
  const order = ["### 事件：急", "### 事件：新", "### 事件：旧"].map(h => out.indexOf(h));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
});

test("Chinese verification advice reflects state, feedback and missing metadata", () => {
  const out = renderBrief([
    { url: "https://example.org/pending", notes: [], state: "待补原文", priority: "常规" },
    card("adopt", { feedback: "采用" }),
    card("later", { feedback: "稍后看" }),
  ]);
  const advice = p => out.split("\n").slice(out.split("\n").findIndex(l => l.includes("/" + p))).find(l => l.includes("核验建议"));
  assert.match(out, /\[（标题待补）\]\(https:\/\/example\.org\/pending\)/);
  assert.match(out, /日期未知/);
  assert.match(advice("pending"), /待补原文：打开原链接确认标题、作者和发布日期/);
  assert.match(advice("adopt"), /仅匹配元数据：通读原文/);
  assert.match(advice("adopt"), /已标采用，仍需完成全文核实/);
  assert.match(advice("later"), /已标稍后看/);
});

test("author and date are shown; deterministic output", () => {
  const cards = [card("a", { author: "Simon", event: "e" }), card("b", { url: "https://b.dev/b" })];
  const out = renderBrief(cards);
  assert.match(out, /Simon · 2026-12-10 · example\.org/);
  assert.equal(renderBrief(cards), out);
  assert.deepEqual(cards[0].notes, []); // input not mutated
});

test("module has no network or model access", () => {
  const src = readFileSync(new URL("./radar-brief.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(src, /\bfetch\s*\(|node:https?|node:net|child_process|llm|openai|anthropic/i);
});

test("long event identifiers cannot collapse independent reports", () => {
  const prefix = "测".repeat(45);
  const out = renderBrief([card("a", { event: prefix + "A" }), card("b", { event: prefix + "B" })]);
  assert.match(out, /事件 2 组/);
});
