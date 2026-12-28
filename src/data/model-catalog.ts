import pricingJson from "./models-pricing.json";
import leaderboardJson from "./models-leaderboard.json";
import type {
  LeaderboardData,
  LeaderboardModel,
} from "@/components/models/leaderboard-types";

/**
 * One page-worthy model: merges the OpenRouter price list with the
 * leaderboard so every model gets a single /models/[slug] detail page.
 */

export interface CatalogPricing {
  id: string;
  name: string;
  contextLength: number | null;
  prompt: number;
  completion: number;
  cacheRead: number | null;
  isFree: boolean;
}

export interface CatalogModel {
  slug: string;
  name: string;
  organization: string;
  /** OpenRouter provider prefix, e.g. "deepseek" */
  providerSlug: string;
  isChinese: boolean;
  isOpen: boolean | null;
  /** YYYY-MM-DD, from the leaderboard or the OpenRouter listing date */
  releaseDate: string | null;
  requestId?: string;
  requestUsd?: number;
  pricing: CatalogPricing | null;
  /** Other billing modes of the same model, e.g. batch or TEE */
  variants: CatalogPricing[];
  leaderboard: LeaderboardModel | null;
  officialPricingUrl: string | null;
  openrouterUrl: string | null;
}

interface PricingRow {
  id: string;
  name: string;
  provider: string;
  providerSlug: string;
  contextLength: number;
  promptPerMillion: number;
  completionPerMillion: number;
  isFree: boolean;
  requestUsd?: number;
  created: number;
  url: string;
  officialPricingUrl?: string;
}

// Leaderboard organization names, keyed by OpenRouter provider prefix.
const ORG_BY_PROVIDER: Record<string, string> = {
  anthropic: "Anthropic",
  openai: "OpenAI",
  google: "Google DeepMind",
  "x-ai": "xAI",
  mistralai: "Mistral AI",
  "meta-llama": "Meta AI",
  qwen: "Alibaba",
  "z-ai": "Z.ai (Zhipu AI)",
  deepseek: "DeepSeek",
  moonshotai: "Moonshot",
  minimax: "MiniMax",
  "bytedance-seed": "ByteDance Seed",
  baidu: "Baidu",
  tencent: "Tencent",
  stepfun: "StepFun",
  xiaomi: "Xiaomi Corp",
};

const CHINESE_PROVIDERS = new Set([
  "qwen",
  "z-ai",
  "deepseek",
  "moonshotai",
  "minimax",
  "xiaomi",
  "bytedance-seed",
  "baidu",
  "tencent",
  "stepfun",
]);

// Slugs taken by static routes under /models.
const RESERVED_SLUGS = new Set(["leaderboard", "providers", "compare", "best", "alternatives", "monthly"]);

