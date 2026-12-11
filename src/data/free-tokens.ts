import syncedData from "./free-tokens-synced.json";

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
  url: string;
  baseUrl?: string;
  isAffiliate?: boolean;
  /** Official (non-affiliate) page, kept when `url` is swapped for a referral link */
  officialUrl?: string;
  /** Where the row's data comes from (upstream list or our own check of the official page) */
  dataSource?: string;
}

/**
 * Affiliate / referral URL overrides by provider `id`.
 * Daily upstream sync updates `free-tokens-synced.json` without ever overwriting these.
 * Example:
 *   siliconflow: "https://cloud.siliconflow.cn/i/YOUR_CODE",
 *   "aliyun-bailian": "https://...",
 */
export const AFFILIATE_OVERRIDES: Record<string, string> = {
  siliconflow: "https://cloud.siliconflow.cn/i/cpZlRoZv",
  "z-ai-zhipu-ai":
    "https://www.bigmodel.cn/invite?icode=ZJjyZVA6Im2s0tGsooIiMrC%2Fk7jQAKmT1mpEiZXXnFw%3D",
  "aliyun-bailian": "https://www.aliyun.com/minisite/goods?userCode=n8tlbu7p",
};

interface ZhLocalization {
  provider?: string;
  models?: string;
  quotaAmount: string;
  quota: string;
  tags: string[];
}

/**
 * Chinese localization & structured tags for upstream mnfst/awesome-free-llm-apis providers.
 * Daily sync refreshes upstream metadata without losing clean Chinese copy.
 */
