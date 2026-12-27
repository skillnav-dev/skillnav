import { CODING_PLAN_CHANGES } from "@/data/coding-plans";
import freeTokensJson from "@/data/free-quota-reviews.json";
import { rankModelAlternatives } from "@/data/model-alternatives-ranking";
import type { AlternativeTarget } from "@/data/model-alternatives";
import { BEST_JOBS, type BestJob } from "@/data/model-best-for";
import { rankJob } from "@/data/model-best-ranking";
import { catalogUpdatedAt, leaderboardData, type CatalogModel } from "@/data/model-catalog";
import { getModelChangedAt } from "@/data/model-changes";
import { getMonthlySnapshots } from "@/data/monthly-rankings";

/**
 * Real `lastModified` dates for the sitemap: when the data shown on a page last
 * changed, never the build time. Pages without such a date return undefined and
 * go out without lastmod.
 */

type DateInput = string | null | undefined;

/** Newest valid date, or undefined when there is none. */
export function latestDate(dates: DateInput[]): Date | undefined {
  const times = dates.map((d) => Date.parse(d ?? "")).filter(Number.isFinite);
  return times.length > 0 ? new Date(Math.max(...times)) : undefined;
}

/** Last real price or eval change among the models a page shows. */
export function modelsChangedAt(models: CatalogModel[]): Date | undefined {
  return latestDate(models.map(getModelChangedAt));
}

export function bestJobChangedAt(job: BestJob): Date | undefined {
  return modelsChangedAt(rankJob(job).map((r) => r.model));
}

/** The index names the first model of every job. */
export function bestIndexChangedAt(): Date | undefined {
  return modelsChangedAt(BEST_JOBS.flatMap((job) => rankJob(job).slice(0, 1).map((r) => r.model)));
}

/** Tool alternatives are hand-written and undated, so only model ones have a date. */
export function alternativeChangedAt(target: AlternativeTarget): Date | undefined {
  if (target.kind === "tool") return undefined;
  const { benchmark, rows } = rankModelAlternatives(target);
  return modelsChangedAt([...rows, ...(benchmark ? [benchmark] : [])].map((r) => r.model));
}

/** Dates kept by the data files themselves, which are only rewritten on change. */
export const pricingChangedAt = latestDate([catalogUpdatedAt]);
export const leaderboardChangedAt = latestDate([leaderboardData.updatedAt]);
export const freeTokensChangedAt = latestDate(freeTokensJson.map((item) => item.lastVerified));
export const codingPlansChangedAt = latestDate(CODING_PLAN_CHANGES.map((c) => c.date));
export const monthlyChangedAt = latestDate(getMonthlySnapshots().map((m) => m.frozenAt));
