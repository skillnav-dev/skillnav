import type { BestJob } from "./model-best-for";
import { rankJob, type BestRow } from "./model-best-ranking";
import type { ModelAlternativeTarget } from "./model-alternatives";

const ALTERNATIVE_COUNT = 5;

export interface ModelAlternatives {
  /** The maker's best model on the same metric, the yardstick for the copy */
  benchmark: BestRow | null;
  rows: BestRow[];
}

/** Synthetic best-for job so the /models/best table and try-links can be reused. */
export function alternativeJob(t: ModelAlternativeTarget): BestJob {
  return {
    slug: `alternatives-${t.slug}`,
    name: t.metric.kind === "domain" && t.metric.domain === "coding" ? "编程" : t.metricLabel,
    question: t.question,
    metric: t.metric,
    filter: { chinese: true, minScore: t.minScore },
    rule: "",
    take: t.take,
    fitFor: t.fitFor,
    notFor: t.notFor,
  };
}

export function rankModelAlternatives(t: ModelAlternativeTarget): ModelAlternatives {
  const rows = rankJob({ metric: t.metric, filter: { chinese: true, minScore: t.minScore } });
  const benchmark =
    rankJob({ metric: t.metric, filter: { minScore: t.minScore } }).find(
      (r) => r.model.providerSlug === t.makerPrefix,
    ) ?? null;
  return { benchmark, rows: rows.slice(0, ALTERNATIVE_COUNT) };
}

function priceRatio(alt: BestRow, bench: BestRow): string | null {
  if (alt.blended === null || bench.blended === null || bench.blended <= 0) return null;
  const r = alt.blended / bench.blended;
  if (r >= 1) return `价格是它的 ${r.toFixed(1)} 倍`;
  if (r <= 0.5) return `价格约为它的 1/${Math.round(1 / r)}`;
  return `价格约为它的 ${Math.round(r * 100)}%`;
}

/** One-paragraph verdict from today's ranking; reused as the FAQ answer. */
export function alternativeVerdict(t: ModelAlternativeTarget, alt: ModelAlternatives): string {
  const top = alt.rows[0];
  if (!top) return `目前没有足够评测数据的国产模型可以和 ${t.name} 对比。`;
  const bench = alt.benchmark;
  const fmt = (v: number) => (t.metric.kind === "value" ? Math.round(v).toString() : v.toFixed(1));

  if (!bench) {
    return `国产里${t.metricLabel}最高的是 ${top.model.name}（${fmt(top.value)}），国内能直接开通。`;
  }
  const price = priceRatio(top, bench);
  if (t.metric.kind === "value") {
    const times = bench.value > 0 ? top.value / bench.value : null;
    return `国产里性价比最高的是 ${top.model.name}（综合分 ${top.lb.score.toFixed(1)}），每美元能买到的综合分${
      times && times >= 1.1 ? `是 ${t.name} 里性价比最高的 ${bench.model.name} 的 ${times.toFixed(1)} 倍` : `和 ${bench.model.name} 接近`
    }${price ? `，${price}` : ""}。`;
  }
  const gap = bench.value - top.value;
  const gapText =
    gap > 1
      ? `比 ${t.name} 目前最强的 ${bench.model.name}（${fmt(bench.value)}）低 ${gap.toFixed(1)} 分`
      : gap < -1
        ? `反而比 ${bench.model.name}（${fmt(bench.value)}）高 ${(-gap).toFixed(1)} 分`
        : `和 ${bench.model.name}（${fmt(bench.value)}）基本持平`;
  return `国产里${t.metricLabel}最高的是 ${top.model.name}（${fmt(top.value)}），${gapText}${price ? `，${price}` : ""}，国内能直接开通。`;
}
