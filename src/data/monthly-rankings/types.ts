import type { LeaderboardDataSource } from "@/components/models/leaderboard-types";

export interface MonthlyEntry {
  key: string;
  name: string;
  organization: string;
  isChinese: boolean;
  isOpen: boolean | null;
  score: number;
  rank: number | null;
  /** Blended USD per 1M tokens (3:1 input:output) */
  blended: number | null;
  /** Composite score per blended USD; value list only */
  value?: number;
}

export interface MonthlySnapshot {
  month: string;
  frozenAt: string;
  leaderboardUpdatedAt: string;
  methodVersion: string;
  rankedCount: number;
  valueMinScore: number;
  dataSources: LeaderboardDataSource[];
  overall: MonthlyEntry[];
  value: MonthlyEntry[];
}
