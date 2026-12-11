import type { BestMetric } from "./model-best-for";

/**
 * "X 的替代品" pages (/models/alternatives/[name]).
 * Model targets rank Chinese models from today's leaderboard, so the copy here
 * must not name specific models. Tool targets list hand-picked platforms or
 * coding plans, each linking to an internal provider page.
 */

interface AlternativeBase {
  slug: string;
  /** Product name as people search for it, e.g. "ChatGPT" */
  name: string;
  /** H1 and title, search-style */
  question: string;
  /** Why people look for an alternative: access, price, payment */
  why: string[];
  /** Editorial take shown under the verdict */
  take: string;
  fitFor: string[];
  notFor: string[];
}

export interface ModelAlternativeTarget extends AlternativeBase {
  kind: "model";
  /** OpenRouter prefix of the product's maker; its best-ranked model is the benchmark */
  makerPrefix: string;
  /** How alternatives are ranked */
  metric: BestMetric;
  /** Label of the metric in copy, e.g. "综合分" */
  metricLabel: string;
  /** Drop alternatives below this overall score (keeps value rankings honest) */
  minScore?: number;
}

export interface PlatformAlternative {
  /** /models/providers/[slug] page */
  providerSlug: string;
  /** Key into CODING_PLANS (coding-plans*.ts) when the alternative is a coding plan */
  codingPlanId?: string;
  /** One-line hand-written note: what it replaces and the catch */
  note: string;
}

export interface ToolAlternativeTarget extends AlternativeBase {
  kind: "tool";
  verdict: string;
  items: PlatformAlternative[];
}

export type AlternativeTarget = ModelAlternativeTarget | ToolAlternativeTarget;

