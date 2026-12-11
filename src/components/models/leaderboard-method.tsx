import { ExternalLink } from "lucide-react";
import type { LeaderboardData } from "./leaderboard-types";

function SourceLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-foreground underline-offset-4 hover:underline"
    >
      {children}
      <ExternalLink className="size-3" />
    </a>
  );
}

export function LeaderboardMethod({ data }: { data: LeaderboardData }) {
  const unranked = data.models.filter((m) => m.rank === null);

  return (
    <div className="space-y-8 text-sm">
      {unranked.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">暂不排名</h2>
          <p className="text-xs text-muted-foreground">
            这些模型评测数不够或缺少可用价格，先列出来，数据补齐后自动进榜。
          </p>
          <ul className="divide-y divide-border/40 rounded-lg border border-border/60">
            {unranked.map((m) => (
              <li key={m.key} className="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2">
                <span className="font-medium text-foreground">
                  {m.name}
                  <span className="pl-2 text-xs font-normal text-muted-foreground">
                    {m.organization} · {m.releaseDate}
                  </span>
                </span>
                <span className="text-xs text-muted-foreground">{m.unrankedReason}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">怎么算的</h2>
        <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
          <li>
            只用第三方公开发布的原始成绩，按领域加权：
            {data.domains.map((d) => `${d.label} ${Math.round(d.weight * 100)}%`).join("、")}。
          </li>
          <li>
            每项评测先换算到同一尺度（通过率取 logit，Elo 和得分保持线性），再用一组评测较全的近期模型做参照，
            估计每个模型的能力值，最后折成均值 50、标准差 15 的分数。
          </li>
          <li>没测过的评测不加分也不扣分；某个领域评测很少的模型，分数会向它的整体水平收缩。</li>
          <li>
            上榜条件：发布不超过 18 个月，至少来自两家评测机构，编程和科研推理各至少两项、专业办公和知识问答各至少一项，
            并且有 OpenRouter 价格或开放权重。价格只用于性价比，不影响排名。
          </li>
          <li>数据每天自动同步，方法版本 {data.methodVersion}。</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">
          纳入的评测（{data.benchmarks.length} 项）
        </h2>
        <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
          {data.benchmarks.map((b) => (
            <div key={b.id} className="flex items-baseline justify-between gap-2 text-xs">
              <SourceLink href={b.url}>{b.name}</SourceLink>
              <span className="text-muted-foreground">
                {b.org} · {b.models} 个模型
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold text-foreground">数据来源</h2>
        <ul className="space-y-1 text-xs text-muted-foreground">
          {data.dataSources.map((s) => (
            <li key={s.url}>
              <SourceLink href={s.url}>{s.name}</SourceLink>
              <span className="pl-2">{s.license}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          评测成绩版权归各评测机构所有，SkillNav 只做汇总和换算。思路参考了{" "}
          <SourceLink href="https://aihot.news/leaderboard">AIHOT 模型榜</SourceLink>
          ，分数为 SkillNav 独立计算，与之不同。
        </p>
      </section>
    </div>
  );
}
