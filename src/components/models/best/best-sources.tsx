import type { BestJob } from "@/data/model-best-for";
import { jobBenchmarks } from "@/data/model-best-ranking";
import { leaderboardData } from "@/data/model-catalog";

/** Benchmarks behind the ranking plus dataset attribution (CC BY sources must be credited). */
export function BestSources({ job }: { job: BestJob }) {
  const benchmarks = jobBenchmarks(job);
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">分数来源</h2>
      <p className="text-sm text-muted-foreground">
        排序用到 {benchmarks.length} 项第三方公开评测：
        {benchmarks.map((b, i) => (
          <span key={b.id}>
            {i > 0 && "、"}
            <a
              href={b.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline-offset-4 hover:underline"
            >
              {b.name}
            </a>
          </span>
        ))}
        。SkillNav 不自己跑评测，分数换算方法见综合榜页底部的说明。
      </p>
      <ul className="space-y-1 text-xs text-muted-foreground">
        {leaderboardData.dataSources.map((s) => (
          <li key={s.name}>
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline-offset-4 hover:underline"
            >
              {s.name}
            </a>
            <span className="pl-1">（{s.license}）</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
