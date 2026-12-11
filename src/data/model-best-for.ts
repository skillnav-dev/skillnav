import type { LeaderboardDomainId } from "@/components/models/leaderboard-types";

/**
 * "Best model for X" pages (/models/best/[job]).
 * Each job says how to rank leaderboard models; the ranking itself is
 * computed from models-leaderboard.json at build time (model-best-ranking.ts),
 * so the copy here must not name specific models — the daily sync reorders them.
 */

export type BestMetric =
  | { kind: "overall" }
  | { kind: "domain"; domain: LeaderboardDomainId }
  /** Weighted average of several domain scores */
  | { kind: "mix"; weights: Partial<Record<LeaderboardDomainId, number>> }
  /** Raw result of a single benchmark (higher is better) */
  | { kind: "benchmark"; id: string }
  /** Score per blended USD (3:1 input:output) of the given base metric */
  | { kind: "value"; base: "overall" | LeaderboardDomainId }
  /** Cheapest blended price first */
  | { kind: "price" };

export interface BestJobFilter {
  chinese?: boolean;
  open?: boolean;
  /** Minimum context window in tokens */
  minContext?: number;
  /** Maker offers a free API quota (free-tokens.ts) */
  freeTier?: boolean;
  /** Minimum overall score, to keep weak models off price/value lists */
  minScore?: number;
}

export interface BestJob {
  slug: string;
  /** Short name for cards and links, e.g. "编程" */
  name: string;
  /** Search-style question used as H1 and title */
  question: string;
  metric: BestMetric;
  filter?: BestJobFilter;
  /** Plain-language ranking rule shown on the page */
  rule: string;
  /** Editorial take: what actually matters for this job */
  take: string;
  fitFor: string[];
  notFor: string[];
  /** Force the "数据不足" notice even when several benchmarks feed the metric */
  thinEvidence?: string;
}