export function modelSlug(input: string): string {
  const base = input.includes("/") ? input.split("/")[1] : input;
  return base
    .toLowerCase()
    .replace(/[:.]/g, "-")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function toPricing(row: PricingRow): CatalogPricing {
  return {
    id: row.id,
    name: row.name,
    contextLength: row.contextLength || null,
    prompt: row.promptPerMillion,
    completion: row.completionPerMillion,
    cacheRead: null,
    isFree: row.isFree,
  };
}

function providerFromId(id: string | undefined, organization: string): string {
  if (id?.includes("/")) {
    const prefix = id.split("/")[0];
    if (prefix === "meta") return "meta-llama";
    return prefix === "stepfun-ai" ? "stepfun" : prefix;
  }
  const hit = Object.entries(ORG_BY_PROVIDER).find(([, org]) => org === organization);
  return hit ? hit[0] : modelSlug(organization);
}

function buildCatalog(): CatalogModel[] {
  const rows = (pricingJson.models ?? []) as PricingRow[];
  const leaderboard = (leaderboardJson as LeaderboardData).models;
  const lbByOpenrouterId = new Map(
    leaderboard
      .filter((m) => m.price?.openrouterId)
      .map((m) => [m.price!.openrouterId, m]),
  );

  const ids = new Set(rows.map((r) => r.id));
  const baseRows = rows.filter((r) => !r.id.includes(":") || !ids.has(r.id.split(":")[0]));
  const variantRows = rows.filter((r) => r.id.includes(":") && ids.has(r.id.split(":")[0]));

  const models: CatalogModel[] = baseRows.map((row) => {
    const lb = lbByOpenrouterId.get(row.id) ?? null;
    const pricing = toPricing(row);
    if (lb?.price) pricing.cacheRead = lb.price.cacheRead;
    return {
      slug: modelSlug(row.id),
      name: lb?.name ?? row.name,
      organization: lb?.organization ?? ORG_BY_PROVIDER[row.providerSlug] ?? row.provider,
      providerSlug: row.providerSlug,
      isChinese: lb?.isChinese ?? CHINESE_PROVIDERS.has(row.providerSlug),
      isOpen: lb?.isOpen ?? null,
      releaseDate: lb?.releaseDate ?? new Date(row.created * 1000).toISOString().slice(0, 10),
      requestId: row.requestUsd ? row.id : undefined,
      requestUsd: row.requestUsd,
      pricing: row.requestUsd ? null : pricing,
      variants: variantRows.filter((v) => !v.requestUsd && v.id.split(":")[0] === row.id).map(toPricing),
      leaderboard: lb,
      officialPricingUrl: row.officialPricingUrl ?? null,
      openrouterUrl: row.url,
    };
  });

  const covered = new Set(models.map((m) => m.leaderboard?.key).filter(Boolean));
  for (const lb of leaderboard) {
    if (covered.has(lb.key)) continue;
    const providerSlug = providerFromId(lb.price?.openrouterId, lb.organization);
    models.push({
      slug: modelSlug(lb.price?.openrouterId ?? lb.name),
      name: lb.name,
      organization: lb.organization,
      providerSlug,
      isChinese: lb.isChinese,
      isOpen: lb.isOpen,
      releaseDate: lb.releaseDate,
      pricing: lb.price
        ? {
            id: lb.price.openrouterId,
            name: lb.name,
            contextLength: null,
            prompt: lb.price.prompt,
            completion: lb.price.completion,
            cacheRead: lb.price.cacheRead,
            isFree: false,
          }
        : null,
      variants: [],
      leaderboard: lb,
      officialPricingUrl:
        rows.find((r) => r.providerSlug === providerSlug)?.officialPricingUrl ?? null,
      openrouterUrl: null,
    });
  }

  // Keep slugs unique and clear of static routes.
  const seen = new Map<string, number>();
  for (const m of models) {
    let slug = RESERVED_SLUGS.has(m.slug) ? `${m.slug}-model` : m.slug;
    const n = seen.get(slug) ?? 0;
    seen.set(slug, n + 1);
    if (n > 0) slug = `${slug}-${n + 1}`;
    m.slug = slug;
  }

  return models.sort((a, b) => (b.releaseDate ?? "").localeCompare(a.releaseDate ?? ""));
}

let cache: CatalogModel[] | null = null;

export function getModelCatalog(): CatalogModel[] {
  cache ??= buildCatalog();
  return cache;
}

export function getCatalogModel(slug: string): CatalogModel | null {
  return getModelCatalog().find((m) => m.slug === slug) ?? null;
}

export function getModelsByProvider(providerSlug: string): CatalogModel[] {
  return getModelCatalog().filter((m) => m.providerSlug === providerSlug);
}

/** OpenRouter id (variants included) → detail page slug, for linking price rows. */
export function getDetailSlugMap(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const m of getModelCatalog()) {
    if (m.requestId) map[m.requestId] = m.slug;
    if (m.pricing) map[m.pricing.id] = m.slug;
    for (const v of m.variants) map[v.id] = m.slug;
  }
  return map;
}

/** Leaderboard key → detail page slug. */
export function getLeaderboardSlugMap(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const m of getModelCatalog()) {
    if (m.leaderboard) map[m.leaderboard.key] = m.slug;
  }
  return map;
}

export const catalogUpdatedAt = pricingJson.updatedAt;
export const leaderboardData = leaderboardJson as LeaderboardData;
