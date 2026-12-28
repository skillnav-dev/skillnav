import type { CatalogModel } from "@/data/model-catalog";
import { USD_TO_RMB } from "../leaderboard-format";

export function formatContext(tokens: number | null): string {
  if (!tokens) return "—";
  if (tokens >= 1_000_000) return `${+(tokens / 1_000_000).toFixed(1)}M`;
  return `${Math.round(tokens / 1000)}K`;
}

export function formatUsd(usd: number | null | undefined): string {
  if (usd === null || usd === undefined) return "—";
  if (usd === 0) return "免费";
  if (usd < 0.01) return `$${usd.toFixed(4)}`;
  if (usd < 1) return `$${usd.toFixed(3)}`;
  return `$${usd.toFixed(2)}`;
}

export function formatRmb(usd: number | null | undefined): string {
  if (usd === null || usd === undefined) return "—";
  if (usd === 0) return "免费";
  const val = usd * USD_TO_RMB;
  if (val < 0.01) return `¥${val.toFixed(4)}`;
  if (val < 1) return `¥${val.toFixed(3)}`;
  return `¥${val.toFixed(2)}`;
}

/** One-paragraph summary built only from the page's own data. */
export function describeModel(model: CatalogModel, rankedCount: number): string {
  const parts: string[] = [];
  const intro = model.releaseDate
    ? `${model.name} 是 ${model.organization} 的大模型，${model.releaseDate} 发布`
    : `${model.name} 是 ${model.organization} 的大模型`;
  parts.push(intro);

  const lb = model.leaderboard;
  if (lb?.rank) {
    parts.push(`在 SkillNav 综合榜 ${rankedCount} 个模型里排第 ${lb.rank}，综合分 ${lb.score.toFixed(1)}`);
  } else if (lb) {
    parts.push("已收录第三方评测成绩，暂未进入综合榜排名");
  }

  const p = model.pricing;
  if (model.requestUsd) {
    parts.push(`OpenRouter 按次计费，每次 $${model.requestUsd}，不适用纯 Token 估算`);
  } else if (p?.isFree) {
    parts.push("此 OpenRouter 版本的输入和输出标价为零，仍受限流及账户条件约束");
  } else if (p) {
    parts.push(
      `API 输入每百万 token ${formatUsd(p.prompt)}（约 ${formatRmb(p.prompt)}），输出 ${formatUsd(p.completion)}（约 ${formatRmb(p.completion)}）`,
    );
  }
  if (p?.contextLength) parts.push(`上下文窗口 ${formatContext(p.contextLength)}`);

  return `${parts.join("，")}。`;
}

export function modelFaq(model: CatalogModel): { question: string; answer: string }[] {
  const faq: { question: string; answer: string }[] = [];
  const p = model.pricing;
  if (p && !p.isFree) {
    faq.push({
      question: `${model.name} API 多少钱？`,
      answer: `按 OpenRouter 公开价格，输入每百万 token ${formatUsd(p.prompt)}，输出每百万 token ${formatUsd(p.completion)}，按 1 美元约 ${USD_TO_RMB} 元折算为输入 ${formatRmb(p.prompt)}、输出 ${formatRmb(p.completion)}。官方直连价格可能不同，以官方价格页为准。`,
    });
  }
  if (p?.contextLength) {
    faq.push({
      question: `${model.name} 上下文窗口多大？`,
      answer: `${model.name} 的上下文窗口是 ${p.contextLength.toLocaleString("en-US")} token（约 ${formatContext(p.contextLength)}）。`,
    });
  }
  const lb = model.leaderboard;
  if (lb?.rank) {
    faq.push({
      question: `${model.name} 能力排第几？`,
      answer: `在 SkillNav 综合榜排第 ${lb.rank}，综合分 ${lb.score.toFixed(1)}，基于 ${lb.coverage} 项第三方公开评测按编程、科研推理、专业办公、知识问答、人类盲评加权计算。`,
    });
  }
  return faq;
}
