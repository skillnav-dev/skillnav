import type { FreeTokenItem } from "@/data/free-tokens";

const DAY = 86_400_000;
const BEIJING_OFFSET = 8 * 3_600_000;

export function beijingDayStart(now: number) {
  return Math.floor((now + BEIJING_OFFSET) / DAY) * DAY - BEIJING_OFFSET;
}

// A stale page can lose eligibility, but a slow device clock must never restore it.
export function applyQuotaReview(item: FreeTokenItem, now: number): FreeTokenItem {
  const verified = Date.parse(item.lastVerified + "T00:00:00+08:00");
  if (item.needsReview || now < verified + 30 * DAY) return item;
  return {
    ...item,
    needsReview: true,
    dataSource: "待复核，请先查看官方条件",
    ...(item.isAffiliate ? { url: item.officialUrl ?? item.termsUrl ?? "/models/free", isAffiliate: false } : {}),
  };
}
