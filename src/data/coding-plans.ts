import { AFFILIATE_OVERRIDES } from "./free-tokens";
import { OVERSEAS_CODING_PLANS } from "./coding-plans-overseas";
import { DOMESTIC_CODING_PLANS } from "./coding-plans-domestic";

/**
 * AI coding subscription plans, maintained by hand.
 * Every figure comes from the vendor's own page (`sourceUrl`) as read on `checkedAt`.
 * Unknown values stay null and render as "官网未写明" — never fill them from memory.
 * When a price changes, update the tier and add a line to CODING_PLAN_CHANGES.
 */
export interface CodingPlanTier {
  name: string;
  /** Monthly price as the vendor states it; null when the official page doesn't show it */
  monthly: { amount: number; currency: "USD" | "CNY" } | null;
  /** Extra price notes: annual billing, first-month offers, "from" prices */
  priceNote?: string;
  usage: string;
  models: string;
  tools: string;
}

export interface CodingPlanProduct {
  id: string;
  name: string;
  region: "海外" | "国内";
  /** One-line Chinese take on who it suits */
  summary: string;
  /** Whether mainland users can pay directly, only as far as the official page says */
  cnPayment: string;
  officialUrl: string;
  sourceUrl: string;
  checkedAt: string;
  /** Key into AFFILIATE_OVERRIDES when we have a referral link for this vendor */
  affiliateId?: string;
  /** Internal /models/providers/[slug] page */
  providerPage?: string;
  note?: string;
  tiers: CodingPlanTier[];
}

export const CODING_PLANS: CodingPlanProduct[] = [...OVERSEAS_CODING_PLANS, ...DOMESTIC_CODING_PLANS];

export interface CodingPlanChange {
  date: string;
  text: string;
}

/** Newest first. Our own edits plus vendor changes seen on official pages. */
export const CODING_PLAN_CHANGES: CodingPlanChange[] = [
  { date: "2026-12-11", text: "首次收录 9 个产品，价格逐家按官网核对。" },
  { date: "2026-10-30", text: "Anthropic 把 Max 20x 改名为 Ultra，价格不变（官方 changelog）。" },
  { date: "2026-07-30", text: "智谱 GLM Coding Plan 改为积分制（官方公告）。" },
  { date: "2026-03-20", text: "阿里云百炼 Coding Plan Lite 停止新购（官方文档）。" },
];

export function getCodingPlanAffiliateUrl(product: CodingPlanProduct): string | null {
  return product.affiliateId ? (AFFILIATE_OVERRIDES[product.affiliateId] ?? null) : null;
}
