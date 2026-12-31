import changesJson from "./model-changes.json";
import type { CatalogModel } from "./model-catalog";

/**
 * Day each model's prices or evals last really changed, recorded by the daily
 * sync (scripts/lib/model-changes.mjs, which also defines what counts).
 */
const CHANGES = changesJson.models as Record<string, { changedAt: string }>;

/** Keep in line with snapshotModels() in scripts/lib/model-changes.mjs. */
function modelChangeKey(model: CatalogModel): string | undefined {
  return model.pricing ? model.pricing.id.split(":")[0] : model.requestId?.split(":")[0] ?? model.leaderboard?.key;
}

/** YYYY-MM-DD, or null for a model the sync has not recorded yet. */
export function getModelChangedAt(model: CatalogModel): string | null {
  const key = modelChangeKey(model);
  return (key && CHANGES[key]?.changedAt) || null;
}
