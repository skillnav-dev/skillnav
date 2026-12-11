import { getFreeTokenItems, type FreeTokenItem } from "./free-tokens";
import { getModelCatalog, getModelsByProvider, type CatalogModel } from "./model-catalog";
import { CN_MODEL_PROVIDERS, MODEL_HOSTS } from "./model-provider-list";

export { CN_MODEL_PROVIDERS, MODEL_HOSTS };

/**
 * One /models/providers/[slug] price page: either a model maker or an
 * inference platform ("host") that resells several makers' models.
 * `freeTokenId` points at the matching row in free-tokens.ts (which carries
 * the affiliate URL, if any).
 */
export interface ModelProvider {
  slug: string;
  kind: "maker" | "host";
  /** Maker only: OpenRouter prefix used in models-pricing.json */
  providerSlug?: string;
  /** Host only: maker prefixes whose catalog models the platform serves */
  hostedProviders?: string[];
  /** Host only: list open-weight models only */
  openWeightsOnly?: boolean;
  name: string;
  shortName: string;
  platform: string;
  intro: string;
  /** Who this platform suits, one sentence */
  fit: string;
  /** Who should look elsewhere, one sentence */
  notFit: string;
  officialPricingUrl: string;
  consoleUrl: string;
  freeTokenId?: string;
}

/** Every provider page: makers first, then inference platforms. */
export const ALL_PROVIDER_PAGES: ModelProvider[] = [...CN_MODEL_PROVIDERS, ...MODEL_HOSTS];

export function getModelProvider(slug: string): ModelProvider | null {
  return ALL_PROVIDER_PAGES.find((p) => p.slug === slug) ?? null;
}

/** Maker page for a model's OpenRouter prefix (hosts are never returned). */
export function getProviderByModelProvider(providerSlug: string): ModelProvider | null {
  return CN_MODEL_PROVIDERS.find((p) => p.providerSlug === providerSlug) ?? null;
}

/** Free-quota row for a provider, with the affiliate URL applied if one exists. */
export function getProviderFreeTier(provider: ModelProvider): FreeTokenItem | null {
  if (!provider.freeTokenId) return null;
  return getFreeTokenItems().find((item) => item.id === provider.freeTokenId) ?? null;
}

const HOST_TABLE_LIMIT = 30;

/**
 * Models shown in a provider page's price table. Makers list their own
 * lineup; hosts list priced models from the makers they serve, best-ranked
 * first, capped so the page stays readable.
 */
export function getProviderPageModels(provider: ModelProvider): CatalogModel[] {
  if (provider.kind === "maker") {
    return provider.providerSlug ? getModelsByProvider(provider.providerSlug) : [];
  }
  const hosted = new Set(provider.hostedProviders ?? []);
  const rank = (m: CatalogModel) => m.leaderboard?.rank ?? Number.MAX_SAFE_INTEGER;
  return getModelCatalog()
    .filter((m) => hosted.has(m.providerSlug) && m.pricing && !m.pricing.isFree)
    .filter((m) => !provider.openWeightsOnly || m.isOpen === true)
    .sort((a, b) => rank(a) - rank(b) || a.pricing!.prompt - b.pricing!.prompt)
    .slice(0, HOST_TABLE_LIMIT);
}
