import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { canonical, submit, receive, reviewCards } from "./radar-inbox.mjs";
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

test("private or ignored links cannot start extraction", async t => {
  const dir = temp(t);
  let calls = 0;
  const extract = () => { calls++; throw Error("unexpected fetch"); };
  for (const note of ["只收藏", "仅收藏", "不发布", "私密"]) {
    const receipt = await receive("https://example.org/x 热点 " + note, dir,
      () => assert.fail("unexpected lookup"), extract);
    assert.equal(receipt.url, undefined);
  }
  assert.deepEqual(reviewCards(dir), []);
  await receive("https://example.org/x 反馈=忽略", dir, undefined, extract);
  await assert.rejects(receive("https://example.org/?access_token=a", dir, undefined, extract));
  assert.equal(calls, 0);
});

test("offline fallback retries once, preserves evidence and concurrent feedback", async t => {
  const root = temp(t);
  const url = "https://example.org/post";
  const fail = await receive(url + " 热点", root, undefined, async () => { throw Error(); });
  assert.ok(fail.warning);
  let calls = 0;
  const extract = async () => {
    calls++;
    submit(url + " 反馈=采用", root);
    return { title: "正文", excerpt: "实测", notes: ["污染"], feedback: "忽略" };
  };
  await receive(url + " 反馈=稍后看", root, undefined, extract);
  const result = await receive(url, root, () => [{url, title: "旧标题"}], extract);
  assert.equal(calls, 1);
  assert.equal(result.feedback, "采用");
  assert.equal(result.title, "正文");
  assert.equal(result.priority, "优先核实");
  assert.deepEqual(result.notes, ["热点", "反馈=稍后看", "反馈=采用"]);
  assert.equal(reviewCards(root).length, 1);
});

test("bad snapshot rows and older signed URLs stay out of review", t => {
  const url = "https://example.org/report";
  const card = submit(url, temp(t), () => [{url:"?"},{url,title:"Report"}]);
  assert.equal(card.title, "Report");
  assert.throws(() => canonical(url + "?X-Amz-Signature=example"));
});
