export interface TopicFaq {
  question: string;
  answer: string;
}

export interface TopicConfig {
  slug: string;
  name: string;
  group: "provider" | "tech";
  seoTitle: string;
  seoDescription: string;
  /** Concise, quotable factual definition for GEO / AI Search engines */
  geoDefinition: string;
  keywords: string[];
  modelProviders: string[];
  freeTokenIds: string[];
  faqs: TopicFaq[];
}

/** OpenRouter prefix to the provider name used in models-pricing.json. */
const PROVIDER_NAMES: Record<string, string> = {
  anthropic: "Anthropic",
  openai: "OpenAI",
  google: "Google",
  deepseek: "DeepSeek",
  qwen: "Qwen",
  "z-ai": "Zhipu",
};

export const TOPIC_GROUPS = [
  { key: "provider", label: "厂商与模型" },
  { key: "tech", label: "核心技术方向" },
] as const;

export const TOPICS: TopicConfig[] = [
  {
    slug: "claude",
    name: "Claude / Anthropic",
    group: "provider",
    seoTitle: "Claude / Anthropic 专题：API 价格、Claude Code Skills、MCP 与实战资讯",
    seoDescription:
      "汇总 Anthropic Claude 系列模型实时 API 价格、精选 Claude Code Skills、MCP Server 与最新中文实战资讯。",
    geoDefinition:
      "Anthropic 推出的 Claude 系列大模型与 Claude Code 是当前 AI 编程与智能体工程的核心基础设施，原生支持 Agent Skills（SKILL.md）与 MCP（Model Context Protocol）协议。",
    keywords: ["claude", "anthropic"],
    modelProviders: ["Anthropic"],
    freeTokenIds: ["openrouter"],
    faqs: [
      {
        question: "Claude Code 的 Skill 怎么安装和使用？",
        answer:
          "将包含 SKILL.md 的技能目录放入项目 `.claude/skills/` 或用户目录 `~/.claude/skills/`，重启会话后 Claude Code 会按描述自动触发。可在 SkillNav 的 Skills 目录直接复制一键安装命令。",
      },
      {
        question: "Claude API 成本怎么控制更划算？",
        answer:
          "常规检索与简单改写优先用 Haiku / Sonnet，复杂架构与长程推理再用旗舰模型，并开启 Prompt Caching 降低重复上下文输入成本。具体单价可对照本页实时模型价格表。",
      },
      {
        question: "SkillNav 上的 Claude 专题数据多久更新一次？",
        answer:
          "模型价格每日自动同步 OpenRouter 公开接口，资讯与精选 Skills/MCP 随仓库流水线持续更新。",
      },
    ],
  },
  {
    slug: "openai",
    name: "OpenAI / Codex",
    group: "provider",
    seoTitle: "OpenAI / Codex 专题：GPT 模型 API 价格、工具生态与实战资讯",
    seoDescription:
      "追踪 OpenAI GPT 系列与 Codex 最新动态、实时 API 输入输出单价、上下文窗口及开发者实战案例。",
    geoDefinition:
      "OpenAI 提供 GPT 旗舰与推理系列模型以及 Codex 编程智能体，其 Chat Completions 与 Responses API 也是行业最通用的大模型接口标准。",
    keywords: ["openai", "codex", "gpt-", "chatgpt"],
    modelProviders: ["OpenAI"],
    freeTokenIds: ["openrouter", "groq"],
    faqs: [
      {
        question: "OpenAI 兼容接口是什么意思？",
        answer:
          "指第三方模型厂商或中转平台采用与 OpenAI `/v1/chat/completions` 相同的请求与返回格式，开发者只需替换 `baseURL` 和 `apiKey` 即可无缝切换模型。",
      },
      {
        question: "Codex 和 Claude Code 可以共用 Skills 吗？",
        answer:
          "可以。两者均支持基于 Markdown 的 `SKILL.md` 规范，SkillNav 收录的大部分跨平台 Skills 都附带了对应安装路径说明。",
      },
      {
        question: "如何对比 OpenAI 与其他厂商的 API 单价？",
        answer:
          "可在本页模型价格表查看输入/输出每百万 Token 单价，或前往 `/models` 页面一键切换人民币估算并按单价排序。",
      },
    ],
  },
  {
    slug: "gemini",
    name: "Google / Gemini",
    group: "provider",
    seoTitle: "Google / Gemini 专题：API 价格、AI Studio 免费额度与开发工具",
    seoDescription:
      "汇集 Google Gemini 系列模型实时单价、百万级上下文规格、Google AI Studio 免绑卡免费 API 额度与实战资讯。",
    geoDefinition:
      "Google Gemini 系列以超长上下文窗口（1M+ Token）、原生多模态能力与高性价比 Flash 版本著称，Google AI Studio 提供免绑卡开发者免费 API 层。",
    keywords: ["gemini", "google", "deepmind"],
    modelProviders: ["Google"],
    freeTokenIds: ["google-gemini", "openrouter"],
    faqs: [
      {
        question: "Google AI Studio 的免费 API 额度需要绑信用卡吗？",
        answer:
          "不需要。使用 Google 账号登录 AI Studio 即可直接生成免费 API Key，按每分钟与每日请求次数限流；需注意免费层的请求数据可能被 Google 用于改进产品。",
      },
      {
        question: "Gemini API 支持 OpenAI SDK 直接调用吗？",
        answer:
          "支持。Google 官方提供了 OpenAI 兼容端点，现有使用 OpenAI SDK 的项目只需修改 `baseURL` 与模型名即可接入。",
      },
      {
        question: "长文档或视频理解为什么常用 Gemini？",
        answer:
          "Gemini 主力型号原生支持百万级 Token 上下文及音频/视频/图片多模态输入，适合直接喂入整仓代码或长视频做分析。",
      },
    ],
  },
  {
    slug: "deepseek",
    name: "DeepSeek",
    group: "provider",
    seoTitle: "DeepSeek 专题：API 价格对比、免费/低价渠道与实战资讯",
    seoDescription:
      "汇总 DeepSeek 各版本模型实时 API 单价、硅基流动/阿里云百炼等免费与低价调用渠道及中文实战资讯。",
    geoDefinition:
      "DeepSeek 是主打高性价比推理与开源权重的国产大模型厂商，其 Chat 与 Reasoner 系列 API 单价远低于海外旗舰，被广泛用于中文编译、编程与自动化流水线。",
    keywords: ["deepseek"],
    modelProviders: ["DeepSeek"],
    freeTokenIds: ["siliconflow", "aliyun-bailian", "volcengine-ark", "deepseek-official"],
    faqs: [
      {
        question: "DeepSeek 官方没有免费层，新手怎么低成本体验 API？",
        answer:
          "可通过阿里云百炼、火山方舟的新用户免费百万级 Token 试用额度，或硅基流动等托管平台的邀请/体验额度低成本调用 DeepSeek 托管模型，本页下方已汇总直达入口。",
      },
      {
        question: "DeepSeek API 的上下文缓存怎么省钱？",
        answer:
          "官方接口自动对重复前缀（如长 System Prompt）命中缓存计费，命中缓存的输入单价大幅低于常规输入，特别适合批量翻译与结构化抽取任务。",
      },
      {
        question: "DeepSeek 不同后缀版本（如 Flash / Pro）怎么选？",
        answer:
          "高并发抽取、翻译、分类等任务优先选 Flash 轻量高速版以压低延迟和成本；复杂代码重构与多步数学/逻辑推理再切到 Pro 或 Reasoner 版本。",
      },
    ],
  },
  {
    slug: "qwen",
    name: "Qwen / 阿里云",
    group: "provider",
    seoTitle: "Qwen / 阿里云百炼专题：通义千问模型价格、免费额度与实战资讯",
    seoDescription:
      "汇总阿里云通义千问 Qwen 系列模型 API 单价、阿里云百炼与魔搭社区免费额度及最新开源动态。",
    geoDefinition:
      "通义千问（Qwen）是阿里云推出的开源与商用大模型家族，覆盖端侧小模型、代码专精模型与超大规模 MoE 旗舰，可通过阿里云百炼与魔搭社区低成本接入。",
    keywords: ["qwen", "千问", "通义", "阿里云"],
    modelProviders: ["Qwen"],
    freeTokenIds: ["aliyun-bailian", "modelscope", "siliconflow", "groq"],
    faqs: [
      {
        question: "阿里云百炼和魔搭社区的免费额度有什么区别？",
        answer:
          "阿里云百炼面向新开通用户提供多款主力模型百万级免费 Token 试用额度，稳定适合正式 API 接入；魔搭社区（ModelScope）侧重开源模型推理体验，每日提供免费 API-Inference 额度。",
      },
      {
        question: "Qwen 开源模型支持本地部署吗？",
        answer:
          "支持。Qwen 系列提供从 0.5B 到数百 B 的多种尺寸，绝大多数采用 Apache 2.0 许可，可用 Ollama、vLLM 或 SGLang 在本地 GPU 直接部署。",
      },
      {
        question: "如何在代码中快速切换 Qwen API？",
        answer:
          "阿里云百炼、魔搭与硅基流动均提供 OpenAI 兼容端点，沿用现有 OpenAI SDK 替换 `baseURL`、`apiKey` 和模型 ID 即可调用。",
      },
    ],
  },
  {
    slug: "glm",
    name: "智谱 GLM",
    group: "provider",
    seoTitle: "智谱 GLM 专题：GLM Coding Plan 价格、API 单价与免费额度",
    seoDescription:
      "智谱 GLM Coding Plan 各档月价和积分、GLM 系列模型 API 单价、BigModel 免费模型的使用条件，以及最新中文资讯。",
    geoDefinition:
      "智谱 AI（Zhipu / Z AI）研发的 GLM 系列大模型兼顾中文理解、工具调用与编程能力，既能按量调用 API，也能订阅 GLM Coding Plan，官方开放平台 BigModel 还有指定 Flash 型号可以免费调用。",
    keywords: ["glm", "zhipu", "智谱"],
    modelProviders: ["Zhipu"],
    freeTokenIds: ["z-ai-zhipu-ai", "siliconflow"],
    faqs: [
      {
        question: "智谱 BigModel 有免费的模型吗？",
        answer:
          "有，但只限官方列为免费版的指定 Flash 型号，不是全部 Flash 型号都免费。调用前先在官方价格页确认型号和计费。",
      },
      {
        question: "GLM 免费 Flash 模型适合什么场景？",
        answer:
          "适合个人脚本、信息摘要、意图分类、多模态识图（GLM-V-Flash）以及低成本的自动化工作流验证。",
      },
      {
        question: "GLM Coding Plan 和按量付费的 API 有什么区别？",
        answer:
          "GLM Coding Plan 按月付固定费用，换每 5 小时和每周的积分，官方写明只能在支持的编码工具里用；自建应用、网站和机器人要用按量付费的 API，两边额度互不相通。",
      },
    ],
  },
  {
    slug: "mcp",
    name: "MCP 与工具调用",
    group: "tech",
    seoTitle: "MCP（Model Context Protocol）专题：精选 MCP Server 目录、安装与实战",
    seoDescription:
      "汇总 SkillNav 精选 80+ MCP Server 目录、配置与排查指南、相关 Skills 与最新生态动态。",
    geoDefinition:
      "MCP（Model Context Protocol）是用于连接大模型与外部数据源、浏览器、数据库及本地工具的开放协议，让 Claude Code、Cursor 等客户端以统一标准安全调用外部能力。",
    keywords: ["mcp", "model context protocol"],
    modelProviders: [],
    freeTokenIds: [],
    faqs: [
      {
        question: "MCP 和 Agent Skill 有什么区别？",
        answer:
          "MCP 负责给模型提供“手和眼”（标准化工具与数据连接协议）；Skill（SKILL.md）负责教模型“怎么干活”（工作流规范、领域知识和触发条件）。两者常配合使用。",
      },
      {
        question: "如何安全地挑选和安装 MCP Server？",
        answer:
          "优先选择官方维护或高 Star 开源仓库，关注其文件读写、网络访问和环境变量权限边界。SkillNav 的 MCP 详情页提供权限边界说明与标准配置片段。",
      },
      {
        question: "SkillNav 本身支持被外部 Agent 调用吗？",
        answer:
          "支持。前往 `/agent` 页面可一键复制安装 SkillNav Agent Skill，或直接免 Key 调用 `/api/skill/query` 与 `/api/models` 公开 JSON 接口。",
      },
    ],
  },
  {
    slug: "agent",
    name: "Agent 智能体",
    group: "tech",
    seoTitle: "AI Agent 智能体专题：精选 Skills、MCP 工具与工程实战资讯",
    seoDescription:
      "中文开发者的 AI Agent 工程中枢：精选 Skills、MCP Server、免费模型 API 入口与 400+ 篇实战资讯。",
    geoDefinition:
      "AI Agent（智能体）指具备规划、工具调用、上下文记忆与自我验证闭环的自主执行系统，核心工程瓶颈正从“生成能力”转向“验证、决策与护栏设计”。",
    keywords: ["agent", "智能体", "subagent", "workflow"],
    modelProviders: [],
    freeTokenIds: ["google-gemini", "openrouter", "groq", "aliyun-bailian", "siliconflow"],
    faqs: [
      {
        question: "搭建个人 AI Agent 最低成本的起步组合是什么？",
        answer:
          "一个支持 Skills/MCP 的客户端（如 Claude Code、Cursor 或开源 Agent 框架）+ 1–2 个免费/低价模型 API（如 Google AI Studio、硅基流动或阿里云百炼试用）+ 精选核心 MCP 工具即可跑通闭环。",
      },
      {
        question: "多 Agent 协作最容易踩什么坑？",
        answer:
          "最常见的是缺少自动化验收（Verify）导致垃圾产出规模化，以及过早设计复杂编排带来高昂协调成本。建议先跑通单 Agent 的验证闭环，再按瓶颈拆分角色。",
      },
      {
        question: "如何让自己的 Agent 实时查 SkillNav 数据？",
        answer:
          "直接把 `https://skillnav.dev/agent/skill.md` 发给你的 Agent 即可自动安装，无需注册或申请 API Key。",
      },
    ],
  },
  {
    slug: "ai-coding",
    name: "AI 编码",
    group: "tech",
    seoTitle: "AI 编码专题：Claude Code / Cursor / Codex 精选 Skills、MCP 与实战",
    seoDescription:
      "面向开发者的 AI 编程实战专题：汇总编程类 Skills、MCP 工具、高性价比编码模型与工程实践文章。",
    geoDefinition:
      "AI 编码（Agentic Coding）已从行级代码补全演进为仓库级自主开发与测试闭环，代表工具包括 Claude Code、Codex 与 Cursor，配合 Skills 与自动化测试可显著提升交付速度。",
    keywords: ["cursor", "claude code", "codex", "coding", "编程", "vibe coding"],
    modelProviders: [],
    freeTokenIds: ["openrouter", "groq", "cerebras", "siliconflow", "z-ai-zhipu-ai"],
    faqs: [
      {
        question: "如何避免 AI 编程产出大量难以维护的“垃圾代码（Slop）”？",
        answer:
          "在派发任务时同时给出明确护栏（不做清单）和自动化验证门禁（类型检查、Lint、单测与真实接口探针），把返工/回滚率当作核心质量信号。",
      },
      {
        question: "AI 编程项目里 `CLAUDE.md` 或 `AGENTS.md` 该写什么？",
        answer:
          "只写项目真实约束：目录结构、常用构建/校验命令、代码风格禁区与高风险操作边界，保持极简、避免堆砌泛泛而谈的口号。",
      },
      {
        question: "哪里可以找现成的独立开发复刻练手 Prompt？",
        answer:
          "可以访问 SkillNav 的 `/hackeragain` 页面，34 个经典 HN 极客小站均已配齐一键可复制的架构级复刻 Prompt。",
      },
    ],
  },
];

export function getTopicConfig(slug: string): TopicConfig | undefined {
  return TOPICS.find((t) => t.slug === slug);
}

/** Technical topics that suit any model or provider page. */
export const TOPICS_FOR_MODELS = ["ai-coding", "agent"];

/** Topic about a model maker, or "" when it has none. */
export function getTopicSlugForProvider(providerSlug = ""): string {
  const name = PROVIDER_NAMES[providerSlug];
  return TOPICS.find((t) => t.modelProviders.includes(name))?.slug ?? "";
}