const ZH_LOCALIZATION: Record<string, ZhLocalization> = {
  "google-gemini": {
    provider: "Google AI Studio",
    quotaAmount: "永久免费层",
    quota: "直接领 API Key 按 RPM/日频限额免费调用，免费层输入可能用于模型改进",
    tags: ["免绑卡", "数据可能用于训练"],
  },
  openrouter: {
    provider: "OpenRouter",
    quotaAmount: "多款 :free 模型",
    quota: "支持带 :free 后缀的免费开源模型，兼容 OpenAI SDK，按分钟/日限流",
    tags: ["免绑卡", "OpenAI 兼容"],
  },
  groq: {
    provider: "Groq",
    quotaAmount: "高速免费层",
    quota: "LPU 极速推理，开放多款开源模型免费调用，按 RPM / TPD 限流",
    tags: ["免绑卡", "OpenAI 兼容"],
  },
  "nvidia-nim": {
    provider: "NVIDIA NIM",
    models: "Nemotron 3 Ultra 等 90+ 款开源模型",
    quotaAmount: "免费开发额度",
    quota: "注册 NVIDIA 开发者计划即可免费体验百余款托管模型，单模型限速",
    tags: ["免绑卡", "OpenAI 兼容"],
  },
  "cloudflare-workers-ai": {
    provider: "Cloudflare Workers AI",
    quotaAmount: "1 万 Neurons/天",
    quota: "每天赠送 10,000 Neurons 免费额度，支持 60+ 开源模型，超额即停",
    tags: ["免绑卡", "每日刷新"],
  },
  siliconflow: {
    provider: "硅基流动 SiliconFlow",
    quotaAmount: "部分模型永久免费",
    quota: "部分小参数开源模型长期免费调用，目录内 100+ 模型多数按量计费",
    tags: ["免绑卡", "需实名", "OpenAI 兼容"],
  },
  "z-ai-zhipu-ai": {
    provider: "智谱 BigModel",
    models: "GLM-4.7-Flash / GLM-4.6V-Flash 等轻量版",
    quotaAmount: "Flash 永久免费",
    quota: "官方开放多款 Flash 轻量模型永久免费调用，无需绑卡",
    tags: ["免绑卡", "需实名"],
  },
  modelscope: {
    provider: "魔搭社区 ModelScope",
    models: "Qwen3.5 系列等支持 API-Inference 的开源模型",
    quotaAmount: "每日免费推理",
    quota: "注册用户可免费调用 API-Inference，需绑定阿里云账号并完成实名",
    tags: ["免绑卡", "需实名", "需绑阿里云"],
  },
  cohere: {
    provider: "Cohere",
    quotaAmount: "1,000 次/月",
    quota: "免费 Trial API Key，每月 1,000 次调用，仅限非商业测试用途",
    tags: ["免绑卡", "仅非商用"],
  },
  "ovhcloud-ai-endpoints": {
    provider: "OVHcloud AI Endpoints",
    quotaAmount: "2 RPM/IP 匿名免费",
    quota: "无需注册、无需 API Key 即可调用 20+ 欧洲托管开源模型，兼容 OpenAI",
    tags: ["免注册", "免 Key", "OpenAI 兼容"],
  },
  "kilo-code": {
    provider: "Kilo Code",
    quotaAmount: "免费池自动路由",
    quota: "免绑卡、免 Key，支持 kilo-auto/free 自动路由到免费模型池",
    tags: ["免绑卡", "免 Key"],
  },
  runcrate: {
    provider: "Runcrate",
    quotaAmount: "每周免费额度",
    quota: "使用注册满 30 天的 GitHub 账号登录可免绑卡调用 5 款开源模型，每周一重置",
    tags: ["免绑卡", "限 GitHub 登录", "每周刷新"],
  },
  "gonka-broker": {
    provider: "Gonka Broker",
    quotaAmount: "约 100 万 Token/月",
    quota: "永久免费层，每月重置，多模型共享额度；模型列表随网络治理轮换",
    tags: ["免绑卡", "需手机验证", "每月刷新"],
  },
  axforge: {
    provider: "AxForge",
    quotaAmount: "300 万 Token/30天",
    quota: "永久免费层，每 30 天 300 万 Token 共享额度；欧洲节点托管，兼容 OpenAI",
    tags: ["需绑卡不扣费", "OpenAI 兼容"],
  },
  "aion-labs": {
    provider: "Aion Labs",
    quotaAmount: "15 RPM · 2万/天",
    quota: "永久免费层，主打角色扮演与故事创作；需验证支付卡但不扣费",
    tags: ["需绑卡不扣费", "OpenAI 兼容"],
  },
  "llm7-io": {
    provider: "LLM7.io",
    quotaAmount: "免注册直连",
    quota: "无需账号与 Key 即可调用 turbo 模型；官方未明示限额，可能随时调整",
    tags: ["免注册", "免 Key", "稳定性未承诺"],
  },
};

