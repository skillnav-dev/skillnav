import type { Metadata } from "next";
import Link from "next/link";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { LeaderboardBoard } from "@/components/models/leaderboard-board";
import { LeaderboardMethod } from "@/components/models/leaderboard-method";
import type { LeaderboardData } from "@/components/models/leaderboard-types";
import leaderboardJson from "@/data/models-leaderboard.json";
import { getLeaderboardSlugMap } from "@/data/model-catalog";
import { siteConfig } from "@/lib/constants";
import { monthLabel } from "@/lib/month-label";

// Data is bundled at build time; the daily sync commits new JSON and redeploys.
export const revalidate = 86400;

export const metadata: Metadata = {
  title: `大模型排行榜（${monthLabel(leaderboardJson.updatedAt)}）：编程、科研、办公综合评分`,
  description:
    "汇总 Epoch AI、LMArena 等第三方公开评测，按编程、科研推理、专业办公、知识问答、人类盲评加权算出 SkillNav 综合分，附 API 价格和性价比，每日自动更新。",
  alternates: { canonical: `${siteConfig.url}/models/leaderboard` },
};

export default function ModelsLeaderboardPage() {
  const data = leaderboardJson as LeaderboardData;
  const ranked = data.models.filter((m) => m.rank !== null).length;

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
          { name: "综合榜", href: "/models/leaderboard" },
        ]}
      />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-border/60 pb-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              大模型排行榜（综合榜）
            </h1>
            <p className="text-sm text-muted-foreground">
              {ranked} 个模型上榜 · {data.benchmarks.length} 项第三方评测 ·
              更新 <span className="font-mono tabular-nums">{data.updatedAt.slice(0, 10)}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <Link
              href="/models/best"
              className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              按任务选模型 →
            </Link>
            <Link
              href="/models"
              className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              看全部模型价格 →
            </Link>
          </div>
        </div>
        <div className="space-y-10">
          <LeaderboardBoard data={data} detailSlugs={getLeaderboardSlugMap()} />
          <LeaderboardMethod data={data} />
        </div>
      </div>
    </>
  );
}
