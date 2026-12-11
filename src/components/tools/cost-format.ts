import { USD_TO_RMB } from "@/components/models/leaderboard-format";

export function money(usd: number): string {
  if (usd === 0) return "$0";
  if (usd < 0.01) return `$${usd.toFixed(4)}`;
  if (usd < 100) return `$${usd.toFixed(2)}`;
  return `$${Math.round(usd).toLocaleString("en-US")}`;
}

export function rmb(usd: number): string {
  const v = usd * USD_TO_RMB;
  if (v === 0) return "¥0";
  if (v < 0.01) return `¥${v.toFixed(4)}`;
  if (v < 100) return `¥${v.toFixed(2)}`;
  return `¥${Math.round(v).toLocaleString("zh-CN")}`;
}
