import type { LeaderboardModel, LeaderboardDomainId } from "./leaderboard-types";

export type Currency = "USD" | "RMB";
export type ViewId = "overall" | LeaderboardDomainId;

// Same display rate as the pricing table on /models.
export const USD_TO_RMB = 7.25;

export function formatPrice(usd: number | null | undefined, currency: Currency): string {
  if (usd === null || usd === undefined) return "—";
  if (usd === 0) return "免费";
  const val = currency === "RMB" ? usd * USD_TO_RMB : usd;
  const symbol = currency === "RMB" ? "¥" : "$";
  if (val < 0.01) return `${symbol}${val.toFixed(4)}`;
  if (val < 1) return `${symbol}${val.toFixed(3)}`;
  return `${symbol}${val.toFixed(2)}`;
}

// Raw results come in three shapes: pass rates (0-1), Elo-like ratings, and dollars.
export function formatRaw(benchmarkId: string, raw: number): string {
  if (benchmarkId === "vending-bench-2") {
    return `$${Math.round(raw).toLocaleString("en-US")}`;
  }
  if (Math.abs(raw) <= 1) return `${(raw * 100).toFixed(1)}%`;
  return Math.round(raw).toLocaleString("en-US");
}

export function viewScore(model: LeaderboardModel, view: ViewId): number {
  return view === "overall" ? model.score : model.domains[view].score;
}

export function viewEvals(model: LeaderboardModel, view: ViewId): number {
  return view === "overall" ? model.coverage : model.domains[view].evals;
}

// Blended price per 1M tokens, assuming a 3:1 input:output mix.
export function blendedPrice(model: LeaderboardModel): number | null {
  if (!model.price) return null;
  return (3 * model.price.prompt + model.price.completion) / 4;
}
