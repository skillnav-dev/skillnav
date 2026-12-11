import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { positionChange, type MonthlyEntry } from "@/data/monthly-rankings";
import { formatUsd } from "../model-detail/model-text";

interface MonthlyTableProps {
  entries: MonthlyEntry[];
  previous: MonthlyEntry[] | null;
  /** Leaderboard key → /models/[slug] */
  slugs: Record<string, string>;
  showValue?: boolean;
}

function Change({ change }: { change: number | "new" | null }) {
  if (change === null) return <span className="text-muted-foreground">—</span>;
  if (change === "new") return <span className="text-primary">新上榜</span>;
  if (change === 0) return <span className="text-muted-foreground">持平</span>;
  return change > 0 ? (
    <span className="text-emerald-600 dark:text-emerald-400">↑{change}</span>
  ) : (
    <span className="text-rose-600 dark:text-rose-400">↓{-change}</span>
  );
}

export function MonthlyTable({ entries, previous, slugs, showValue = false }: MonthlyTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border/60">
      <table className="w-full text-sm">
        <thead className="bg-muted/30 text-xs text-muted-foreground">
          <tr>
            <th className="w-10 px-3 py-2 text-left font-medium">#</th>
            <th className="px-3 py-2 text-left font-medium">模型</th>
            {showValue && <th className="px-3 py-2 text-right font-medium">每美元得分</th>}
            <th className="px-3 py-2 text-right font-medium">综合分</th>
            <th className="px-3 py-2 text-right font-medium">混合单价 / 1M</th>
            <th className="px-3 py-2 text-right font-medium">较上月</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e, i) => {
            const slug = slugs[e.key];
            return (
              <tr key={e.key} className="border-t border-border/40">
                <td className="px-3 py-2 font-mono text-xs tabular-nums text-muted-foreground">{i + 1}</td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {slug ? (
                      <Link href={`/models/${slug}`} className="font-medium text-foreground underline-offset-4 hover:underline">
                        {e.name}
                      </Link>
                    ) : (
                      <span className="font-medium text-foreground">{e.name}</span>
                    )}
                    {e.isChinese && <Badge variant="outline">国产</Badge>}
                    {e.isOpen && <Badge variant="outline">开源</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground">{e.organization}</div>
                </td>
                {showValue && (
                  <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">{e.value?.toFixed(1) ?? "—"}</td>
                )}
                <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">{e.score.toFixed(1)}</td>
                <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">{formatUsd(e.blended)}</td>
                <td className="px-3 py-2 text-right text-xs">
                  <Change change={positionChange(e.key, i, previous)} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
