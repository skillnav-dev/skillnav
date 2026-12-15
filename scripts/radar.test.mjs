import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { canonical, submit } from "./radar-inbox.mjs";
import { probe } from "./radar-probe.mjs";

function temp(t) {
  const root = mkdtempSync(join(tmpdir(), "radar-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

test("aliases merge tracking variants while preserving versions and notes", t => {
  const dir = temp(t);
  const url = "https://humanlayer.dev/blog/test?v=1";
  submit("https://hlyr.dev/blog/test?v=1&utm_source=x 热点", dir);
  const card = submit(url + " 反证", dir, () => [{ url, title: "Test" }]);
  assert.equal(card.duplicate, true);
  assert.deepEqual(card.notes, ["热点", "反证"]);
  assert.equal(card.title, "Test");
  assert.equal(card.priority, "优先核实");
  assert.equal(submit(url + "2", dir).duplicate, false);
});

test("private input never consults metadata or enters review", t => {
  const dir = temp(t);
  const url = "https://example.org/";
  const receipt = submit(url + " 只收藏 私人备注", dir, () => assert.fail());
  assert.deepEqual(readdirSync(dir), ["private"]);
  assert.deepEqual(receipt, { state: "仅本地收藏", duplicate: false });
  assert.deepEqual(submit(url, dir).notes, []);
});

test("unknown URL stays pending, invalid protocols and credentials rejected", t => {
  assert.equal(submit("https://example.org/", temp(t)).state, "待补原文");
  for (const url of ["file:///a", "https://user:pass@example.org", "data:,a"])
    assert.throws(() => canonical(url));
});

test("window excludes old and future records; duplicate items collapse", async () => {
  const item = d => '<item><title>A</title><link>https://example.org/' + d +
    '</link><pubDate>' + d + '</pubDate></item>';
  const body = '<rss version="2.0"><channel>' +
    ["2026-11-01","2026-12-01","2026-12-01","2027-02-01"].map(item).join("") +
    '</channel></rss>';
  const source = { home: "example.org", feed: "/rss", core: true };
  const run = () => probe(source, Date.parse("2026-12-15"), async () => body);
  assert.equal((await run()).items.length, 1);
  source.core = false;
  assert.deepEqual((await run()).items, []);
});

test("list adapters fail visibly on markup changes", async () => {
  for (const [list, html] of [
    ["humanlayer", '<a href="/blog/x"><h2>A</h2>by B · December 1, 2026 · 2 min</a>'],
    ["anthropic", '<div><time>Dec 1, 2026</time><a href="/research/x"><h2>B</h2></a></div>'],
  ]) {
    const run = body => probe({ list, home: "example.org", core: true },
      Date.parse("2026-12-15"), async () => body);
    assert.equal((await run(html)).recent, 1);
    await assert.rejects(run("<html></html>"), /no dated/);
  }
});

test("explicit event retains two independent sources and editorial feedback", t => {
  const dir = temp(t);
  const a = submit("https://example.org/a 事件=试验 反馈=采用", dir);
  const b = submit("https://example.org/b 事件=试验 反证", dir);
  assert.equal(a.event, "试验");
  assert.equal(b.event, a.event);
  assert.equal(a.feedback, "采用");
  assert.equal(b.duplicate, false);
  assert.equal(readdirSync(join(dir, "review")).length, 2);
});
