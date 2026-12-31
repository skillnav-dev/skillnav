// Run with Node 22.18+ using node --test scripts/pptx-search.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { matchesPptxTask } from "../src/lib/pptx.ts";

test("matches common PPT requests, regardless of case, width and spacing", () => {
  for (const term of [
    "做PPT",
    "制作 ＰＰＴ",
    "幻灯片",
    "编辑演示文稿",
    "新建 pptx",
    "PowerPoint",
    "改 ppt",
    "PPT编辑",
    "做幻灯片",
    "演示文稿制作",
  ]) {
    assert.equal(matchesPptxTask(term), true, term);
  }
});

test("does not expand unrelated, partial or compound queries", () => {
  for (const term of [
    "",
    "P",
    "PDF",
    "做表格",
    "非PPT",
    "ppt转pdf",
    "ppt,word",
    "Power",
  ]) {
    assert.equal(matchesPptxTask(term), false, term);
  }
});
