"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown } from "lucide-react";
import type { LeaderboardData, LeaderboardModel } from "./leaderboard-types";
import { LeaderboardRow } from "./leaderboard-row";
import {
  blendedPrice,
  viewScore,
  type Currency,
  type ViewId,
} from "./leaderboard-format";

type SortKey = "score" | "price" | "value";

// Finite sentinel keeps the comparator free of NaN (-Infinity - -Infinity).
const MISSING = -1e9;

const SORTERS: Record<SortKey, (m: LeaderboardModel, view: ViewId) => number> = {
  score: (m, view) => viewScore(m, view),
  // Lower price ranks first, so invert; unpriced models sink to the bottom.
  price: (m) => {
    const p = blendedPrice(m);
    return p === null ? MISSING : -p;
  },
  value: (m) => m.valueIndex ?? MISSING,
};

function pillClass(active: boolean): string {
  return `rounded-md px-2.5 py-1 text-xs transition-colors ${
    active
      ? "bg-accent font-medium text-foreground"
      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
  }`;
}

export function LeaderboardBoard({
  data,
  detailSlugs = {},
}: {
  data: LeaderboardData;
  /** Leaderboard key → /models/[slug] detail page slug */
  detailSlugs?: Record<string, string>;
}) {
  const [view, setView] = useState<ViewId>("overall");
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [onlyChinese, setOnlyChinese] = useState(false);
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [currency, setCurrency] = useState<Currency>("USD");
  const [expanded, setExpanded] = useState<string | null>(null);

  const views: { id: ViewId; label: string }[] = [
    { id: "overall", label: "综合" },
    ...data.domains.map((d) => ({ id: d.id, label: d.label })),
  ];

  const rows = useMemo(() => {
    const sorter = SORTERS[sortKey];
    return data.models
      .filter((m) => m.rank !== null)
      .filter((m) => !onlyChinese || m.isChinese)
      .filter((m) => !onlyOpen || m.isOpen)
      .sort((a, b) => sorter(b, view) - sorter(a, view));
  }, [data.models, sortKey, view, onlyChinese, onlyOpen]);

  const sortHeader = (key: SortKey, label: string) => (
    <button
      type="button"
      onClick={() => setSortKey(key)}
      className={`inline-flex items-center gap-1 ${
        sortKey === key ? "text-foreground" : "hover:text-foreground"
      }`}
    >
      {label}
      <ArrowUpDown className="size-3" />
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1">
        {views.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => {
              setView(v.id);
              setSortKey("score");
            }}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              view === v.id
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setOnlyChinese((v) => !v)}
            className={pillClass(onlyChinese)}
          >
            只看国产
          </button>
          <button
            type="button"
            onClick={() => setOnlyOpen((v) => !v)}
            className={pillClass(onlyOpen)}
          >
            只看开源
          </button>
          <span className="pl-2 text-xs text-muted-foreground">
            {rows.length} 个模型
          </span>
        </div>
        <div className="inline-flex rounded-md border border-border/60 p-0.5">
          {(["USD", "RMB"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCurrency(c)}
              className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                currency === c
                  ? "bg-accent text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border/60">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border/60 bg-muted/30 text-xs text-muted-foreground">
              <th className="w-10 px-3 py-2.5 font-medium">#</th>
              <th className="px-3 py-2.5 font-medium">模型</th>
              <th className="px-3 py-2.5 text-right font-medium">
                {sortHeader("score", "SkillNav 分")}
              </th>
              <th className="px-3 py-2.5 text-right font-medium">评测数</th>
              <th className="px-3 py-2.5 text-right font-medium">
                {sortHeader("price", "输入 /1M")}
              </th>
              <th className="px-3 py-2.5 text-right font-medium">输出 /1M</th>
              <th className="px-3 py-2.5 text-right font-medium">
                {sortHeader("value", "性价比")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m, i) => (
              <LeaderboardRow
                key={m.key}
                model={m}
                position={i + 1}
                view={view}
                currency={currency}
                expanded={expanded === m.key}
                onToggle={() => setExpanded(expanded === m.key ? null : m.key)}
                domains={data.domains}
                benchmarks={data.benchmarks}
                totalBenchmarks={data.benchmarks.length}
                detailSlug={detailSlugs[m.key]}
              />
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        点一行看各项原始成绩。价格来自 OpenRouter，按输入输出 3:1 折算后计算性价比，
        最高者记 100；没有公开 API 价格的开源模型不算性价比。
      </p>
    </div>
  );
}
