import { applyQuotaReview } from "@/lib/quota-review";
import reviews from "./free-quota-reviews.json";
import { AFFILIATE_OVERRIDES } from "./affiliate-programs";

export interface FreeTokenItem {
  id: string;
  provider: string;
  models: string;
  /** Short scannable headline quota (e.g. "1万 Neurons/天", "永久免费层") */
  quotaAmount: string;
  /** Concise Chinese explanation of quota & caveats */
  quota: string;
  /** Structured constraint tags (e.g. "免绑卡", "需实名", "仅非商用") */
  tags: string[];
  region: "海外" | "国内" | "全球";
  lastVerified: string;
  termsUrl?: string;
  needsReview?: boolean;
  url: string;
  baseUrl?: string;
  isAffiliate?: boolean;
  /** Official (non-affiliate) page, kept when `url` is swapped for a referral link */
  officialUrl?: string;
  /** Where the row's data comes from (upstream list or our own check of the official page) */
  dataSource?: string;
}

/**
 * Referral URLs by provider `id` now live in `affiliate-programs.ts` (one
 * registry with status and terms). Re-exported here so existing imports keep
 * working. The daily upstream sync never touches that file.
 */
export { AFFILIATE_OVERRIDES };

// The upstream sync is a discovery feed, never evidence of a policy review.
// Keep the reviewed eligibility, quota, URL and date together across all surfaces.
export function getFreeTokenItems(now = Date.now()): FreeTokenItem[] {
  return reviews.map((item) => {
    const affiliate = AFFILIATE_OVERRIDES[item.id];
    const reviewed = applyQuotaReview({
      ...item,
      region: item.region as FreeTokenItem["region"],
      officialUrl: item.termsUrl,
      needsReview: false,
      dataSource: "官方公开条款",
    }, now);
    return affiliate && !reviewed.needsReview
      ? { ...reviewed, url: affiliate, isAffiliate: true }
      : reviewed;
  });
}
