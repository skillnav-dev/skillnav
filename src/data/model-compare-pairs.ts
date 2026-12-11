/**
 * Hand-picked model pairs that get a /models/compare/[a]-vs-[b] page.
 *
 * Only popular pairs, not every combination: near-identical auto pages read
 * as thin content (ADR-002). Picking rule (issue #57): top of the overall
 * leaderboard against each other, Chinese flagships against each other, and
 * the popular "Chinese vs overseas" matchups.
 *
 * `a` / `b` are /models/[slug] slugs. Order does not matter here: the canonical
 * URL always puts the alphabetically smaller slug first and the reverse URL
 * 301s to it (see next.config.ts). Pairs whose models drop out of the daily
 * catalog sync are skipped at build time.
 *
 * `verdict`, `pickA`, `pickB` are written by hand from the data on the day in
 * `reviewedAt`; the numbers on the page are rendered live from the catalog.
 *
 * Keep these files free of path-alias imports: next.config.ts reads them to
 * build redirects.
 */

import { GLOBAL_PAIRS } from "./model-compare-pairs-global";
import { CN_PAIRS } from "./model-compare-pairs-cn";

export interface ModelComparePairConfig {
  a: string;
  b: string;
  /** One-line conclusion: who is better at what */
  verdict: string;
  /** Who should pick model `a` */
  pickA: string;
  /** Who should pick model `b` */
  pickB: string;
  /** YYYY-MM-DD the verdict was last checked against the data */
  reviewedAt: string;
}

export const MODEL_COMPARE_PAIRS: ModelComparePairConfig[] = [...GLOBAL_PAIRS, ...CN_PAIRS];

/** Canonical pair slug: alphabetical order, joined by "-vs-". */
export function comparePairSlug(a: string, b: string): string {
  return a < b ? `${a}-vs-${b}` : `${b}-vs-${a}`;
}

/** Non-canonical (reversed) slug, for the 301 redirect. */
export function reversedPairSlug(a: string, b: string): string {
  return a < b ? `${b}-vs-${a}` : `${a}-vs-${b}`;
}
