import Link from "next/link";
import type { CatalogModel } from "@/data/model-catalog";
import type { LeaderboardDomain } from "../leaderboard-types";
import { getModelAvailability, getModelFreeTier } from "@/data/model-compare";
import { formatContext, formatRmb, formatUsd } from "../model-detail/model-text";
import { cn } from "@/lib/utils";

/**
 * Side-by-side spec table for two or more models. Shared by the
 * /models/compare pair pages and any page that lines up a few models.
 * The best value in each numeric row is bolded.
 */

type Better = "high" | "low";

interface Row {
  label: string;
  values: (number | null)[];
  render: (v: number | null) => React.ReactNode;
  better?: Better;
}

function bestIndexes(values: (number | null)[], better?: Better): Set<number> {
  if (!better) return new Set();
  const nums = values.filter((v): v is number => v !== null);
  if (nums.length < 2) return new Set();
  const target = better === "high" ? Math.max(...nums) : Math.min(...nums);
  if (nums.every((v) => v === target)) return new Set();
  return new Set(values.flatMap((v, i) => (v === target ? [i] : [])));
}

function price(usd: number | null) {
  if (usd === null) return "—";
  return (
    <>
      {formatUsd(usd)}
      {usd > 0 && <span className="block text-[11px] text-muted-foreground">约 {formatRmb(usd)}</span>}
    </>
  );
}

function score(v: number | null) {
  return v === null ? "—" : v.toFixed(1);
}

export function CompareTable({
  models,
  domains,
}: {
  models: CatalogModel[];
  domains: LeaderboardDomain[];
}) {
  const domainScore = (m: CatalogModel, id: LeaderboardDomain["id"]) => {
    const d = m.leaderboard?.domains[id];
    return d && d.evals > 0 ? d.score : null;
  };

  const rows: Row[] = [
    {
      label: "输入价 / 1M tokens",
      values: models.map((m) => m.pricing?.prompt ?? null),
      render: price,
      better: "low",
    },
    {
      label: "输出价 / 1M tokens",
      values: models.map((m) => m.pricing?.completion ?? null),
      render: price,
      better: "low",
    },
    {
      label: "上下文窗口",
      values: models.map((m) => m.pricing?.contextLength ?? null),
      render: formatContext,
      better: "high",
    },
    {
      label: "SkillNav 综合分",
      values: models.map((m) => m.leaderboard?.score ?? null),
      render: score,
      better: "high",
    },
    ...domains.map<Row>((d) => ({
      label: `${d.label}（权重 ${Math.round(d.weight * 100)}%）`,
      values: models.map((m) => domainScore(m, d.id)),
      render: score,
      better: "high",
    })),
  ];

  return (
    <div className="overflow-x-auto rounded-lg border border-border/60">
      <table className="w-full text-sm">
        <thead className="bg-muted/30 text-xs text-muted-foreground">
          <tr>
            <th className="px-3 py-2 text-left font-medium">项目</th>
            {models.map((m) => (
              <th key={m.slug} className="px-3 py-2 text-right font-medium">
                <Link href={`/models/${m.slug}`} className="text-foreground underline-offset-4 hover:underline">
                  {m.name}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const best = bestIndexes(row.values, row.better);
            return (
              <tr key={row.label} className="border-t border-border/40">
                <td className="px-3 py-2 text-muted-foreground">{row.label}</td>
                {row.values.map((v, i) => (
                  <td
                    key={models[i].slug}
                    className={cn(
                      "px-3 py-2 text-right font-mono tabular-nums text-foreground",
                      best.has(i) && "font-semibold text-primary",
                    )}
                  >
                    {row.render(v)}
                  </td>
                ))}
              </tr>
            );
          })}
          <tr className="border-t border-border/40">
            <td className="px-3 py-2 text-muted-foreground">综合榜排名</td>
            {models.map((m) => (
              <td key={m.slug} className="px-3 py-2 text-right text-foreground">
                {m.leaderboard?.rank ? `第 ${m.leaderboard.rank} 名` : m.leaderboard ? "暂不排名" : "暂无评测"}
              </td>
            ))}
          </tr>
          <tr className="border-t border-border/40">
            <td className="px-3 py-2 text-muted-foreground">平台额度（需核对型号）</td>
            {models.map((m) => {
              const free = getModelFreeTier(m);
              return (
                <td key={m.slug} className="px-3 py-2 text-right text-xs text-foreground">
                  {m.pricing?.isFree ? "OpenRouter 零价版本" : free ? `${free.provider}：${free.quotaAmount}` : "无"}
                </td>
              );
            })}
          </tr>
          <tr className="border-t border-border/40">
            <td className="px-3 py-2 text-muted-foreground">国内可用性</td>
            {models.map((m) => (
              <td key={m.slug} className="px-3 py-2 text-right text-xs text-foreground">
                {getModelAvailability(m)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
