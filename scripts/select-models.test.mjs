import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_PAID_PER_PROVIDER,
  rankedModelIds,
  selectModels,
} from "./lib/select-models.mjs";

const entry = (id, created, extra = {}) => ({
  id,
  created,
  providerSlug: id.split("/")[0],
  isFree: false,
  rankedOnly: false,
  ...extra,
});
const ids = (rows) => rows.map((r) => r.id);
const many = (n) =>
  Array.from({ length: n }, (_, i) => entry(`acme/m${i + 1}`, 100 - i));

test("keeps the newest paid models up to the quota", () => {
  const got = ids(selectModels(many(12), new Set()));
  assert.equal(got.length, MAX_PAID_PER_PROVIDER);
  assert.equal(got[0], "acme/m1");
});

test("a ranked model outside the quota is kept and displaces nothing", () => {
  const got = ids(selectModels(many(12), new Set(["acme/m12"])));
  assert.equal(got.length, MAX_PAID_PER_PROVIDER + 1);
  assert.ok(got.includes("acme/m8") && got.includes("acme/m12"));
});

test("batch and TEE variants stay but do not use up the quota", () => {
  const variants = [
    entry("acme/m1:batch", 100),
    entry("acme/m1:tee", 100),
    entry("acme/m12:batch", 89),
  ];
  const got = ids(selectModels([...many(12), ...variants], new Set()));
  assert.equal(got.length, MAX_PAID_PER_PROVIDER + 2);
  assert.ok(got.includes("acme/m1:batch") && got.includes("acme/m1:tee"));
  assert.ok(!got.includes("acme/m12:batch"));
});

test("a variant whose base model is missing counts as a model", () => {
  const got = ids(selectModels([entry("acme/solo:batch", 5)], new Set()));
  assert.deepEqual(got, ["acme/solo:batch"]);
});

test("free models keep their own quota of two", () => {
  const free = [1, 2, 3].map((i) => entry(`acme/f${i}`, i, { isFree: true }));
  const got = ids(selectModels([...many(8), ...free], new Set()));
  assert.equal(got.length, 10);
  assert.ok(!got.includes("acme/f1"));
});

test("rankedOnly makers appear only through the leaderboard", () => {
  const rows = [
    entry("nvidia/a", 9, { rankedOnly: true }),
    entry("nvidia/b", 8, { rankedOnly: true }),
    // Same provider, second prefix: must not push the older rows out.
    ...many(8).map((m) => ({ ...m, providerSlug: "meta-llama" })),
    entry("meta/new", 200, { rankedOnly: true, providerSlug: "meta-llama" }),
  ];
  const got = ids(selectModels(rows, new Set(["nvidia/b", "meta/new"])));
  assert.ok(got.includes("nvidia/b") && !got.includes("nvidia/a"));
  assert.ok(got.includes("meta/new") && got.includes("acme/m8"));
});

test("output is deduplicated, newest first, without internal fields", () => {
  const got = selectModels(many(3), new Set(["acme/m1", "acme/m2"]));
  assert.deepEqual(ids(got), ["acme/m1", "acme/m2", "acme/m3"]);
  assert.ok(!("rankedOnly" in got[0]));
});

test("rankedModelIds ignores unranked and unpriced models", () => {
  const models = [
    { rank: 1, price: { openrouterId: "a/x" } },
    { rank: null, price: { openrouterId: "a/y" } },
    { rank: 2, price: null },
  ];
  assert.deepEqual([...rankedModelIds({ models })], ["a/x"]);
  assert.equal(rankedModelIds(null).size, 0);
});
