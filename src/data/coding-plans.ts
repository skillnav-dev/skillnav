import { AFFILIATE_OVERRIDES } from "./free-tokens";
import { OVERSEAS_CODING_PLANS } from "./coding-plans-overseas";
import { DOMESTIC_CODING_PLANS } from "./coding-plans-domestic";

/**
 * AI coding subscription plans, maintained by hand.
 * Every figure comes from the vendor's own page (`sourceUrl`) as read on `checkedAt`.
 * Unknown values stay null and render as "官网未写明" — never fill them from memory.
 * When a price changes, update the tier, add a line to CODING_PLAN_CHANGES, and
 * check the amounts quoted in PICKS and FAQ of src/app/models/coding-plans/page.tsx.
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
  {
    date: "2026-12-31",
    text: "补上智谱 GLM Coding Plan（¥118 / ¥538 / ¥1,078）和 MiniMax M Plan（¥49 起）的月价，新增火山方舟 Agent Plan（Small、Medium 前两个月有限量优惠）；Claude、ChatGPT、Grok、百炼、Kimi 重新核对，价格没变。",
  },
  { date: "2026-12-11", text: "首次收录 9 个产品，价格逐家按官网核对。" },
  { date: "2026-10-30", text: "Anthropic 把 Max 20x 改名为 Ultra，价格不变（官方 changelog）。" },
  { date: "2026-07-30", text: "智谱 GLM Coding Plan 改为积分制（官方公告）。" },
  { date: "2026-03-20", text: "阿里云百炼 Coding Plan Lite 停止新购（官方文档）。" },
];

export function getCodingPlanAffiliateUrl(product: CodingPlanProduct): string | null {
  return product.affiliateId ? (AFFILIATE_OVERRIDES[product.affiliateId] ?? null) : null;
}

/** Plans whose card links to the given /models/providers/[slug] page. */
export function getProviderCodingPlans(providerSlug: string): CodingPlanProduct[] {
  return CODING_PLANS.filter((p) => p.providerPage === `/models/providers/${providerSlug}`);
}

/** Vendor topics (/topics/[slug]) that show their own subscription prices. */
const TOPIC_PLAN_IDS: Record<string, string> = {
  claude: "claude",
  openai: "chatgpt-codex",
  qwen: "aliyun-bailian",
  glm: "zhipu-glm",
};

export function getTopicCodingPlans(topicSlug: string): CodingPlanProduct[] {
  return CODING_PLANS.filter((p) => p.id === TOPIC_PLAN_IDS[topicSlug]);
}

export interface CodingPlanEntry {
  product: CodingPlanProduct;
  tier: CodingPlanTier;
  /** Monthly price in RMB, only for sorting and rough comparison */
  rmb: number;
}

/** Cheapest paid tier of every product with a published price, lowest first. */
export function getEntryTiers(usdToRmb: number): CodingPlanEntry[] {
  return CODING_PLANS.flatMap((product) => {
    const paid = product.tiers.flatMap((tier) =>
      tier.monthly && tier.monthly.amount > 0
        ? [{ product, tier, rmb: tier.monthly.amount * (tier.monthly.currency === "USD" ? usdToRmb : 1) }]
        : [],
    );
    return paid.sort((a, b) => a.rmb - b.rmb).slice(0, 1);
  }).sort((a, b) => a.rmb - b.rmb);
}
