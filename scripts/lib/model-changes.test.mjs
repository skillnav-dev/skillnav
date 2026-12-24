import test from "node:test";
import assert from "node:assert/strict";
import { applyModelChanges, snapshotModels, serialize, ARENA_TOLERANCE } from "./model-changes.mjs";

const arena = new Set(["arena-text"]);
const row = (id, prompt = 1, completion = 2) => ({
  id, promptPerMillion: prompt, completionPerMillion: completion, name: id, contextLength: 1000,
});
const ranked = (key, { id = `org/${key}`, evals = { scicode: 0.5, "arena-text": 1500 }, cacheRead = 0.1, ...rest } = {}) => ({
  key, score: 60, rank: 1, valueIndex: 50, ...rest,
  evals: Object.entries(evals).map(([k, raw]) => ({ id: k, raw })),
  price: id && { openrouterId: id, prompt: 1, completion: 2, cacheRead },
});
const run = (prev, pricing, leaderboard, date) =>
  applyModelChanges(prev, snapshotModels(pricing, leaderboard), arena, date);
const base = () => run({}, [row("org/a"), row("org/b")], [ranked("a"), ranked("b")], "2026-01-01");

test("the same data on a later day changes nothing", () => {
  const first = base();
  const second = run(first, [row("org/a"), row("org/b")], [ranked("a"), ranked("b")], "2026-01-02");
  assert.equal(serialize(second), serialize(first));
});

test("a price change dates only that model", () => {
  const next = run(base(), [row("org/a", 3), row("org/b")], [ranked("a"), ranked("b")], "2026-01-02");
  assert.equal(next["org/a"].changedAt, "2026-01-02");
  assert.equal(next["org/b"].changedAt, "2026-01-01");
});

test("pool-relative scores and ranks are not a change", () => {
  const moved = ranked("a", { score: 61, rank: 9, valueIndex: 3 });
  const next = run(base(), [row("org/a"), row("org/b")], [moved, ranked("b")], "2026-01-02");
  assert.equal(next["org/a"].changedAt, "2026-01-01");
});

test("a new, removed or corrected eval result is a change", () => {
  for (const evals of [
    { scicode: 0.5, "arena-text": 1500, rli: 0.1 },
    { scicode: 0.5 },
    { scicode: 0.51, "arena-text": 1500 },
  ]) {
    const next = run(base(), [row("org/a")], [ranked("a", { evals })], "2026-01-02");
    assert.equal(next["org/a"].changedAt, "2026-01-02", JSON.stringify(evals));
  }
});

test("arena drift counts only once it adds up to the tolerance", () => {
  let records = base();
  const step = (rating, date) => {
    const m = ranked("a", { evals: { scicode: 0.5, "arena-text": rating } });
    records = run(records, [row("org/a")], [m], date);
    return records["org/a"].changedAt;
  };
  assert.equal(step(1500 + ARENA_TOLERANCE * 0.6, "2026-01-02"), "2026-01-01");
  assert.equal(step(1500 + ARENA_TOLERANCE * 1.2, "2026-01-03"), "2026-01-03");
});

test("billing variants belong to the base model's page", () => {
  const next = run(base(), [row("org/a"), row("org/a:batch"), row("org/b")], [ranked("a"), ranked("b")], "2026-01-02");
  assert.deepEqual(Object.keys(next), ["org/a", "org/b"]);
  assert.equal(next["org/a"].changedAt, "2026-01-02");
});

test("a model falling out of the price list keeps its date while the leaderboard still prices it", () => {
  const next = run(base(), [row("org/b")], [ranked("a"), ranked("b")], "2026-01-02");
  assert.equal(next["org/a"].changedAt, "2026-01-01");
});

test("models without a price are keyed by leaderboard key", () => {
  const next = run({}, [], [ranked("c", { id: null })], "2026-01-02");
  assert.deepEqual(Object.keys(next), ["c"]);
});

test("a model that vanishes and comes back unchanged keeps its date", () => {
  const away = run(base(), [row("org/b")], [ranked("b")], "2026-01-02");
  const back = run(away, [row("org/a"), row("org/b")], [ranked("a"), ranked("b")], "2026-01-03");
  assert.equal(serialize(back), serialize(base()));
});

test("a model that comes back with a new price or eval gets that day's date", () => {
  const away = run(base(), [row("org/b")], [ranked("b")], "2026-01-02");
  for (const [pricing, lb] of [
    [row("org/a", 3), ranked("a")],
    [row("org/a"), ranked("a", { evals: { scicode: 0.6, "arena-text": 1500 } })],
  ]) {
    assert.equal(run(away, [pricing], [lb], "2026-01-03")["org/a"].changedAt, "2026-01-03");
  }
});

test("dropping off the leaderboard and returning is not a change, a price change meanwhile is", () => {
  const off = run(base(), [row("org/a"), row("org/b")], [ranked("b")], "2026-01-02");
  assert.equal(off["org/a"].changedAt, "2026-01-01");
  const back = run(off, [row("org/a"), row("org/b")], [ranked("a"), ranked("b")], "2026-01-03");
  assert.equal(back["org/a"].changedAt, "2026-01-01");
  assert.equal(run(base(), [row("org/a", 3)], [], "2026-01-02")["org/a"].changedAt, "2026-01-02");
});

test("a model listed without evals gets a new date when its first evals arrive", () => {
  const listed = run({}, [row("org/a")], [], "2026-01-01");
  const next = run(listed, [row("org/a")], [ranked("a")], "2026-01-02");
  assert.equal(next["org/a"].changedAt, "2026-01-02");
});
