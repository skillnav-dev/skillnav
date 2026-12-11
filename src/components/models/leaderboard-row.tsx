"use client";

import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type {
  LeaderboardBenchmark,
  LeaderboardDomain,
  LeaderboardModel,
} from "./leaderboard-types";
import {
  formatPrice,
  formatRaw,
  viewEvals,
  viewScore,
  type Currency,
  type ViewId,
} from "./leaderboard-format";

interface LeaderboardRowProps {
  model: LeaderboardModel;
  position: number;
  view: ViewId;
  currency: Currency;
  expanded: boolean;
  onToggle: () => void;
  domains: LeaderboardDomain[];
  benchmarks: LeaderboardBenchmark[];
  totalBenchmarks: number;
  detailSlug?: string;
}

export function LeaderboardRow({
  model,
  position,
  view,
  currency,
  expanded,
  onToggle,
  domains,
  benchmarks,
  totalBenchmarks,
  detailSlug,
}: LeaderboardRowProps) {
  const rawById = new Map(model.evals.map((e) => [e.id, e.raw]));
  const Chevron = expanded ? ChevronDown : ChevronRight;

  return (
    <>
      <tr
        onClick={onToggle}
        className="cursor-pointer border-b border-border/40 transition-colors hover:bg-muted/20"
      >
        <td className="px-3 py-2.5 font-mono text-xs tabular-nums text-muted-foreground">
          {position}
        </td>
        <td className="px-3 py-2.5">
          <div className="flex items-center gap-1.5">
            <Chevron className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="font-medium text-foreground">{model.name}</span>
            {model.isOpen && <Badge variant="outline">开源</Badge>}
          </div>
          <div className="pl-5 text-xs text-muted-foreground">
            {model.organization} · {model.releaseDate}
          </div>
        </td>
        <td className="px-3 py-2.5 text-right font-mono text-base font-semibold tabular-nums text-foreground">
          {viewScore(model, view).toFixed(1)}
        </td>
        <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-muted-foreground">
          {viewEvals(model, view)}
          {view === "overall" && `/${totalBenchmarks}`}
        </td>
        <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums">
          {formatPrice(model.price?.prompt, currency)}
        </td>
        <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums">
          {formatPrice(model.price?.completion, currency)}
        </td>
        <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums">
          {model.valueIndex === null ? "—" : model.valueIndex.toFixed(1)}
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-border/40 bg-muted/10">
          <td />
          <td colSpan={6} className="px-3 py-3">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {domains.map((d) => (
                <div key={d.id} className="space-y-1">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-medium text-foreground">{d.label}</span>
                    <span className="font-mono tabular-nums text-muted-foreground">
                      {model.domains[d.id].score.toFixed(1)}
                    </span>
                  </div>
                  <ul className="space-y-0.5 text-xs text-muted-foreground">
                    {benchmarks
                      .filter((b) => b.domain === d.id)
                      .map((b) => {
                        const raw = rawById.get(b.id);
                        return (
                          <li key={b.id} className="flex justify-between gap-2">
                            <span>{b.name}</span>
                            <span className="font-mono tabular-nums">
                              {raw === undefined ? "未测" : formatRaw(b.id, raw)}
                            </span>
                          </li>
                        );
                      })}
                  </ul>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                {model.price?.cacheRead != null &&
                  `缓存读取 ${formatPrice(model.price.cacheRead, currency)} / 1M tokens`}
              </span>
              {detailSlug && (
                <Link
                  href={`/models/${detailSlug}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-foreground underline-offset-4 hover:underline"
                >
                  看 {model.name} 详情 →
                </Link>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
