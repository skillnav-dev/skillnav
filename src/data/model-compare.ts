import { getCatalogModel, type CatalogModel } from "./model-catalog";
import {
  MODEL_COMPARE_PAIRS,
  comparePairSlug,
  type ModelComparePairConfig,
} from "./model-compare-pairs";
import { getProviderByModelProvider, getProviderFreeTier } from "./model-providers";
import { getFreeTokenItems, type FreeTokenItem } from "./free-tokens";

/** A configured pair whose two models both exist in today's catalog. */
export interface ModelComparePair {
  slug: string;
  a: CatalogModel;
  b: CatalogModel;
  config: ModelComparePairConfig;
}

let cache: ModelComparePair[] | null = null;

export function getComparePairs(): ModelComparePair[] {
  cache ??= MODEL_COMPARE_PAIRS.flatMap((config) => {
    const a = getCatalogModel(config.a);
    const b = getCatalogModel(config.b);
    if (!a || !b) return [];
    return [{ slug: comparePairSlug(a.slug, b.slug), a, b, config }];
  });
  return cache;
}

export function getComparePair(slug: string): ModelComparePair | null {
  return getComparePairs().find((p) => p.slug === slug) ?? null;
}

/** Pairs that include this model, for the "常见对比" block on detail pages. */
export function getComparePairsForModel(modelSlug: string): ModelComparePair[] {
  return getComparePairs().filter((p) => p.a.slug === modelSlug || p.b.slug === modelSlug);
}

// Overseas free tiers that are per-model rather than per-provider.
const OVERSEAS_FREE_TIER_IDS: Record<string, string> = {
  google: "google-gemini",
};

/**
 * Free quota that covers this model. Chinese makers: the provider's own free
 * tier. Overseas makers: only when the free-tier row names this model.
 */
export function getModelFreeTier(model: CatalogModel): FreeTokenItem | null {
  const item = getSignupItem(model);
  // Same rule as /models/free: pay-as-you-go rows are not a free quota.
  return item && !item.tags.includes("按量付费") ? item : null;
}

/** The provider's sign-up row (may be paid-only), carrying any affiliate URL. */
function getSignupItem(model: CatalogModel): FreeTokenItem | null {
  const provider = getProviderByModelProvider(model.providerSlug);
  if (provider) return getProviderFreeTier(provider);
  const id = OVERSEAS_FREE_TIER_IDS[model.providerSlug];
  if (!id) return null;
  const item = getFreeTokenItems().find((i) => i.id === id);
  return item && item.models.includes(model.name) ? item : null;
}

/** Short note on whether a developer in mainland China can use it directly. */
export function getModelAvailability(model: CatalogModel): string {
  const base = model.isChinese
    ? "国内官方平台可直接开通，人民币计费"
    : "官方不面向中国大陆开放，国内通常经 OpenRouter 等第三方平台调用";
  return model.isOpen ? `${base}；开源权重，也能自己部署` : base;
}

export interface ModelTrialLink {
  href: string;
  label: string;
  provider: string;
  isAffiliate: boolean;
}

/** Best "去试用" target: provider sign-up row, then official console, then OpenRouter. */
export function getModelTrialLink(model: CatalogModel): ModelTrialLink | null {
  const signup = getSignupItem(model);
  if (signup) {
    const isFree = !signup.tags.includes("按量付费");
    return {
      href: signup.url,
      label: isFree ? `免费试用 · ${signup.provider}` : `去 ${signup.provider}`,
      provider: signup.id,
      isAffiliate: Boolean(signup.isAffiliate),
    };
  }
  const provider = getProviderByModelProvider(model.providerSlug);
  if (provider) {
    return {
      href: provider.consoleUrl,
      label: `去 ${provider.platform}`,
      provider: provider.slug,
      isAffiliate: false,
    };
  }
  if (model.openrouterUrl) {
    return { href: model.openrouterUrl, label: "去 OpenRouter 试用", provider: "openrouter", isAffiliate: false };
  }
  if (model.officialPricingUrl) {
    return {
      href: model.officialPricingUrl,
      label: `看 ${model.organization} 官方价格`,
      provider: model.providerSlug,
      isAffiliate: false,
    };
  }
  return null;
}
