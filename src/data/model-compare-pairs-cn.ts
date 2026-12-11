// Chinese flagship pairs and Chinese-vs-overseas pairs. See model-compare-pairs.ts.
import type { ModelComparePairConfig } from "./model-compare-pairs";

const REVIEWED = "2026-12-11";

export const CN_PAIRS: ModelComparePairConfig[] = [
  // --- Chinese flagships ---
  {
    a: "deepseek-v4-1-flash-1017",
    b: "kimi-k3-1-pro",
    verdict:
      "Kimi K3.1 Pro 综合分更高，编程和知识问答领先；DeepSeek V4.1 Flash 1017 便宜得多，输出价不到 Kimi 的二十分之一，性价比是全榜最高之一。",
    pickA: "调用量大、按 token 算钱的业务，以及想要开源权重自己部署。",
    pickB: "更看重编程和知识类能力，能接受较高的输出价。",
    reviewedAt: REVIEWED,
  },
  {
    a: "deepseek-v4-1-flash-1017",
    b: "qwen4-max",
    verdict:
      "Qwen4-Max 综合略高，编程、知识问答和人类盲评更好；DeepSeek V4.1 Flash 1017 价格只有它的几十分之一，还是开源权重。",
    pickA: "成本敏感的大批量调用、私有化部署。",
    pickB: "阿里云上的企业用户，看重综合能力和百炼平台配套。",
    reviewedAt: REVIEWED,
  },
  {
    a: "kimi-k3-1-pro",
    b: "qwen4-max",
    verdict:
      "国产第一梯队的两款，综合分接近：Kimi K3.1 Pro 编程、科研推理和知识问答略好，Qwen4-Max 人类盲评更高，输出价也更低。",
    pickA: "编程和长上下文任务，输入多、输出少的场景（输入价很低）。",
    pickB: "输出量大的生成任务，或已经在用阿里云百炼。",
    reviewedAt: REVIEWED,
  },
  {
    a: "glm-5-3",
    b: "kimi-k3-1-pro",
    verdict:
      "Kimi K3.1 Pro 综合高出约 7 分，各领域都领先；GLM-5.3 输入价极低、输出价也只有 Kimi 的六分之一，智谱平台还有免费 Flash 模型可先试。",
    pickA: "预算有限、想用开源国产模型，或先用智谱免费额度起步。",
    pickB: "更看重编程和综合能力。",
    reviewedAt: REVIEWED,
  },
  {
    a: "deepseek-v4-1-flash-1017",
    b: "glm-5-3",
    verdict:
      "DeepSeek V4.1 Flash 1017 综合分更高、价格还更低，几乎全面占优；GLM-5.3 在人类盲评上接近。",
    pickA: "大多数国产低价调用场景的首选。",
    pickB: "已经在智谱平台上开发，或需要智谱的配套工具和免费额度。",
    reviewedAt: REVIEWED,
  },
  {
    a: "glm-5-3",
    b: "qwen4-max",
    verdict:
      "Qwen4-Max 综合高出约 6 分，各领域都更强；GLM-5.3 便宜很多，输入价不到 Qwen4-Max 的二十分之一。",
    pickA: "成本优先、需要开源权重的国产方案。",
    pickB: "能力优先的企业应用。",
    reviewedAt: REVIEWED,
  },
  {
    a: "deepseek-v4-1-flash-1017",
    b: "minimax-m3",
    verdict:
      "DeepSeek V4.1 Flash 1017 综合分高出 20 分，价格还更低，几乎没有短板；MiniMax-M3 在专业办公上相对好些。",
    pickA: "绝大多数场景直接选它。",
    pickB: "已经在用 MiniMax 平台的语音、视频等配套能力。",
    reviewedAt: REVIEWED,
  },
  {
    a: "kimi-k3-1-pro",
    b: "minimax-m3",
    verdict:
      "Kimi K3.1 Pro 综合分高出 20 多分，编程差距最大；MiniMax-M3 输出价更低，两者都是开源权重、上下文都到 1M。",
    pickA: "编程、Agent 和对能力有要求的任务。",
    pickB: "长输出、低成本的简单生成任务。",
    reviewedAt: REVIEWED,
  },
  {
    a: "deepseek-v4-1-flash-1017",
    b: "deepseek-v4-pro-0813",
    verdict:
      "新版 V4.1 Flash 1017 综合分反而比 V4 Pro 0813 高约 7 分，各领域都更好，价格只有它的十分之一左右。",
    pickA: "现在用 DeepSeek 的默认选择。",
    pickB: "已经针对 V4 Pro 调好提示词、暂时不想迁移的存量项目。",
    reviewedAt: REVIEWED,
  },
  {
    a: "kimi-k3",
    b: "kimi-k3-1-pro",
    verdict:
      "Kimi K3.1 Pro 比 K3 综合高约 5 分，科研推理和办公提升明显，输出价也只有 K3 的一半左右。",
    pickA: "已经接好 K3、暂时不想迁移的存量项目。",
    pickB: "新项目直接用 K3.1 Pro。",
    reviewedAt: REVIEWED,
  },

  // --- Chinese vs overseas ---
  {
    a: "claude-sonnet-5-5",
    b: "deepseek-v4-1-flash-1017",
    verdict:
      "Claude Sonnet 5.5 综合高出约 10 分，编程领先最多；DeepSeek V4.1 Flash 1017 价格只有它的几十分之一，国内能直接开通。",
    pickA: "编程和 Agent 为主、追求结果质量，能解决海外账号和支付。",
    pickB: "国内团队、预算敏感、调用量大，或需要私有化部署。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-sonnet-5-5",
    b: "kimi-k3-1-pro",
    verdict:
      "Claude Sonnet 5.5 综合高约 8 分，编程和科研推理领先；Kimi K3.1 Pro 输入价低得多，国内可直接用，是国产里编程较强的选择。",
    pickA: "重度编程和 Agent，看重 Claude Code 生态。",
    pickB: "国内开发者想要接近海外旗舰的编程能力，又要合规、好付费。",
    reviewedAt: REVIEWED,
  },
  {
    a: "gpt-6-2-sol",
    b: "kimi-k3-1-pro",
    verdict:
      "GPT-6.2 Sol 综合高出约 13 分，编程和科研推理差距明显；Kimi K3.1 Pro 输入便宜很多，国内可直接开通。",
    pickA: "能力优先、可以使用海外服务的团队。",
    pickB: "国内业务，看重合规、人民币付费和中文场景。",
    reviewedAt: REVIEWED,
  },
  {
    a: "deepseek-v4-1-flash-1017",
    b: "gpt-6-2-sol",
    verdict:
      "GPT-6.2 Sol 综合高出约 15 分，编程和科研推理领先最多；DeepSeek V4.1 Flash 1017 价格只有它的几十分之一，还能自己部署。",
    pickA: "国内大批量调用、成本敏感或需要私有化部署。",
    pickB: "难度高的编程和推理任务，能使用海外服务。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-opus-5-5",
    b: "kimi-k3-1-pro",
    verdict:
      "Claude Opus 5.5 综合高出约 11 分，人类盲评和编程差距最大；Kimi K3.1 Pro 输入价不到 Opus 的十分之一，国内能直接用。",
    pickA: "要最好的写作和编程质量，预算充足。",
    pickB: "国内团队的主力模型，用较低成本拿到国产第一梯队能力。",
    reviewedAt: REVIEWED,
  },
  {
    a: "gemini-4-hydrogen",
    b: "qwen4-max",
    verdict:
      "Gemini 4 Hydrogen 综合高约 9 分，科研推理和知识问答更强；两者价格接近，Qwen4-Max 输出价低不少，国内可直接开通。",
    pickA: "能用海外服务、看重知识问答和多模态。",
    pickB: "国内企业应用，需要合规和阿里云配套。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-sonnet-5-5",
    b: "glm-5-3",
    verdict:
      "Claude Sonnet 5.5 综合高出约 15 分，各领域都领先；GLM-5.3 价格低得多，开源权重，智谱平台国内可直接开通。",
    pickA: "能力优先的编程和 Agent 任务。",
    pickB: "预算有限的国内项目，或想先用智谱免费额度试水。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-haiku-5-5",
    b: "deepseek-v4-1-flash-1017",
    verdict:
      "两款低价模型综合分接近，DeepSeek V4.1 Flash 1017 略高，专业办公和人类盲评更好，价格还要再便宜一半；Claude Haiku 5.5 编程略强。",
    pickA: "Claude 生态里的低成本子任务和编程辅助。",
    pickB: "国内低成本主力模型，或需要开源权重自己部署。",
    reviewedAt: REVIEWED,
  },
  {
    a: "deepseek-v4-1-flash-1017",
    b: "gemini-3-8-flash",
    verdict:
      "两款综合分几乎一样：Gemini 3.8 Flash 知识问答更好，DeepSeek V4.1 Flash 1017 编程和办公略好，价格便宜一个数量级。",
    pickA: "国内业务、大批量调用和私有化部署。",
    pickB: "海外业务、多模态任务，或想用 Google AI Studio 的免费层。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-fable-5-2",
    b: "kimi-k3-1-pro",
    verdict:
      "Claude Fable 5.2 是综合榜第一，比 Kimi K3.1 Pro 高出约 20 分，编程差距最大；Kimi 输入价只有它的三十分之一左右，国内可直接用。",
    pickA: "最难的编程和研究任务，不计成本要最好的结果。",
    pickB: "国内团队的日常主力，性价比和可用性优先。",
    reviewedAt: REVIEWED,
  },
  {
    a: "gpt-6-2-sol",
    b: "qwen4-max",
    verdict:
      "GPT-6.2 Sol 综合高出约 13 分，编程和科研推理领先明显；Qwen4-Max 输出价更低，国内可直接开通。",
    pickA: "能力优先、可使用海外服务。",
    pickB: "国内企业应用，看重合规和阿里云生态。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-sonnet-5-5",
    b: "qwen4-max",
    verdict:
      "Claude Sonnet 5.5 综合高约 8 分，编程和科研推理更强；Qwen4-Max 价格更低，专业办公差距最小，国内可直接开通。",
    pickA: "编程和 Agent 为主，看重 Claude 生态。",
    pickB: "国内企业的通用助手和办公场景。",
    reviewedAt: REVIEWED,
  },
  {
    a: "claude-opus-5-5",
    b: "deepseek-v4-1-flash-1017",
    verdict:
      "Claude Opus 5.5 综合高出约 13 分，编程和人类盲评领先最多；DeepSeek V4.1 Flash 1017 价格只有它的百分之一左右。",
    pickA: "质量优先、预算充足的复杂任务。",
    pickB: "量大价低的日常任务，或把 Opus 留给难题、其余交给 DeepSeek 的分层方案。",
    reviewedAt: REVIEWED,
  },
];
