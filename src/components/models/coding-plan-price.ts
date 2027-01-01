import type { CodingPlanTier } from "@/data/coding-plans";
import { USD_TO_RMB } from "@/components/models/leaderboard-format";

/** Monthly price as shown on plan cards and tables; `sub` is the rough RMB amount. */
export function formatPlanPrice(tier: CodingPlanTier): { main: string; sub: string | null } {
  if (!tier.monthly) return { main: "官网未写明", sub: null };
  const { amount, currency } = tier.monthly;
  if (amount === 0) return { main: "免费", sub: null };
  if (currency === "CNY") return { main: `¥${amount.toLocaleString("zh-CN")}/月`, sub: null };
  return { main: `$${amount}/月`, sub: `约 ¥${Math.round(amount * USD_TO_RMB)}` };
}
