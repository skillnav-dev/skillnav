import test from "node:test";
import assert from "node:assert/strict";
import { dailyBatch, priorityUrls } from "./lib/push-priority.mjs";

const SITE = "https://skillnav.dev";
const DAY = 86_400_000;
const entry = (path) => ({ loc: `${SITE}${path}`, lastmod: "" });
const entries = [
  entry("/articles/newest"),
  entry("/models/glm-5-4"),
  entry("/models/compare/a-vs-b"),
  entry("/skills/pdf"),
  entry("/models/free"),
  entry(""),
  entry("/topics/glm"),
  entry("/models/providers/zhipu"),
];

test("keeps selection pages only, hubs first", () => {
  const paths = priorityUrls(entries).map((u) => new URL(u).pathname);
  assert.deepEqual(paths, [
    "/",
    "/models/free",
    "/models/providers/zhipu",
    "/topics/glm",
    "/models/compare/a-vs-b",
    "/models/glm-5-4",
  ]);
});

test("covers every priority page once per cycle and repeats within a day", () => {
  const start = Date.parse("2026-12-31T16:00:00Z"); // 00:00 Beijing
  const seen = [0, 1].flatMap((d) => dailyBatch(entries, 4, start + d * DAY));
  assert.deepEqual([...seen].sort(), [...priorityUrls(entries)].sort());
  assert.deepEqual(dailyBatch(entries, 4, start), dailyBatch(entries, 4, start + DAY - 1));
});

test("returns everything when the limit is larger", () => {
  assert.equal(dailyBatch(entries, 50).length, 6);
  assert.deepEqual(dailyBatch([], 10), []);
});
