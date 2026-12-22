// Editorial guards for the offline radar. Synthetic fixtures, built-in modules only.
// Expected result: every test passes.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { submit, reviewCards } from "./radar-inbox.mjs";
import { renderBrief } from "./radar-brief.mjs";

function temp(t) {
  const root = mkdtempSync(join(tmpdir(), "radar-editorial-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

const row = (url, date, title = "Synthetic " + url.split("/").pop()) => ({ url, date, title });

test("tracking variants collapse to one card without losing counterevidence", t => {
  const root = temp(t);
  submit("https://a.example.org/r?v=1&utm_source=x 事件=合成 反证", root);
  submit("https://a.example.org/r?utm_medium=y&v=1&fbclid=z 反馈=采用", root);
  submit("https://a.example.org/r?v=2 事件=合成", root);
  assert.equal(reviewCards(root).length, 2);
  const out = renderBrief(reviewCards(root));
  assert.match(out, /2 个独立链接，来自 1 个来源，含反证 1 条/);
  assert.doesNotMatch(out, /utm_|fbclid/);
});

test("later feedback and urgency never erase the counterevidence mark", t => {
  const root = temp(t);
  const url = "https://a.example.org/r";
  for (const note of ["事件=合成 反证", "反馈=采用", "热点", "反馈=稍后看"]) submit(`${url} ${note}`, root);
  const out = renderBrief(reviewCards(root));
  assert.match(out, /含反证 1 条/);
  assert.match(out, /优先核实/);
  assert.match(out, /已标稍后看/);
});

test("an old counterexample survives a flood of newer same-host support", t => {
  const root = temp(t);
  const base = "https://news.example.org/";
  const rows = [1, 2, 3, 4, 5].map(i => row(base + "s" + i, `2026-12-1${i}`));
  rows.push(row(base + "counter", "2026-01-01"));
  for (const r of rows)
    submit(`${r.url} 事件=合成${r.url.endsWith("counter") ? " 反证" : ""}`, root, () => rows);
  const out = renderBrief(reviewCards(root));
  assert.ok(out.includes(`(${base}counter)`));
  assert.match(out, /同源已折叠：news\.example\.org 2 条/);
});

test("identical titles and excerpts on different URLs are not guessed into one event", () => {
  const same = { title: "Same", excerpt: "Same body", date: "2026-12-10", notes: [] };
  const out = renderBrief([
    { ...same, url: "https://a.example.org/x" }, { ...same, url: "https://b.example.net/x" },
  ]);
  assert.match(out, /收录 2 条，事件 0 组，未归组 2 条/);
});

test("card order does not change the brief", () => {
  const cards = [
    { ...row("https://a.example.org/1", "2026-12-10"), event: "甲", notes: ["反证"] },
    { ...row("https://b.example.net/2", "2026-12-10"), event: "甲", notes: [] },
    { ...row("https://c.example.com/3", "2026-12-12"), event: "乙", notes: [] },
    { ...row("https://c.example.com/4", ""), notes: [] },
  ];
  assert.equal(renderBrief([...cards].reverse()), renderBrief(cards));
});

test("private counterevidence stays out of the brief", t => {
  const root = temp(t);
  submit("https://a.example.org/open 事件=合成", root);
  submit("https://b.example.net/hidden 事件=合成 反证 私密", root);
  const out = renderBrief(reviewCards(root));
  assert.doesNotMatch(out, /hidden|反证/);
});
