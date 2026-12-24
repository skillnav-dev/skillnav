import test from "node:test";
import assert from "node:assert/strict";
import { needsEditorComment, parseEditorComment } from "./editor-comment.mjs";

const GOOD = "让 AI 助手直接连上 arXiv：搜论文、下载全文、按语义找相似工作，省去反复翻关键词的功夫。";

test("a finished sentence is kept, without fences or wrapping quotes", () => {
  assert.equal(parseEditorComment(GOOD), GOOD);
  assert.equal(parseEditorComment(`  “${GOOD}”\n`), GOOD);
  assert.equal(parseEditorComment("```text\n" + GOOD + "\n```"), GOOD);
});

test("quotes inside the sentence are kept", () => {
  const quoted = `「装机包」适合第一次配环境的人，一条命令装好整套工具，还能随时补装“漏掉的”。`;
  assert.equal(parseEditorComment(quoted), quoted);
  const both = "「装机包」适合第一次配环境的人，一条命令装好整套工具，也叫「全家桶」";
  assert.equal(parseEditorComment(both), both);
});

test("JSON replies are rejected, whole or cut off", () => {
  assert.equal(parseEditorComment(JSON.stringify({ text: GOOD })), null);
  assert.equal(parseEditorComment('{"answer":"让大模型真能上手操作网页：'), null);
  assert.equal(parseEditorComment('```json\n{"text":"' + GOOD + '"}\n```'), null);
});

test("empty, short, cut-off and rambling replies are rejected", () => {
  assert.equal(parseEditorComment(undefined), null);
  assert.equal(parseEditorComment(""), null);
  assert.equal(parseEditorComment("好用。"), null);
  assert.equal(parseEditorComment("监控画面终于能被 AI 直接调用了，把摄像头、事件、录像和智能检测统一"), null);
  assert.equal(parseEditorComment(GOOD.repeat(5)), null);
});

test("missing and JSON comments need a new one, normal ones do not", () => {
  for (const bad of [null, undefined, "", " ", '{ "text": "x" }', ' {"":"x"}']) {
    assert.equal(needsEditorComment(bad), true);
  }
  assert.equal(needsEditorComment(GOOD), false);
});