export const BEST_JOBS: BestJob[] = [
  {
    slug: "coding",
    name: "编程",
    question: "编程用哪个大模型最好",
    metric: { kind: "domain", domain: "coding" },
    rule: "按综合榜「编程」分项排序，分项来自 SciCode、FrontierCode、FrontierSWE 等第三方编程评测，模型至少要有 2 项编程成绩。",
    take: "编程分项衡量的是独立完成工程题和科研代码的能力，差距在 3 分以内的模型日常写代码很难感觉出来，这时该看价格和你用的工具能不能接。让 Agent 长时间改大仓库时，榜首和第五名的差距才会被放大。",
    fitFor: ["要让 Agent 独立改代码、跑测试的人", "在 Claude Code、Codex、Cursor 里挑默认模型的人"],
    notFor: ["只用代码补全的人：补全用便宜的小模型就够", "按月付套餐的人：先看套餐里给哪些模型，见编程套餐对比"],
  },
  {
    slug: "coding-value",
    name: "编程性价比",
    question: "性价比最高的编程大模型",
    metric: { kind: "value", base: "coding" },
    filter: { minScore: 50 },
    rule: "编程分除以混合单价（输入:输出按 3:1 估算的每百万 token 美元价），只看综合分 50 以上、有公开 API 价格的模型。",
    take: "Agent 写代码一次任务就要几十万 token，单价差 10 倍，月账单也差 10 倍。性价比靠前的模型适合当 subagent 或批量改代码，关键改动再交给编程分最高的模型。",
    fitFor: ["按量付费、token 用量大的团队", "给 Agent 配便宜 subagent 的人"],
    notFor: ["一次就要做对的复杂重构", "已经买了包月套餐的人"],
  },
  {
    slug: "chinese-coding",
    name: "国产编程",
    question: "国产大模型哪个编程最强",
    metric: { kind: "domain", domain: "coding" },
    filter: { chinese: true },
    rule: "只看国产模型，按综合榜「编程」分项排序，至少 2 项编程成绩。",
    take: "国产模型编程分整体落后海外第一梯队，但价格常常低一个数量级，国内直连、可开发票，阿里云百炼、智谱、Kimi 都有能接 Claude Code 的编程套餐。",
    fitFor: ["需要国内直连、合规开票的团队", "想用 Claude Code 但接国产模型省钱的人"],
    notFor: ["只追求最高编程分的人：看编程总榜"],
  },
  {
    slug: "writing",
    name: "写作",
    question: "写作用哪个 AI 大模型最好",
    metric: { kind: "benchmark", id: "arena-text" },
    rule: "按 LMArena 文本对战的人类盲评分（Elo）排序：用户同时看两个匿名模型的回答，投票选更好的。",
    take: "写作没有标准答案，目前能用的公开证据只有人类盲评，它反映的是大众偏好的回答风格，不等于文学质量或中文文风。写公文、营销文案时，挑前几名各试一段，比看名次可靠。",
    fitFor: ["写文章、文案、邮件的人", "要回答读起来顺、格式清楚的人"],
    notFor: ["写论文、查事实：看科研推理或知识问答页", "只看中文文风的人：盲评以英文对话为主"],
  },
  {
    slug: "webdev",
    name: "网页开发",
    question: "做网页、前端开发用哪个 AI 模型最好",
    metric: { kind: "benchmark", id: "arena-webdev" },
    rule: "按 LMArena WebDev 对战的人类盲评分（Elo）排序：同一个需求让两个匿名模型各做一个网页，用户投票选更好的。",
    take: "WebDev 盲评看的是一次生成的页面好不好看、能不能用，正好对应用 AI 搭落地页、原型的场景。维护已有的前端项目更像普通编程，应该看编程总榜。",
    fitFor: ["用 AI 一句话生成网页、原型的人", "做落地页、小工具的独立开发者"],
    notFor: ["维护大型前端工程的人：看编程页"],
  },
  {
    slug: "reasoning",
    name: "科研推理",
    question: "科研、数学推理用哪个大模型最好",
    metric: { kind: "domain", domain: "science" },
    rule: "按综合榜「科研推理」分项排序，分项来自 FrontierMath、CritPt、ARC-AGI-2、ProofBench 等评测，至少 2 项成绩。",
    take: "这一项拉开差距最大，难题上第一梯队和第二梯队常差十几分。做数学证明、物理推导、读论文时多花钱用榜首模型是值得的；写论文的文字部分则不需要最强推理。",
    fitFor: ["做数学、物理、算法研究的人", "要模型帮忙推导、检查证明的研究生"],
    notFor: ["写论文正文和润色：看写作页", "要查文献事实：看知识问答页"],
  },
  {
    slug: "office",
    name: "办公",
    question: "办公用哪个 AI 大模型最好",
    metric: { kind: "domain", domain: "office" },
    rule: "按综合榜「专业办公」分项排序，分项来自 APEX-Agents、GDP.pdf、Remote Labor Index、Vending-Bench 2 等真实工作任务评测，至少 2 项成绩。",
    take: "办公分项测的是能不能把一份真实工作交付出来：读 PDF、做表、按要求产出文件。这类任务对稳定性要求高，排名靠前的模型返工更少；只是改改邮件措辞，用便宜模型就行。",
    fitFor: ["用 AI 处理文档、表格、报告的人", "评估 AI 能否接手一部分岗位工作的团队"],
    notFor: ["只聊天、改措辞的人", "要接内部系统的场景：还要看 Agent 页"],
  },
  {
    slug: "agent",
    name: "Agent / 工具调用",
    question: "做 AI Agent 用哪个大模型最好",
    metric: { kind: "mix", weights: { coding: 0.5, office: 0.5 } },
    rule: "编程分和专业办公分各占一半。两个分项里都有多步 Agent 评测（FrontierSWE、APEX-Agents、Vending-Bench 2 等），模型每个分项至少要有 1 项成绩。",
    take: "Agent 要连续几十步调工具不出错，所以长任务成功率比单题分数更重要。目前没有专门的中文工具调用公开评测，接入前用自己的工具链跑一遍最稳。",
    fitFor: ["搭 Agent、工作流自动化的开发者", "给 MCP 工具挑主模型的人"],
    notFor: ["只做单轮问答的应用", "对时延极敏感的实时场景：前排模型普遍慢且贵"],
  },
  {
    slug: "knowledge",
    name: "知识问答",
    question: "哪个大模型知识最准、幻觉最少",
    metric: { kind: "domain", domain: "knowledge" },
    rule: "按综合榜「知识问答」分项排序，分项来自 SimpleQA Verified（事实问答准确率）和 GPQA Diamond（研究生级科学题），至少 1 项成绩。",
    take: "SimpleQA 只测不联网时记得准不准。实际查资料时，打开联网搜索比换模型更能减少幻觉；这一项更适合挑离线知识库问答、客服兜底用的模型。",
    fitFor: ["做知识库问答、客服的团队", "不联网也要答得准的场景"],
    notFor: ["需要最新信息的人：任何模型都要配搜索"],
    thinEvidence: "这一分项只有 2 项评测，单个模型的成绩常常只有 1 项。",
  },
  {
    slug: "long-context",
    name: "长文本",
    question: "长文本用哪个大模型最好（百万 token 上下文）",
    metric: { kind: "overall" },
    filter: { minContext: 1_000_000 },
    rule: "只看 OpenRouter 标明上下文窗口在 100 万 token 以上的模型，再按综合分排序。",
    take: "窗口大不代表读得准，很多模型在几十万 token 之后就开始漏信息。一次塞整本书或整个代码仓库之前，先用一段已知答案的内容测一下；能切块检索的场景，用短上下文的便宜模型更省。",
    fitFor: ["一次读整本合同、整套文档的人", "要把整个代码仓库塞进上下文的人"],
    notFor: ["能用检索（RAG）切块的场景"],
    thinEvidence: "目前收录的评测里没有长文本专项，排序用的是综合分，窗口大小来自厂商公开参数。",
  },
  {
    slug: "cheapest",
    name: "最便宜",
    question: "最便宜的大模型 API",
    metric: { kind: "price" },
    filter: { minScore: 45 },
    rule: "按混合单价（输入:输出 3:1 的每百万 token 美元价）从低到高排，只看综合分 45 以上的模型，太弱的不列。",
    take: "最便宜的模型适合分类、抽取、翻译这类简单批量任务，便宜几倍的同时综合分也低不少。先用最便宜的跑一遍，看错误率再决定要不要升级。",
    fitFor: ["跑批量分类、抽取、翻译的人", "预算很紧的个人项目"],
    notFor: ["复杂推理和写代码：看性价比或编程页"],
  },
  {
    slug: "best-value",
    name: "性价比",
    question: "性价比最高的大模型 API",
    metric: { kind: "value", base: "overall" },
    filter: { minScore: 55 },
    rule: "综合分除以混合单价，表示每花 1 美元（百万 token）能买到多少分，只看综合分 55 以上的模型。",
    take: "性价比榜前列通常是国产开源模型和各家的 Flash、Mini 版本，能力够用、价格低一到两个数量级，适合大多数线上应用当默认模型。",
    fitFor: ["上线应用、按量付费的团队", "想把成本降一个数量级的人"],
    notFor: ["只做少量高难任务的人：直接用最强的更省事"],
  },
  {
    slug: "free",
    name: "免费可用",
    question: "免费可用的大模型 API 哪个最强",
    metric: { kind: "overall" },
    filter: { freeTier: true },
    rule: "只看厂商官方提供免费 API 额度的模型，按综合分排序。免费额度不一定覆盖榜上每个型号，以厂商页面为准。",
    take: "免费额度够个人学习和做原型，正式上线要按量付费。不同平台限速差别很大，额度细则看免费 API 额度汇总。",
    fitFor: ["学生、个人开发者做原型", "想先试再付费的人"],
    notFor: ["要稳定吞吐的线上服务"],
  },
  {
    slug: "chinese",
    name: "国产",
    question: "国产大模型哪个最强",
    metric: { kind: "overall" },
    filter: { chinese: true },
    rule: "只看国产模型，按综合榜综合分排序（编程、科研推理、专业办公、知识问答、人类盲评加权）。",
    take: "国产模型强在价格、开放权重和国内直连；综合分和海外第一梯队还有距离。数据不能出境、要开发票、要私有化部署的场景，基本只能在这张表里选。",
    fitFor: ["要求数据境内处理的企业", "要国内直连和发票的团队"],
    notFor: ["只追求最强能力的人：看综合榜"],
  },
  {
    slug: "open-source",
    name: "开源",
    question: "最强的开源大模型",
    metric: { kind: "overall" },
    filter: { open: true },
    rule: "只看开放权重的模型，按综合分排序。",
    take: "开放权重意味着可以自己部署、微调、做私有化，但榜上前排开源模型多数是几千亿参数的 MoE，自己部署要多卡服务器。只想调 API 的话，开源与否不影响使用。",
    fitFor: ["要私有化部署、微调的团队", "不想被单一厂商锁定的人"],
    notFor: ["只有一张消费级显卡的人：前排模型跑不动"],
  },
];

export function getBestJob(slug: string): BestJob | null {
  return BEST_JOBS.find((j) => j.slug === slug) ?? null;
}
