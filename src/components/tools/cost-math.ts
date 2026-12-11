/** One priced model the calculator can pick, serialized from the server catalog. */
export interface CostModel {
  slug: string;
  name: string;
  organization: string;
  isChinese: boolean;
  /** USD per 1M input tokens */
  prompt: number;
  /** USD per 1M output tokens */
  completion: number;
  /** USD per 1M cached input tokens; null when the model has no cache price */
  cacheRead: number | null;
  score: number | null;
  rank: number | null;
  freeTier: { provider: string; quotaAmount: string } | null;
  trial: { href: string; label: string; provider: string; isAffiliate: boolean } | null;
}

export interface Workload {
  requestsPerMonth: number;
  inputTokens: number;
  outputTokens: number;
  /** Share of input tokens served from cache, 0–1 */
  cacheHitRate: number;
}

export interface CostBreakdown {
  input: number;
  output: number;
  total: number;
  perRequest: number;
}

/**
 * Monthly USD cost. Cached input uses the cache-read price when the model has
 * one; otherwise it is billed as normal input.
 */
export function monthlyCost(model: CostModel, w: Workload): CostBreakdown {
  const hit = Math.min(Math.max(w.cacheHitRate, 0), 1);
  const cachePrice = model.cacheRead ?? model.prompt;
  const inputPerReq = (w.inputTokens * ((1 - hit) * model.prompt + hit * cachePrice)) / 1_000_000;
  const outputPerReq = (w.outputTokens * model.completion) / 1_000_000;
  const input = inputPerReq * w.requestsPerMonth;
  const output = outputPerReq * w.requestsPerMonth;
  return { input, output, total: input + output, perRequest: inputPerReq + outputPerReq };
}

/** Score gap that still counts as the same tier as the baseline. */
export const SAME_TIER_GAP = 3;

/**
 * Cheaper models in the same tier as `baseline`: ranked, composite score no
 * more than SAME_TIER_GAP below it, sorted by monthly cost.
 */
export function cheaperAlternatives(
  baseline: CostModel,
  models: CostModel[],
  w: Workload,
  limit = 5,
): { model: CostModel; cost: number; saving: number }[] {
  if (baseline.score === null) return [];
  const baseCost = monthlyCost(baseline, w).total;
  return models
    .filter((m) => m.slug !== baseline.slug && m.score !== null && m.score >= baseline.score! - SAME_TIER_GAP)
    .map((m) => ({ model: m, cost: monthlyCost(m, w).total }))
    .filter((r) => r.cost < baseCost)
    .sort((a, b) => a.cost - b.cost)
    .slice(0, limit)
    .map((r) => ({ ...r, saving: baseCost > 0 ? 1 - r.cost / baseCost : 0 }));
}
