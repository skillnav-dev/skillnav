export interface FreeTokenItem {
  id: string;
  provider: string;
  models: string;
  quota: string;
  region: "海外" | "国内" | "全球";
  lastVerified: string;
  url: string;
  isAffiliate?: boolean;
}

/**
 * Evergreen free / developer-tier LLM API quotas.
 * Checked daily by `scripts/sync-models.mjs --check-links`.
 * Replace `url` and set `isAffiliate: true` when an affiliate link is active.
 */
export const FREE_TOKEN_ITEMS: FreeTokenItem[] = [
  {
    id: "google-ai-studio",
    provider: "Google AI Studio",
    models: "Gemini Flash / Pro 系列",
    quota: "免费 API Key，按 RPM / 每日请求限额免费调用",
    region: "海外",
    lastVerified: "2026-12-03",
    url: "https://aistudio.google.com/apikey",
  },
  {
    id: "openrouter-free",
    provider: "OpenRouter Free",
    models: "多款带 :free 后缀开源模型",
    quota: "免绑卡可用，按每分钟与每日请求次数限流",
    region: "海外",
    lastVerified: "2026-12-03",
    url: "https://openrouter.ai/models?max_price=0",
  },
  {
    id: "groq",
    provider: "Groq Cloud",
    models: "Llama / Qwen / DeepSeek 蒸馏版",
    quota: "免费开发层，高速推理，按 RPM / TPD 限额",
    region: "海外",
    lastVerified: "2026-12-03",
    url: "https://console.groq.com/keys",
  },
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
    id: "github-models",
    provider: "GitHub Models",
    models: "GPT / Llama / DeepSeek / Mistral",
    quota: "GitHub 账号直接领 PAT 免费调试，按日限额",
    region: "全球",
    lastVerified: "2026-12-03",
    url: "https://docs.github.com/en/github-models",
  },
  {
    id: "cloudflare-workers-ai",
    provider: "Cloudflare Workers AI",
    models: "Llama / Qwen / Embedding / Whisper",
    quota: "每日 10,000 Neurons 免费额度，边缘直接调用",
    region: "全球",
    lastVerified: "2026-12-03",
    url: "https://developers.cloudflare.com/workers-ai/",
  },
  {
    id: "mistral-la-plateforme",
    provider: "Mistral Experiment",
    models: "Mistral / Codestral 系列",
    quota: "免费 Experiment 套餐，需手机验证，按 RPS 限流",
    region: "海外",
    lastVerified: "2026-12-03",
    url: "https://console.mistral.ai/",
  },
  {
    id: "siliconflow",
    provider: "硅基流动 SiliconFlow",
    models: "DeepSeek / Qwen / GLM 开源系列",
    quota: "新注册赠额度 + 部分小参数开源模型长期免费",
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://cloud.siliconflow.cn/",
  },
  {
    id: "zhipu-bigmodel",
    provider: "智谱 BigModel",
    models: "GLM Flash 系列",
    quota: "Flash 轻量模型开放免费调用，新用户赠体验包",
    region: "国内",
    lastVerified: "2026-12-03",
    url: "https://open.bigmodel.cn/",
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