export const ALTERNATIVE_TARGETS: AlternativeTarget[] = [
  {
    kind: "model",
    slug: "chatgpt",
    name: "ChatGPT",
    question: "ChatGPT 国内替代品有哪些",
    makerPrefix: "openai",
    metric: { kind: "overall" },
    metricLabel: "综合分",
    why: [
      "OpenAI 不向中国大陆提供服务，国内网络和手机号都注册不了。",
      "订阅要海外信用卡，团队报销和开发票都麻烦。",
      "国产头部模型在知识问答和写作上已经够日常用，价格低很多。",
    ],
    take: "日常聊天、写作和资料整理，国产头部模型已经能替代；最难题目的推理和编程，OpenAI 旗舰仍然领先，差距看下面的分数。",
    fitFor: ["国内网络下要稳定使用的个人和团队", "需要人民币付款和发票的公司"],
    notFor: ["只做最难的推理、数学题，要用全榜最强模型的人"],
  },
  {
    kind: "model",
    slug: "claude",
    name: "Claude",
    question: "Claude 国内替代品有哪些（编程向）",
    makerPrefix: "anthropic",
    metric: { kind: "domain", domain: "coding" },
    metricLabel: "编程分",
    why: [
      "Anthropic 不向中国大陆提供服务，账号容易被封。",
      "Claude 旗舰单价是国产模型的几十倍，编程 Agent 跑一天花费很高。",
      "国产模型大多兼容 Claude Code 等编程工具，换模型不用换工作流。",
    ],
    take: "大多数人选 Claude 是为了写代码，所以这页按编程分排。国产编程分最高的几款能处理常规开发任务，但和 Claude 旗舰的编程分差距不小，复杂重构和长链路 Agent 任务仍建议用 Claude。",
    fitFor: ["用 Claude Code、Cursor 等工具写代码、想降成本的开发者", "国内团队要稳定可用的编程模型"],
    notFor: ["对代码质量要求极高、预算不敏感的关键项目"],
  },
  {
    kind: "model",
    slug: "gemini",
    name: "Gemini",
    question: "Gemini 国内替代品有哪些",
    makerPrefix: "google",
    metric: { kind: "overall" },
    metricLabel: "综合分",
    why: [
      "Google 服务在中国大陆无法直接访问。",
      "Gemini 免费层的输入可能被用于改进模型，敏感数据不适合。",
      "长上下文和多模态需求，国产模型也有对应选择。",
    ],
    take: "Gemini 的强项是长上下文和多模态。国产替代按综合分排，长文档场景再看各家的上下文窗口。",
    fitFor: ["要在国内直接调用、并在意数据合规的团队"],
    notFor: ["重度依赖 Google 生态（Workspace、Android）集成的人"],
  },
  {
    kind: "model",
    slug: "gpt-api",
    name: "GPT API",
    question: "GPT API 便宜的替代品有哪些",
    makerPrefix: "openai",
    metric: { kind: "value", base: "overall" },
    metricLabel: "每美元综合分",
    minScore: 50,
    why: [
      "OpenAI API 不对中国大陆开放，要海外卡和海外网络。",
      "大批量调用时，GPT 旗舰的输出价是最大的成本项。",
      "国产 API 大多兼容 OpenAI SDK，改 base URL 和 Key 就能切换。",
    ],
    take: "这页按性价比排：综合分除以每百万 token 混合价（输入输出 3:1），只看综合分 50 以上的国产模型，避免太弱的模型靠低价上榜。",
    fitFor: ["调用量大、对成本敏感的产品和批处理任务", "已经用 OpenAI SDK、想低成本切换的开发者"],
    notFor: ["必须用 OpenAI 专有功能（如特定的 Assistants 能力）的产品"],
  },
  {
    kind: "tool",
    slug: "cursor",
    name: "Cursor",
    question: "Cursor 国内替代有哪些（编程套餐）",
    verdict: "想继续用 AI 写代码又不想付美元订阅，最省事的是国产编程套餐：人民币付款，多数能接进 Claude Code、Cursor 等工具，按月几十元到上千元不等。",
    take: "Cursor 现在新用户要走 X Subscription，第三方模型另外计费；国产套餐把模型和额度打包，价格更好预估。",
    why: [
      "新用户要买 X Subscription，价格和计费规则变动多。",
      "要海外信用卡付款，国内团队报销不便。",
      "国产编程套餐已经能接主流编程工具，额度按月计。",
    ],
    fitFor: ["想用人民币订阅编程模型的个人开发者", "要按人头采购、开发票的小团队"],
    notFor: ["离不开 Cursor 编辑器专属功能（如自家补全模型）的人"],
    items: [
      { providerSlug: "qwen", codingPlanId: "aliyun-bailian", note: "一个套餐能用千问、Kimi、GLM、MiniMax 多家模型，用量上限写得清楚。" },
      { providerSlug: "doubao", codingPlanId: "volcengine-ark", note: "入门档价格低，额度在多个编程工具之间共用。" },
      { providerSlug: "zhipu", codingPlanId: "zhipu-glm", note: "主打 GLM 编程模型，接 Claude Code、Codex 等工具。" },
      { providerSlug: "kimi", codingPlanId: "kimi-code", note: "想用 Kimi 系列写代码选它，包年有折扣。" },
      { providerSlug: "minimax", codingPlanId: "minimax", note: "含语音、视频模型的多模态套餐，也能接 Claude Code、Cursor 等工具。" },
    ],
  },
  {
    kind: "tool",
    slug: "claude-code",
    name: "Claude Code",
    question: "Claude Code 国内怎么用、有哪些替代",
    verdict: "Claude Code 本身可以换模型：接国产编程套餐或国产 API，工具和工作流都不用变，费用改成人民币按月或按量。",
    take: "真正贵的是 Claude 订阅和 API，不是 Claude Code 这个工具。下面几家编程套餐的官方页都写了支持 Claude Code 或第三方工具接入。",
    why: [
      "Claude 订阅和 API 不对中国大陆开放，账号有封禁风险。",
      "Claude Code 跑 Agent 任务消耗大，按 Claude API 计费成本高。",
      "国产编程套餐能直接配置进 Claude Code。",
    ],
    fitFor: ["已经习惯 Claude Code、想在国内稳定用下去的开发者"],
    notFor: ["要 Claude 旗舰模型本身能力的人，换模型后效果会有差别"],
    items: [
      { providerSlug: "zhipu", codingPlanId: "zhipu-glm", note: "官方写明支持 Claude Code、Codex 等工具，主打 GLM 编程模型。" },
      { providerSlug: "kimi", codingPlanId: "kimi-code", note: "Kimi Code 会员，第三方工具（含 Claude Code）用 API Key 接入。" },
      { providerSlug: "qwen", codingPlanId: "aliyun-bailian", note: "一个套餐切换多家模型，适合想对比效果的人。" },
      { providerSlug: "doubao", codingPlanId: "volcengine-ark", note: "额度在 Claude Code 等多个工具之间共用。" },
      { providerSlug: "deepseek", note: "不买套餐也行：DeepSeek API 按量计费、单价低，适合用量不稳定的人。" },
    ],
  },
  {
    kind: "tool",
    slug: "openrouter",
    name: "OpenRouter",
    question: "OpenRouter 国内替代平台有哪些",
    verdict: "要在国内一个账号调用多家模型，硅基流动和云厂商的模型平台（阿里云百炼、火山方舟、百度千帆）是主要选择：人民币计费、能开发票，但基本只有国产和开源模型。",
    take: "OpenRouter 的优势是海外闭源模型全；国内平台换来的是付款方便和网络稳定。两者常常搭配用。",
    why: [
      "OpenRouter 要海外卡或加密货币充值。",
      "国内访问不稳定，生产环境延迟难保证。",
      "公司采购需要人民币合同和发票。",
    ],
    fitFor: ["主要用国产和开源模型、要人民币计费的团队"],
    notFor: ["必须调用 Claude、GPT、Gemini 等海外闭源模型的人"],
    items: [
      { providerSlug: "siliconflow", note: "一个账号调多家开源模型，部分小模型长期免费，接口兼容 OpenAI。" },
      { providerSlug: "qwen", note: "阿里云百炼：千问全系列加多家托管模型，新开通有免费试用额度。" },
      { providerSlug: "doubao", note: "火山方舟：豆包加 DeepSeek、Kimi 等托管模型，适合高并发。" },
      { providerSlug: "ernie", note: "百度千帆：文心加多家开源模型，已用百度智能云的团队顺手。" },
    ],
  },
];

export function getAlternativeTarget(slug: string): AlternativeTarget | null {
  return ALTERNATIVE_TARGETS.find((t) => t.slug === slug) ?? null;
}
