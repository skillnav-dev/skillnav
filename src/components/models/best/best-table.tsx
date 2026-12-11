import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { BestJob } from "@/data/model-best-for";
import type { BestRow } from "@/data/model-best-ranking";
import { formatContext, formatUsd } from "../model-detail/model-text";
import { formatMetric, metricLabel } from "./best-text";

interface BestTableProps {
  job: BestJob;
  rows: BestRow[];
}

export function BestTable({ job, rows }: BestTableProps) {
  const showContext = Boolean(job.filter?.minContext);
  const showOverall = job.metric.kind !== "overall";

  return (
    <div className="overflow-x-auto rounded-lg border border-border/60">
      <table className="w-full text-sm">
        <thead className="bg-muted/30 text-xs text-muted-foreground">
          <tr>
            <th className="w-10 px-3 py-2 text-left font-medium">#</th>
            <th className="px-3 py-2 text-left font-medium">模型</th>
            <th className="px-3 py-2 text-right font-medium">{metricLabel(job)}</th>
            <th className="px-3 py-2 text-right font-medium">评测数</th>
            {showOverall && <th className="px-3 py-2 text-right font-medium">综合分</th>}
            {showContext && <th className="px-3 py-2 text-right font-medium">上下文</th>}
            <th className="px-3 py-2 text-right font-medium">输入 / 输出（1M）</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.model.slug} className="border-t border-border/40">
              <td className="px-3 py-2 font-mono text-xs tabular-nums text-muted-foreground">{i + 1}</td>
              <td className="px-3 py-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`/models/${r.model.slug}`}
                    className="font-medium text-foreground underline-offset-4 hover:underline"
                  >
                    {r.model.name}
                  </Link>
                  {r.lb.isChinese && <Badge variant="outline">国产</Badge>}
                  {r.lb.isOpen && <Badge variant="outline">开源</Badge>}
                </div>
                <div className="text-xs text-muted-foreground">{r.model.organization}</div>
              </td>
              <td className="px-3 py-2 text-right font-mono tabular-nums text-foreground">
                {formatMetric(job, r.value)}
              </td>
              <td className="px-3 py-2 text-right font-mono text-xs tabular-nums text-muted-foreground">
                {r.evals}
              </td>
              {showOverall && (
                <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                  {r.lb.score.toFixed(1)}
                </td>
              )}
              {showContext && (
                <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                  {formatContext(r.model.pricing?.contextLength ?? null)}
                </td>
              )}
              <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                {r.lb.price ? `${formatUsd(r.lb.price.prompt)} / ${formatUsd(r.lb.price.completion)}` : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
