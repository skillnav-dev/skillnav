import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { CatalogModel } from "@/data/model-catalog";
import { formatContext, formatRmb, formatUsd } from "./model-detail/model-text";

/** Price table for one maker's models; each row links to its detail page. */
export function ProviderModelTable({ models }: { models: CatalogModel[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border/60">
      <table className="w-full text-sm">
        <thead className="bg-muted/30 text-xs text-muted-foreground">
          <tr>
            <th className="px-3 py-2 text-left font-medium">模型</th>
            <th className="px-3 py-2 text-right font-medium">输入 / 1M</th>
            <th className="px-3 py-2 text-right font-medium">输出 / 1M</th>
            <th className="px-3 py-2 text-right font-medium">上下文</th>
            <th className="px-3 py-2 text-right font-medium">综合分</th>
          </tr>
        </thead>
        <tbody>
          {models.map((m) => (
            <tr key={m.slug} className="border-t border-border/40 hover:bg-muted/20">
              <td className="px-3 py-2.5">
                <Link
                  href={`/models/${m.slug}`}
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  {m.name}
                </Link>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {m.releaseDate}
                  {m.isOpen && <Badge variant="outline">开源</Badge>}
                </div>
              </td>
              <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums">
                {formatUsd(m.pricing?.prompt)}
                <div className="text-muted-foreground">{m.pricing ? formatRmb(m.pricing.prompt) : ""}</div>
              </td>
              <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums">
                {formatUsd(m.pricing?.completion)}
                <div className="text-muted-foreground">{m.pricing ? formatRmb(m.pricing.completion) : ""}</div>
              </td>
              <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums">
                {formatContext(m.pricing?.contextLength ?? null)}
              </td>
              <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums">
                {m.leaderboard ? m.leaderboard.score.toFixed(1) : "—"}
                {m.leaderboard?.rank && (
                  <div className="text-muted-foreground">#{m.leaderboard.rank}</div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
