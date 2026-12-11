import { MONTHLY_SNAPSHOTS } from "./monthly-rankings/index";
import type { MonthlyEntry, MonthlySnapshot } from "./monthly-rankings/types";

export type { MonthlyEntry, MonthlySnapshot };

/** Newest first. */
export function getMonthlySnapshots(): MonthlySnapshot[] {
  return [...MONTHLY_SNAPSHOTS].sort((a, b) => b.month.localeCompare(a.month));
}

export function getMonthlySnapshot(month: string): MonthlySnapshot | null {
  return MONTHLY_SNAPSHOTS.find((s) => s.month === month) ?? null;
}

export function getPreviousSnapshot(month: string): MonthlySnapshot | null {
  return getMonthlySnapshots().find((s) => s.month < month) ?? null;
}

/** "2026-12" → "2026 年 12 月" */
export function monthLabel(month: string): string {
  const [y, m] = month.split("-");
  return `${y} 年 ${Number(m)} 月`;
}

/**
 * Position change against last month's list: positive = moved up,
 * "new" = not on last month's list, null = no previous month.
 */
export function positionChange(
  key: string,
  index: number,
  previous: MonthlyEntry[] | null,
): number | "new" | null {
  if (!previous) return null;
  const before = previous.findIndex((e) => e.key === key);
  return before === -1 ? "new" : before - index;
}
