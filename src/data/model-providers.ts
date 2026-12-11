import { getFreeTokenItems, type FreeTokenItem } from "./free-tokens";

/**
 * Chinese model makers that get a /models/providers/[slug] price page.
 * `providerSlug` matches the OpenRouter prefix used in models-pricing.json;
 * `freeTokenId` points at the matching row in free-tokens.ts (which carries
 * the affiliate URL, if any).
 */
export interface ModelProvider {
  slug: string;
  providerSlug: string;
  name: string;
  shortName: string;
  platform: string;
  intro: string;
  officialPricingUrl: string;
  consoleUrl: string;
  freeTokenId?: string;
}

export const CN_MODEL_PROVIDERS: ModelProvider[] = [
  {
    slug: "deepseek",
    providerSlug: "deepseek",
    name: "DeepSeek（深度求索）",
    shortName: "DeepSeek",
    platform: "DeepSeek 开放平台",
    intro:
      "DeepSeek 以低价和开放权重出名，官方 API 按量计费、缓存命中价格很低，适合大批量调用和编程场景。",
    officialPricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    consoleUrl: "https://platform.deepseek.com/",
    freeTokenId: "deepseek-official",
  },
  {
    slug: "qwen",
    providerSlug: "qwen",
    name: "通义千问（阿里云百炼）",
    shortName: "通义千问",
    platform: "阿里云百炼",
    intro:
      "通义千问是阿里的大模型系列，官方 API 在阿里云百炼开通，新开通的模型通常带免费试用额度，开源版本也能在各家平台调用。",
    officialPricingUrl: "https://help.aliyun.com/zh/model-studio/models",
    consoleUrl: "https://bailian.console.aliyun.com/",
    freeTokenId: "aliyun-bailian",
  },
  {
    slug: "zhipu",
    providerSlug: "z-ai",
    name: "智谱 GLM（BigModel）",
    shortName: "智谱 GLM",
    platform: "智谱 BigModel 开放平台",
    intro:
      "智谱的 GLM 系列覆盖旗舰到 Flash 轻量版，官方平台有长期免费的 Flash 模型，适合先免费试再按量付费。",
    officialPricingUrl: "https://open.bigmodel.cn/pricing",
    consoleUrl: "https://open.bigmodel.cn/",
    freeTokenId: "z-ai-zhipu-ai",
  },
  {
    slug: "kimi",
    providerSlug: "moonshotai",
    name: "Kimi（月之暗面）",
    shortName: "Kimi",
    platform: "Moonshot AI 开放平台",
    intro:
      "Kimi 是月之暗面的大模型系列，长上下文和编程能力是主要卖点，官方 API 在 Moonshot 开放平台按量计费。",
    officialPricingUrl: "https://platform.moonshot.cn/docs/pricing/chat",
    consoleUrl: "https://platform.moonshot.cn/",
  },
  {
    slug: "minimax",
    providerSlug: "minimax",
    name: "MiniMax",
    shortName: "MiniMax",
    platform: "MiniMax 开放平台",
    intro:
      "MiniMax 的 M 系列主打超长上下文和较低单价，官方 API 在 MiniMax 开放平台按量计费。",
    officialPricingUrl: "https://platform.minimaxi.com/document/Price",
    consoleUrl: "https://platform.minimaxi.com/",
  },
];

export function getModelProvider(slug: string): ModelProvider | null {
  return CN_MODEL_PROVIDERS.find((p) => p.slug === slug) ?? null;
}

export function getProviderByModelProvider(providerSlug: string): ModelProvider | null {
  return CN_MODEL_PROVIDERS.find((p) => p.providerSlug === providerSlug) ?? null;
}

/** Free-quota row for a provider, with the affiliate URL applied if one exists. */
export function getProviderFreeTier(provider: ModelProvider): FreeTokenItem | null {
  if (!provider.freeTokenId) return null;
  return getFreeTokenItems().find((item) => item.id === provider.freeTokenId) ?? null;
}
