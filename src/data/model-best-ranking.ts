import type { LeaderboardModel } from "@/components/models/leaderboard-types";
import { blendedPrice } from "@/components/models/leaderboard-format";
import { getModelCatalog, leaderboardData, type CatalogModel } from "./model-catalog";
import { getFreeTokenItems, type FreeTokenItem } from "./free-tokens";
import { getProviderByModelProvider, getProviderFreeTier } from "./model-providers";
import type { BestJob, BestMetric } from "./model-best-for";

/** Ranks leaderboard models for a /models/best/[job] page. */

export interface BestRow {
  model: CatalogModel;
  lb: LeaderboardModel;
  /** Value of the job's metric (score, Elo, score per $, or $) */
  value: number;
  /** Benchmarks behind this row's value */
  evals: number;
  blended: number | null;
}

// Overseas makers whose free quota rows live in free-tokens.ts (Chinese makers come from model-providers.ts).
const OVERSEAS_FREE_TIER: Record<string, string> = { google: "google-gemini" };

/** Official free API quota for a model's maker, if any (pay-as-you-go-only rows excluded). */
export function getModelFreeTier(model: CatalogModel): FreeTokenItem | null {
  const provider = getProviderByModelProvider(model.providerSlug);
  const item = provider
    ? getProviderFreeTier(provider)
    : (getFreeTokenItems().find((i) => i.id === OVERSEAS_FREE_TIER[model.providerSlug]) ?? null);
  return item && !item.tags.includes("按量付费") ? item : null;
}

function domainValue(lb: LeaderboardModel, metric: BestMetric): { value: number; evals: number } | null {
  switch (metric.kind) {
    case "overall":
      return lb.rank !== null ? { value: lb.score, evals: lb.coverage } : null;
    case "domain": {
      const d = lb.domains[metric.domain];
      // Domain scores with zero evals are imputed by the sync script; skip them.
      return d.evals > 0 ? { value: d.score, evals: d.evals } : null;
    }
    case "mix": {
      let sum = 0;
      let weight = 0;
      let evals = 0;
      for (const [id, w] of Object.entries(metric.weights)) {
        const d = lb.domains[id as keyof typeof lb.domains];
        if (!d || d.evals === 0) return null;
        sum += d.score * (w ?? 0);
        weight += w ?? 0;
        evals += d.evals;
      }
      return weight > 0 ? { value: sum / weight, evals } : null;
    }
    case "benchmark": {
      const hit = lb.evals.find((e) => e.id === metric.id);
      return hit ? { value: hit.raw, evals: 1 } : null;
    }
    case "value": {
      const base: BestMetric =
        metric.base === "overall" ? { kind: "overall" } : { kind: "domain", domain: metric.base };
      const v = domainValue(lb, base);
      const price = blendedPrice(lb);
      return v && price && price > 0 ? { value: v.value / price, evals: v.evals } : null;
    }
    case "price": {
      const price = blendedPrice(lb);
      return lb.rank !== null && price && price > 0 ? { value: price, evals: lb.coverage } : null;
    }
  }
}

/** Minimum evals for a row to count; domain-based jobs need two, per issue #56. */
function minEvals(metric: BestMetric): number {
  if (metric.kind === "domain" && metric.domain !== "knowledge") return 2;
  if (metric.kind === "value" && metric.base !== "overall") return 2;
  return 1;
}

export function rankJob(job: Pick<BestJob, "metric" | "filter">): BestRow[] {
  const f = job.filter ?? {};
  const rows: BestRow[] = [];
  for (const model of getModelCatalog()) {
    const lb = model.leaderboard;
    if (!lb) continue;
    if (f.chinese && !lb.isChinese) continue;
    if (f.open && !lb.isOpen) continue;
    if (f.minScore && lb.score < f.minScore) continue;
    if (f.minContext && (model.pricing?.contextLength ?? 0) < f.minContext) continue;
    if (f.freeTier && !getModelFreeTier(model)) continue;
    const v = domainValue(lb, job.metric);
    if (!v || v.evals < minEvals(job.metric)) continue;
    rows.push({ model, lb, value: v.value, evals: v.evals, blended: blendedPrice(lb) });
  }
  const asc = job.metric.kind === "price";
  return rows.sort((a, b) => (asc ? a.value - b.value : b.value - a.value) || b.lb.score - a.lb.score);
}

/** Benchmarks the job's ranking draws on, for the source list and the evidence notice. */
export function jobBenchmarks(job: BestJob) {
  const all = leaderboardData.benchmarks;
  const m = job.metric;
  if (m.kind === "benchmark") return all.filter((b) => b.id === m.id);
  if (m.kind === "domain") return all.filter((b) => b.domain === m.domain);
  if (m.kind === "mix") return all.filter((b) => b.domain in m.weights);
  if (m.kind === "value" && m.base !== "overall") return all.filter((b) => b.domain === m.base);
  return all;
}

export function isThinEvidence(job: BestJob): boolean {
  return Boolean(job.thinEvidence) || jobBenchmarks(job).length < 2;
}

/** A gap below this means "no clear winner" between #1 and #2. */
export function tieThreshold(metric: BestMetric): number | null {
  if (metric.kind === "benchmark") return 10; // Elo points
  if (metric.kind === "value" || metric.kind === "price") return null;
  return 1;
}
