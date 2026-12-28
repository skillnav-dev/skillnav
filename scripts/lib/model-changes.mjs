/**
 * Records the day each model's prices or eval results last really changed, in
 * src/data/model-changes.json. The sitemap reads it for `lastmod`.
 *
 * Both daily syncs (sync-models, sync-leaderboard) call recordModelChanges()
 * after writing their own file. Running it twice on the same data is a no-op.
 *
 * Each record keeps the values seen at the last change, not a hash, because:
 * - composite scores, ranks and value indexes are relative to the whole pool, so
 *   one new model moves nearly all of them. They are left out on purpose.
 * - arena ratings are refit upstream every few days and drift a few points. Such
 *   drift only counts once it adds up to ARENA_TOLERANCE since the last change.
 *
 * Models drop out of the upstream data for a day or two and come back unchanged.
 * That is not a change either, so their last record is kept while they are away.
 */

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const PRICING_PATH = join(ROOT, "src/data/models-pricing.json");
const LEADERBOARD_PATH = join(ROOT, "src/data/models-leaderboard.json");
const CONFIG_PATH = join(ROOT, "config/models-leaderboard.json");
const CHANGES_PATH = join(ROOT, "src/data/model-changes.json");

/** Elo points; same bar as tieThreshold() in src/data/model-best-ranking.ts. */
export const ARENA_TOLERANCE = 10;

// Billing variants ("x:free", "x:batch") share their base model's detail page.
const baseId = (id) => id.split(":")[0];

/**
 * Current prices and evals per detail page. Keyed by OpenRouter base id, or by
 * leaderboard key for models without a price. Keep in line with modelChangeKey()
 * in src/data/model-changes.ts.
 */
export function snapshotModels(pricingModels, leaderboardModels) {
  const snapshots = {};
  const at = (key) => (snapshots[key] ??= { prices: {}, evals: {} });

  for (const row of pricingModels) {
    at(baseId(row.id)).prices[row.id] = [row.promptPerMillion, row.completionPerMillion, ...(row.requestUsd ? [null, row.requestUsd] : [])];
  }
  for (const m of leaderboardModels) {
    const snapshot = at(m.price ? baseId(m.price.openrouterId) : m.key);
    for (const e of m.evals) snapshot.evals[e.id] = e.raw;
    if (!m.price) continue;
    const { openrouterId: id, prompt, completion, cacheRead } = m.price;
    // Prefer the pricing row, it is the fresher one between the two syncs.
    const row = snapshot.prices[id] ?? [prompt, completion];
    snapshot.prices[id] = [...row, cacheRead];
  }
  return snapshots;
}

const sameKeys = (a, b) => {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => k in b);
};

const samePrice = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

function isSame(prev, next, arenaIds) {
  if (!sameKeys(prev.prices, next.prices)) return false;
  const ids = Object.keys(next.prices);

  // Off the leaderboard: evals and the cache price that comes with them are
  // missing, not changed. Compare the input and output prices only.
  if (Object.keys(next.evals).length === 0) {
    return ids.every((id) => next.prices[id][3] === prev.prices[id][3] &&
      samePrice(next.prices[id].slice(0, 2), prev.prices[id].slice(0, 2)));
  }

  return (
    sameKeys(prev.evals, next.evals) &&
    ids.every((id) => samePrice(next.prices[id], prev.prices[id])) &&
    Object.entries(next.evals).every(([id, raw]) =>
      arenaIds.has(id)
        ? Math.abs(raw - prev.evals[id]) < ARENA_TOLERANCE
        : raw === prev.evals[id],
    )
  );
}

/** New or changed models get `date`; unchanged and currently missing ones keep their record. */
export function applyModelChanges(prevRecords, snapshots, arenaIds, date) {
  const records = {};
  for (const key of [...new Set([...Object.keys(prevRecords), ...Object.keys(snapshots)])].sort()) {
    const prev = prevRecords[key];
    const next = snapshots[key];
    const keep = prev && (!next || isSame(prev, next, arenaIds));
    records[key] = keep ? prev : { changedAt: date, ...next };
  }
  return records;
}

const readJson = (path) => JSON.parse(readFileSync(path, "utf-8"));

export function recordModelChanges(date = new Date().toISOString().slice(0, 10)) {
  const arenaIds = new Set(
    readJson(CONFIG_PATH).benchmarks.filter((b) => b.arenaConfig).map((b) => b.id),
  );
  const prev = existsSync(CHANGES_PATH) ? readJson(CHANGES_PATH).models : {};
  const snapshots = snapshotModels(readJson(PRICING_PATH).models, readJson(LEADERBOARD_PATH).models);
  const models = applyModelChanges(prev, snapshots, arenaIds, date);

  const changed = Object.keys(models).filter((key) => models[key] !== prev[key]).length;
  if (changed === 0) {
    console.log("[model-changes] no price or eval changes");
    return;
  }
  writeFileSync(CHANGES_PATH, serialize(models), "utf-8");
  console.log(`[model-changes] ${changed} of ${Object.keys(models).length} models changed`);
}

/** One line per model, so the daily diff shows exactly which models changed. */
export function serialize(models) {
  const lines = Object.entries(models).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  return `{\n  "models": {\n${lines.join(",\n")}\n  }\n}\n`;
}
