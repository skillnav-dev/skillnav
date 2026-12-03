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
 * Affiliate / referral URL overrides by provider `id`.
 * Daily upstream sync updates `free-tokens-synced.json` without ever overwriting these.
 * Example:
 *   siliconflow: "https://cloud.siliconflow.cn/i/YOUR_CODE",
 *   "aliyun-bailian": "https://...",
 */
export const AFFILIATE_OVERRIDES: Record<string, string> = {};

/**
 * Major official cloud/model provider free-tier & new-user quota pages
 * not covered by mnfst/awesome-free-llm-apis.
 * Checked daily by `scripts/sync-models.mjs --check-links`.
 */
const EXTRA_FREE_TOKEN_ITEMS: FreeTokenItem[] = [
  {
    id: "cerebras",
    provider: "Cerebras Inference",
    models: "Llama / Qwen 高速推理模型",
    quota: "官方免费层每日高吞吐 Token 额度，适合低延迟场景",
    region: "海外",
    lastVerified: "2026-12-03",
    url: "https://cloud.cerebras.ai/",
  },
  {
    id: "mistral-experiment",
    provider: "Mistral Experiment",
    models: "Mistral / Codestral 系列",
    quota: "官方免费 Experiment 套餐，需手机验证，按 RPS 限流",
    region: "海外",
    lastVerified: "2026-12-03",
    url: "https://mistral.ai/pricing",
  },
  {
    id: "aliyun-bailian",
    provider: "阿里云百炼",
    models: "Qwen 系列与主流开源模型",
    quota: "官方新开通提供多款模型百万级免费 Token 试用额度（按地域规则）",
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://bailian.console.aliyun.com/",
  },
  {
    id: "volcengine-ark",
    provider: "火山方舟（字节跳动）",
    models: "豆包大模型 / DeepSeek 等托管模型",
    quota: "官方新用户赠各模型免费推理额度，支持 OpenAI 兼容接口",
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://console.volcengine.com/ark",
  },
  {
    id: "tencent-hunyuan",
    provider: "腾讯云混元",
    models: "混元 Lite / Turbo 系列",
    quota: "官方提供混元 Lite 免费调用及新用户 Token 资源包",
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://cloud.tencent.com/product/hunyuan",
  },
  {
    id: "baidu-qianfan",
    provider: "百度千帆",
    models: "ERNIE 轻量系列及托管开源模型",
    quota: "官方提供部分轻量模型免费额度与新用户 API 体验包",
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://cloud.baidu.com/product/wenxinworkshop",
  },
  {
    id: "huawei-modelarts",
    provider: "华为云 ModelArts Studio",
    models: "盘古及托管 DeepSeek / Qwen 模型",
    quota: "官方提供商用大模型免费体验额度与开发者试用包",
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://www.huaweicloud.com/product/modelarts/studio.html",
  },
  {
    id: "deepseek-official",
    provider: "DeepSeek 开放平台",
    models: "DeepSeek Chat / Reasoner",
    quota: "高性价比官方按量计费 + 缓存命中低价（无常驻免费层）",
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://platform.deepseek.com/",
  },
];

// Prioritize major official developer platforms at the top of the table
const PRIORITY_IDS = [
  "google-gemini",
  "openrouter",
  "groq",
  "cerebras",
  "nvidia-nim",
  "cloudflare-workers-ai",
  "aliyun-bailian",
  "volcengine-ark",
  "siliconflow",
  "z-ai-zhipu-ai",
  "modelscope",
  "tencent-hunyuan",
  "baidu-qianfan",
  "huawei-modelarts",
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
