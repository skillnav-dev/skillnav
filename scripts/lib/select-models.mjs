/**
 * Picks which OpenRouter entries go into src/data/models-pricing.json.
 *
 * Per provider: the newest paid models, their billing variants (batch, TEE),
 * up to two free ones, plus every model ranked on the leaderboard. Variants do
 * not use up the per-provider quota, and ranked models are never cut by it.
 */

export const MAX_PAID_PER_PROVIDER = 8;
export const MAX_FREE_PER_PROVIDER = 2;

const newestFirst = (a, b) => b.created - a.created || a.id.localeCompare(b.id);
const baseId = (id) => id.split(":")[0];

/** OpenRouter ids of the models that currently have a leaderboard rank. */
export function rankedModelIds(leaderboard) {
  return new Set(
    (leaderboard?.models ?? [])
      .filter((m) => m.rank && m.price?.openrouterId)
      .map((m) => m.price.openrouterId),
  );
}

/**
 * @param entries normalized entries; `rankedOnly` marks makers we list only
 *   when one of their models is ranked
 * @param rankedIds Set from rankedModelIds()
 */
export function selectModels(entries, rankedIds) {
  const byProvider = new Map();
  for (const e of entries) {
    if (!byProvider.has(e.providerSlug)) byProvider.set(e.providerSlug, []);
    byProvider.get(e.providerSlug).push(e);
  }

  const selected = new Map();
  for (const list of byProvider.values()) {
    const ids = new Set(list.map((e) => e.id));
    const isVariant = (e) => e.id.includes(":") && ids.has(baseId(e.id));
    const open = list.filter((e) => !e.rankedOnly).sort(newestFirst);

    const newest = open
      .filter((e) => !e.isFree && !isVariant(e))
      .slice(0, MAX_PAID_PER_PROVIDER);
    const newestIds = new Set(newest.map((e) => e.id));
    const variants = open.filter(
      (e) => !e.isFree && isVariant(e) && newestIds.has(baseId(e.id)),
    );
    const free = open.filter((e) => e.isFree).slice(0, MAX_FREE_PER_PROVIDER);
    const ranked = list.filter((e) => rankedIds.has(e.id));

    for (const e of [...newest, ...variants, ...free, ...ranked])
      selected.set(e.id, e);
  }

  return [...selected.values()]
    .sort(newestFirst)
    .map((e) => {
      const row = { ...e };
      delete row.rankedOnly; // selection input only, not part of the data file
      return row;
    });
}
