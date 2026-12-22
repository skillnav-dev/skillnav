// Defect reproductions for the PR 120 editorial review. Synthetic fixtures, built-in modules only.
// Each test asserts the DESIRED behaviour, so all are expected to FAIL on e9aea652.
// Do not merge as is: the CI glob scripts/radar*.test.mjs would pick this file up.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { canonical, submit, reviewCards } from "./radar-inbox.mjs";
import { renderBrief } from "./radar-brief.mjs";

function temp(t) {
  const root = mkdtempSync(join(tmpdir(), "radar-defect-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

const card = (url, extra = {}) => ({
  url, title: "Synthetic", date: "2026-12-10", notes: [], state: "待审 · 仅匹配元数据", ...extra,
});

function section(text, name) {
  const heading = "### 事件：" + name + "\n";
  const start = text.indexOf(heading);
  assert.notEqual(start, -1, "missing event " + name);
  const next = text.indexOf("\n#", start + heading.length);
  return text.slice(start, next === -1 ? undefined : next);
}

test("D01 comparison signs in an excerpt must not delete the text between them", () => {
  const out = renderBrief([card("https://a.example.org/x", { excerpt: "延迟 <100ms，但失败率 >5%" })]);
  assert.match(out, /100ms/);
  assert.match(out, /失败率/);
});

test("D02 a note saying no counterevidence was found is not counterevidence", t => {
  const root = temp(t);
  submit("https://a.example.org/x 事件=合成 暂未发现反证", root);
  assert.doesNotMatch(renderBrief(reviewCards(root)), /含反证 \d+ 条/);
});

test("D03 an event name containing the keyword does not mark its members", t => {
  const root = temp(t);
  submit("https://a.example.org/x 事件=反证方法", root);
  assert.doesNotMatch(renderBrief(reviewCards(root)), /含反证 \d+ 条/);
});

test("D04 counterevidence does not use up the quota and hide the original claim", () => {
  const base = "https://a.example.org/";
  const cards = [1, 2, 3].map(i => card(base + "c" + i, { event: "合成", notes: ["反证"], date: "2026-12-12" }));
  cards.push(card(base + "claim", { event: "合成", date: "2026-12-01" }));
  assert.ok(renderBrief(cards).includes(`(${base}claim)`));
});

test("D05 counterevidence added to an ignored link is at least disclosed", t => {
  const root = temp(t);
  submit("https://a.example.org/claim 事件=合成", root);
  submit("https://b.example.net/x 反馈=忽略", root);
  submit("https://b.example.net/x 事件=合成 反证", root);
  assert.match(renderBrief(reviewCards(root)), /反证/);
});

test("D06 retagging counterevidence does not silently clear it from the first event", t => {
  const root = temp(t);
  submit("https://a.example.org/claim 事件=甲", root);
  submit("https://b.example.net/x 事件=甲 反证", root);
  submit("https://b.example.net/x 事件=乙", root);
  assert.match(section(renderBrief(reviewCards(root)), "甲"), /反证/);
});

test("D07 an event tag with a version dot is accepted or produces a warning", t => {
  const receipt = submit("https://a.example.org/x 事件=模型-9.9", temp(t));
  assert.ok(receipt.event || receipt.warning, "event tag was dropped silently");
});

test("D08 fragments of one page do not become separate reports", t => {
  const root = temp(t);
  submit("https://a.example.org/x#part-1 事件=合成", root);
  submit("https://a.example.org/x#part-2 事件=合成", root);
  assert.equal(reviewCards(root).length, 1);
});

test("D09 secrets in a fragment are rejected like secrets in a query", () => {
  assert.throws(() => canonical("https://a.example.org/cb#access_token=synthetic"));
});

test("D10 removing a tracking parameter does not re-encode the remaining query", () => {
  const url = "https://a.example.org/x?ids=1,2";
  assert.equal(canonical(url + "&utm_source=x"), canonical(url));
});

test("D11 one supporting source plus outside counterevidence is still single-sourced support", () => {
  const out = renderBrief([
    card("https://a.example.org/claim", { event: "合成" }),
    card("https://b.example.net/x", { event: "合成", notes: ["反证"] }),
  ]);
  assert.match(out, /单一来源/);
});

test("D12 ungrouped counterevidence is not told to compare with its own event", () => {
  const out = renderBrief([card("https://a.example.org/x", { notes: ["反证"] })]);
  assert.doesNotMatch(out, /与同事件其他来源/);
});

test("D13 a missing title alone is not reported as missing source text", () => {
  const out = renderBrief([
    card("https://a.example.org/x", { title: "", excerpt: "合成正文", state: "待审 · 已提取正文" }),
  ]);
  assert.doesNotMatch(out, /待补原文/);
});

// API-level only: the inbox names files by canonical URL, so the CLI rarely yields duplicates.
test("D14 merging duplicate cards keeps the title and excerpt from either copy", () => {
  const url = "https://a.example.org/x";
  const out = renderBrief([
    { url, notes: [], state: "待补原文" },
    card(url, { title: "Complete", excerpt: "合成正文", state: "待审 · 已提取正文" }),
  ]);
  assert.match(out, /Complete/);
  assert.match(out, /合成正文/);
});
