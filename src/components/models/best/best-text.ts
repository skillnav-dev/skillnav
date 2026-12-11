import type { BestJob } from "@/data/model-best-for";
import { tieThreshold, type BestRow } from "@/data/model-best-ranking";
import { formatRmb, formatUsd } from "../model-detail/model-text";

export function metricLabel(job: BestJob): string {
  switch (job.metric.kind) {
    case "overall":
      return "综合分";
    case "domain":
    case "mix":
      return `${job.name}分`;
    case "benchmark":
      return "盲评 Elo";
    case "value":
      return "每美元得分";
    case "price":
      return "混合单价 / 1M";
  }
}

export function formatMetric(job: BestJob, value: number): string {
  switch (job.metric.kind) {
    case "benchmark":
      return Math.round(value).toLocaleString("en-US");
    case "value":
      return value >= 100 ? Math.round(value).toLocaleString("en-US") : value.toFixed(1);
    case "price":
      return formatUsd(value);
    default:
      return value.toFixed(1);
  }
}

/** Budget pick: best top-10 row (after the top two) with a blended price at or under $1 / 1M tokens. */
function budgetPick(rows: BestRow[]): BestRow | null {
  return rows.slice(2, 10).find((r) => r.blended !== null && r.blended <= 1) ?? null;
}

/** One-paragraph verdict built from the current ranking; reused as the FAQ answer. */
export function verdictText(job: BestJob, rows: BestRow[]): string {
  const [first, second] = rows;
  if (!first) return "当前数据里没有符合条件的模型。";
  const label = metricLabel(job);
  const parts: string[] = [];

  if (job.metric.kind === "price") {
    parts.push(
      `目前最便宜的是 ${first.model.name}，混合单价每百万 token ${formatUsd(first.value)}（约 ${formatRmb(first.value)}），综合分 ${first.lb.score.toFixed(1)}`,
    );
    const strongest = rows.slice(0, 5).reduce((a, b) => (b.lb.score > a.lb.score ? b : a));
    if (strongest !== first) {
      parts.push(`前五名里综合分最高的是 ${strongest.model.name}（${strongest.lb.score.toFixed(1)}），单价 ${formatUsd(strongest.value)}`);
    }
    return `${parts.join("；")}。`;
  }

  if (job.metric.kind === "value") {
    parts.push(
      `目前性价比最高的是 ${first.model.name}，每美元能买到 ${formatMetric(job, first.value)} 分，综合分 ${first.lb.score.toFixed(1)}`,
    );
    if (second) parts.push(`第二是 ${second.model.name}（${formatMetric(job, second.value)}）`);
    return `${parts.join("；")}。`;
  }

  const tie = tieThreshold(job.metric);
  if (second && tie !== null && first.value - second.value < tie) {
    parts.push(
      `${first.model.name}（${formatMetric(job, first.value)}）和 ${second.model.name}（${formatMetric(job, second.value)}）只差 ${(first.value - second.value).toFixed(1)} 分，没有明确的第一，选哪个更看价格和你的工具`,
    );
  } else {
    parts.push(`目前排第一的是 ${first.model.name}（${label} ${formatMetric(job, first.value)}）`);
    if (second) parts.push(`第二是 ${second.model.name}（${formatMetric(job, second.value)}）`);
  }
  const budget = budgetPick(rows);
  if (budget) {
    const rank = rows.indexOf(budget) + 1;
    parts.push(
      `预算有限选 ${budget.model.name}：排第 ${rank}，混合单价每百万 token ${formatUsd(budget.blended)}`,
    );
  }
  return `${parts.join("；")}。`;
}