/** Fallback Chinese tag extraction if upstream adds a brand-new provider. */
function inferTagsFromEnglish(text: string): string[] {
  const lower = text.toLowerCase();
  const tags: string[] = [];
  if (lower.includes("no credit card") || lower.includes("no card")) tags.push("免绑卡");
  else if (lower.includes("card")) tags.push("需绑卡验证");
  if (lower.includes("no api key") || lower.includes("no key")) tags.push("免 Key");
  if (lower.includes("no signup") || lower.includes("no account")) tags.push("免注册");
  if (lower.includes("non-commercial")) tags.push("仅非商用");
  if (lower.includes("phone")) tags.push("需手机验证");
  if (lower.includes("real-name") || lower.includes("identity verification")) tags.push("需实名");
  if (lower.includes("openai")) tags.push("OpenAI 兼容");
  return tags;
}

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
    quotaAmount: "每日高吞吐免费层",
    quota: "官方免费层每日提供高吞吐 Token 额度，推理速度极快",
    tags: ["免绑卡", "OpenAI 兼容"],
    region: "海外",
    lastVerified: "2026-12-03",
    url: "https://cloud.cerebras.ai/",
  },
  {
    id: "mistral-experiment",
    provider: "Mistral Experiment",
    models: "Mistral / Codestral 系列",
    quotaAmount: "Experiment 免费档",
    quota: "官方免费实验套餐，按 RPS 与日额度限流，适合开发调试",
    tags: ["免绑卡", "需手机验证"],
    region: "海外",
    lastVerified: "2026-12-03",
    url: "https://mistral.ai/pricing",
  },
  {
    id: "aliyun-bailian",
    provider: "阿里云百炼",
    models: "Qwen 系列与主流开源模型",
    quotaAmount: "各模型百万级试用",
    quota: "新开通多款模型各赠百万级免费 Token 试用额度，用完转按量计费",
    tags: ["需实名", "新人试用", "OpenAI 兼容"],
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://bailian.console.aliyun.com/",
  },
  {
    id: "volcengine-ark",
    provider: "火山方舟（字节）",
    models: "豆包大模型 / DeepSeek 等托管模型",
    quotaAmount: "新用户免费额度",
    quota: "官方新用户赠各模型免费推理额度，支持 OpenAI 兼容接口",
    tags: ["需实名", "新人试用", "OpenAI 兼容"],
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://console.volcengine.com/ark",
  },
  {
    id: "tencent-hunyuan",
    provider: "腾讯云混元",
    models: "混元 Lite / Turbo 系列",
    quotaAmount: "Lite 免费 + 资源包",
    quota: "官方提供混元 Lite 免费调用及新用户 Token 资源包",
    tags: ["需实名", "OpenAI 兼容"],
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://cloud.tencent.com/product/hunyuan",
  },
  {
    id: "baidu-qianfan",
    provider: "百度千帆",
    models: "ERNIE 轻量系列及托管开源模型",
    quotaAmount: "轻量免费 + 体验包",
    quota: "官方提供部分轻量模型免费额度与新用户 API 体验包",
    tags: ["需实名", "OpenAI 兼容"],
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://cloud.baidu.com/product/wenxinworkshop",
  },
  {
    id: "huawei-modelarts",
    provider: "华为云 ModelArts",
    models: "盘古及托管 DeepSeek / Qwen 模型",
    quotaAmount: "开发者体验额度",
    quota: "官方提供商用大模型免费体验额度与开发者试用包",
    tags: ["需实名", "新人试用"],
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://www.huaweicloud.com/product/modelarts/studio.html",
  },
  {
    id: "deepseek-official",
    provider: "DeepSeek 开放平台",
    models: "DeepSeek Chat / Reasoner",
    quotaAmount: "低价按量计费",
    quota: "官方按量计费，缓存命中价格极低（无常驻免费层）",
    tags: ["按量付费", "OpenAI 兼容"],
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
  const rawUpstream = (syncedData.items ?? []) as Array<
    Omit<FreeTokenItem, "quotaAmount" | "tags"> & {
      quotaAmount?: string;
      tags?: string[];
    }
  >;

  const upstream: FreeTokenItem[] = rawUpstream.map((item) => {
    const loc = ZH_LOCALIZATION[item.id];
    if (loc) {
      return {
        ...item,
        provider: loc.provider ?? item.provider,
        models: loc.models ?? item.models,
        quotaAmount: loc.quotaAmount,
        quota: loc.quota,
        tags: loc.tags,
      };
    }
    return {
      ...item,
      quotaAmount: item.quotaAmount || "永久免费层",
      tags: item.tags ?? inferTagsFromEnglish(item.quota),
    };
  });

  const seen = new Set(upstream.map((item) => item.id));

  const merged = [
    ...upstream.map((item) => ({
      ...item,
      dataSource: syncedData.source ?? "mnfst/awesome-free-llm-apis",
    })),
    ...EXTRA_FREE_TOKEN_ITEMS.filter((item) => !seen.has(item.id)).map((item) => ({
      ...item,
      dataSource: "官方页面（SkillNav 核对）",
    })),
  ].map((item) => {
    const withOfficial = { ...item, officialUrl: item.url };
    const affiliateUrl = AFFILIATE_OVERRIDES[item.id];
    if (affiliateUrl) {
      return { ...withOfficial, url: affiliateUrl, isAffiliate: true };
    }
    return withOfficial;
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
