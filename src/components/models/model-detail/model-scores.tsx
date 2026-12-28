import Link from "next/link";
import { ExternalLink } from "lucide-react";
import type { LeaderboardData, LeaderboardModel } from "../leaderboard-types";
import { formatRaw } from "../leaderboard-format";

export function ModelScores({
  model,
  data,
}: {
  model: LeaderboardModel;
  data: LeaderboardData;
}) {
  const rawById = new Map(model.evals.map((e) => [e.id, e.raw]));

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-foreground">分领域成绩</h2>
        <Link
          prefetch={false}
          href="/models/leaderboard"
          className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          看完整综合榜 →
        </Link>
      </div>
      {model.unrankedReason && (
        <p className="text-sm text-muted-foreground">暂不排名：{model.unrankedReason}</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.domains.map((d) => (
          <div key={d.id} className="space-y-2 rounded-lg border border-border/60 p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-foreground">
                {d.label}
                <span className="pl-1.5 text-xs font-normal text-muted-foreground">
                  权重 {Math.round(d.weight * 100)}%
                </span>
              </span>
              <span className="font-mono text-base font-semibold tabular-nums text-foreground">
                {model.domains[d.id].score.toFixed(1)}
              </span>
            </div>
            <ul className="space-y-1 text-xs text-muted-foreground">
              {data.benchmarks
                .filter((b) => b.domain === d.id)
                .map((b) => {
                  const raw = rawById.get(b.id);
                  return (
                    <li key={b.id} className="flex justify-between gap-2">
                      <a
                        href={b.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 underline-offset-4 hover:text-foreground hover:underline"
                        title={`${b.org} 发布`}
                      >
                        {b.name}
                        <ExternalLink className="size-3" />
                      </a>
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
      <p className="text-xs text-muted-foreground">
        成绩来自 {data.dataSources.filter((s) => s.license.startsWith("CC")).map((s) => s.name).join("、")}
        等第三方公开数据（CC BY 4.0），综合分算法见综合榜页底部。
      </p>
    </section>
  );
}
