import assert from "node:assert/strict";
import { test } from "node:test";
import { isMissingRow } from "../src/lib/data/read-result.ts";

test("only an explicit zero-rows answer counts as missing", (t) => {
  const log = t.mock.method(console, "error", () => {});
  assert.equal(isMissingRow("x", null, { code: "PGRST116" }), true);
  assert.equal(isMissingRow("x", { slug: "a" }, null), false);
  assert.equal(log.mock.callCount(), 0);
});

test("failed reads throw without upstream details", (t) => {
  const log = t.mock.method(console, "error", () => {});
  const upstream = { code: "PGRST002", message: "secret" };
  // The last case is an empty upstream 404: no data and no error.
  for (const error of [upstream, { message: "secret" }, null]) {
    assert.throws(() => isMissingRow("x", null, error), {
      message: "x: read failed",
    });
  }
  assert.ok(!JSON.stringify(log.mock.calls.map((c) => c.arguments)).includes("secret"));
});
