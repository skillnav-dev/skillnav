// Overseas flagship pairs. See model-compare-pairs.ts for the rules.
import type { ModelComparePairConfig } from "./model-compare-pairs";

const REVIEWED = "2026-12-11";

export const GLOBAL_PAIRS: ModelComparePairConfig[] = [
  // --- Overseas flagships ---
  {
    a: "claude-fable-5-2",
    b: "gpt-6-2-astra",
    verdict:
      "同价位的两款旗舰：Claude Fable 5.2 编程、知识问答和人类盲评都更强，综合第一；GPT-6.2 Astra 只在科研推理上略占优。",
    pickA: "写代码、跑 Agent、做长文写作和对话体验要求高的场景。",
    pickB: "以数学、科学推理为主，或者已经在用 OpenAI 生态（Responses API、Codex）的团队。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-fable-5-2",
    b: "gemini-4-carbon",
    verdict:
      "Claude Fable 5.2 综合更强，编程领先明显；Gemini 4 Carbon 单价只有它一半，人类盲评还更高，性价比更好。",
    pickA: "编程和 Agent 任务，预算不是主要约束。",
    pickB: "量大、预算敏感，或者看重对话观感和多模态的场景。",
    reviewedAt: REVIEWED,
  },
  {
    a: "gemini-4-carbon",
    b: "gpt-6-2-astra",
    verdict:
      "两者综合分几乎打平：GPT-6.2 Astra 编程和科研推理更强，Gemini 4 Carbon 专业办公和人类盲评更好，而且价格便宜一半。",
    pickA: "办公文档、知识问答、多模态和对价格敏感的大批量调用。",
    pickB: "编程、数理推理这类“难题”，单次质量优先于成本。",
    reviewedAt: REVIEWED,
  },
  {
    a: "gemini-4-neon",
    b: "gpt-6-2-sol",
    verdict:
      "Gemini 4 Neon 综合略高，办公、知识和人类盲评更好；GPT-6.2 Sol 编程更强且更便宜，是 OpenAI 的高性价比主力。",
    pickA: "通用助手、办公写作和知识类问答。",
    pickB: "编程为主、调用量大、想要旗舰级能力又要控制成本。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-opus-5-5",
    b: "gpt-6-2-sol",
    verdict:
      "GPT-6.2 Sol 综合分更高、编程更强、单价只有 Claude Opus 5.5 的一半；Opus 5.5 的优势在人类盲评，写作和对话观感更好。",
    pickA: "重视文字质量、长对话和 Claude 生态（Claude Code、Skills）的用户。",
    pickB: "编程和推理任务多、对成本敏感的团队。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-sonnet-5-5",
    b: "gpt-6-2-sol",
    verdict:
      "同样每百万 token 2 / 10 美元，GPT-6.2 Sol 综合分更高，编程和科研推理都领先；Claude Sonnet 5.5 胜在人类盲评，对话更自然。",
    pickA: "已经在用 Claude Code 或 Claude 生态，看重写作和对话体验。",
    pickB: "同价位只看能力分，编程和推理为主。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-sonnet-5-5",
    b: "gemini-4-hydrogen",
    verdict:
      "综合分几乎持平：Claude Sonnet 5.5 编程更强，Gemini 4 Hydrogen 知识问答和办公更好，而且便宜约四分之一。",
    pickA: "编程和 Agent 工作流。",
    pickB: "知识问答、办公文档和需要省钱的大批量调用。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-sonnet-5-5",
    b: "grok-4-7",
    verdict:
      "Claude Sonnet 5.5 综合分高出一大截，编程、推理全面领先；Grok 4.7 输出价更低，专业办公是差距最小的一项。",
    pickA: "绝大多数编程和通用任务，优先选它。",
    pickB: "输出很长、想压低输出成本，或需要 xAI 生态（X 数据、实时信息）。",
    reviewedAt: REVIEWED,
  },
  {
    a: "gpt-6-2-sol",
    b: "grok-4-7",
    verdict:
      "GPT-6.2 Sol 在编程和科研推理上明显领先，综合分高出近 18 分；Grok 4.7 输出价更低，但能力差距不小。",
    pickA: "看重能力的编程、推理和通用任务。",
    pickB: "长输出、低成本的生成任务，或需要接入 xAI 生态。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-fable-5-2",
    b: "claude-opus-5-5",
    verdict:
      "Claude Fable 5.2 是 Anthropic 当前最强的模型，除人类盲评外各领域都高于 Opus 5.5，知识问答差距最大；代价是单价贵一倍。",
    pickA: "最难的编程、研究和 Agent 任务，要最好的结果。",
    pickB: "能力够用、想把 Claude 旗舰的成本降一半。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-opus-5-5",
    b: "claude-sonnet-5-5",
    verdict:
      "Opus 5.5 比 Sonnet 5.5 综合高约 3 分，编程、科研推理和人类盲评更好；Sonnet 价格只有一半，是日常主力。",
    pickA: "复杂重构、长链路 Agent 和对结果质量要求最高的任务。",
    pickB: "日常编程、批量处理和大多数通用场景。",
    reviewedAt: REVIEWED,
  },
  {
    a: "gpt-6-2-astra",
    b: "gpt-6-2-sol",
    verdict:
      "GPT-6.2 Astra 比 Sol 综合高约 2 分，科研推理和知识问答更好；编程分数相同，而 Sol 只要四分之一的价格。",
    pickA: "数理推理、研究类难题，愿意为最后几分付费。",
    pickB: "编程和日常任务，几乎所有人的默认选择。",
    reviewedAt: REVIEWED,
  },
  {
    a: "gemini-4-carbon",
    b: "gemini-4-neon",
    verdict:
      "两款 Gemini 4 综合分几乎一样：Neon 科研推理更好、还便宜四分之一，Carbon 在人类盲评上略高。",
    pickA: "看重对话观感和人类偏好的产品场景。",
    pickB: "大多数场景，尤其是推理类任务和需要控制成本时。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-haiku-5-5",
    b: "gpt-6-luna",
    verdict:
      "同样每百万 token 0.1 / 0.5 美元的小模型，Claude Haiku 5.5 综合分高出约 5 分，编程和推理更强。",
    pickA: "低价位里想要更强的编程和 Agent 能力。",
    pickB: "已经在 OpenAI 生态里，做分类、抽取这类轻任务。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-haiku-5-5",
    b: "gemini-3-8-flash",
    verdict:
      "Gemini 3.8 Flash 综合略高，知识问答和人类盲评明显更好；Claude Haiku 5.5 编程更强，单价只有它的八分之一左右。",
    pickA: "高频、低成本的编程辅助和 Agent 子任务。",
    pickB: "问答、客服和需要多模态的轻量场景，Google AI Studio 还有免费层。",
    reviewedAt: REVIEWED,
  },

];
