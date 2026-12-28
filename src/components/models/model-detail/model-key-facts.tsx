import type { CatalogModel } from "@/data/model-catalog";
import { formatContext, formatRmb, formatUsd } from "./model-text";

function Fact({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-border/60 px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-foreground">{value}</div>
      {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function ModelKeyFacts({
  model,
  rankedCount,
}: {
  model: CatalogModel;
  rankedCount: number;
}) {
  const p = model.pricing;
  const lb = model.leaderboard;
  if (model.requestUsd) return <Fact label="OpenRouter · 每次请求（美元）" value={formatUsd(model.requestUsd)} sub="请在调用前核对当前报价与额外计费项" />;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Fact
        label="输入价 / 1M tokens"
        value={formatUsd(p?.prompt)}
        sub={p && !p.isFree ? `约 ${formatRmb(p.prompt)}` : undefined}
      />
      <Fact
        label="输出价 / 1M tokens"
        value={formatUsd(p?.completion)}
        sub={p && !p.isFree ? `约 ${formatRmb(p.completion)}` : undefined}
      />
      <Fact label="上下文窗口" value={formatContext(p?.contextLength ?? null)} />
      <Fact
        label="SkillNav 综合分"
        value={lb ? lb.score.toFixed(1) : "—"}
        sub={
          lb?.rank
            ? `第 ${lb.rank} / ${rankedCount} 名`
            : lb
              ? "暂不排名"
              : "暂无评测数据"
        }
      />
    </div>
  );
}
