import syncedData from "./free-tokens-synced.json";

export interface FreeTokenItem {
  id: string;
  provider: string;
  models: string;
  quota: string;
  region: "海外" | "国内" | "全球";
  lastVerified: string;
  url: string;
  baseUrl?: string;
  isAffiliate?: boolean;
}

/**
 * Affiliate link overrides by provider `id` (e.g. "siliconflow": "https://...").
 * Daily upstream sync updates `free-tokens-synced.json` without ever overwriting these.
 */
export const AFFILIATE_OVERRIDES: Record<string, string> = {};

/**
 * Supplementary providers not covered by mnfst/awesome-free-llm-apis.
 * Checked daily by `scripts/sync-models.mjs --check-links`.
 */
const EXTRA_FREE_TOKEN_ITEMS: FreeTokenItem[] = [
  {
    id: "cerebras",
    provider: "Cerebras Inference",
    models: "Llama / Qwen 高速推理模型",
    quota: "免费层每日高吞吐 Token 额度，适合低延迟场景",
    region: "海外",
    lastVerified: "2026-12-03",
    url: "https://cloud.cerebras.ai/",
  },
  {
    id: "mistral-experiment",
    provider: "Mistral Experiment",
    models: "Mistral / Codestral 系列",
    quota: "免费 Experiment 套餐，需手机验证，按 RPS 限流",
    region: "海外",
    lastVerified: "2026-12-03",
    url: "https://console.mistral.ai/",
  },
  {
    id: "aliyun-bailian",
    provider: "阿里云百炼",
    models: "Qwen 系列与开源模型",
    quota: "各主流模型提供新开通免费百万级 Token 试用额度",
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://bailian.console.aliyun.com/",
  },
  {
    id: "deepseek-official",
    provider: "DeepSeek 开放平台",
    models: "DeepSeek Chat / Reasoner",
    quota: "高性价比官方按量计费 + 缓存命中低价（无免费层）",
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://platform.deepseek.com/",
  },
];

// Prioritize well-known developer platforms at the top of the table
const PRIORITY_IDS = [
  "google-gemini",
  "openrouter",
  "groq",
  "cerebras",
  "nvidia-nim",
  "cloudflare-workers-ai",
  "siliconflow",
  "z-ai-zhipu-ai",
  "modelscope",
  "aliyun-bailian",
  "deepseek-official",
];

export function getFreeTokenItems(): FreeTokenItem[] {
  const upstream = (syncedData.items ?? []) as FreeTokenItem[];
  const seen = new Set(upstream.map((item) => item.id));

  const merged = [
    ...upstream,
    ...EXTRA_FREE_TOKEN_ITEMS.filter((item) => !seen.has(item.id)),
  ].map((item) => {
    const affiliateUrl = AFFILIATE_OVERRIDES[item.id];
    if (affiliateUrl) {
      return { ...item, url: affiliateUrl, isAffiliate: true };
    }
    return item;
  });

  merged.sort((a, b) => {
    const ia = PRIORITY_IDS.indexOf(a.id);
    const ib = PRIORITY_IDS.indexOf(b.id);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.provider.localeCompare(b.provider);
  });

  return merged;
}
