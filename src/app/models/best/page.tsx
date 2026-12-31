import type { Metadata } from "next";
import Link from "next/link";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { formatMetric, metricLabel } from "@/components/models/best/best-text";
import { BEST_JOBS } from "@/data/model-best-for";
import { isThinEvidence, rankJob } from "@/data/model-best-ranking";
import { leaderboardData } from "@/data/model-catalog";
import { siteConfig } from "@/lib/constants";

export const revalidate = 86400;

const TITLE = "按任务选大模型：编程、写作、办公、Agent 用哪个最好";

export const metadata: Metadata = {
  title: TITLE,
  description:
    "按编程、写作、科研推理、办公、Agent、长文本、性价比、免费、国产、开源等任务，从第三方公开评测里排出最合适的大模型，每页写明排序规则、适合谁和分数来源，每日自动更新。",
  alternates: { canonical: `${siteConfig.url}/models/best` },
  openGraph: { title: TITLE, url: `${siteConfig.url}/models/best`, type: "website" },
};

export default function BestIndexPage() {
  const jobs = BEST_JOBS.map((job) => ({ job, first: job.slug === "free" ? null : rankJob(job)[0] ?? null, thin: isThinEvidence(job) }));

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
          { name: "按任务选模型", href: "/models/best" },
        ]}
      />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageBreadcrumb
          items={[
            { label: "首页", href: "/" },
            { label: "模型", href: "/models" },
            { label: "按任务选模型" },
          ]}
        />
        <header className="mb-6 space-y-2 border-b border-border/60 pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">按任务选大模型</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            综合榜第一不一定适合你的活。下面每个任务只看和它相关的评测分项、价格或部署条件重新排序，
            写明规则和不适合的情况。评测更新于{" "}
            <span className="font-mono tabular-nums">{leaderboardData.updatedAt.slice(0, 10)}</span>。
          </p>
        </header>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map(({ job, first, thin }) => (
            <li key={job.slug}>
              <Link
                href={`/models/best/${job.slug}`}
                className="block h-full space-y-1 rounded-lg border border-border/60 p-4 transition-colors hover:bg-muted/20"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-foreground">{job.name}</span>
                  {thin && <span className="text-[10px] text-amber-600 dark:text-amber-400">数据有限</span>}
                </div>
                <p className="text-xs text-muted-foreground">{job.question}？</p>
                {first && (
                  <p className="pt-1 text-sm text-foreground">
                    第一：{first.model.name}
                    <span className="pl-1 font-mono text-xs tabular-nums text-muted-foreground">
                      {metricLabel(job)} {formatMetric(job, first.value)}
                    </span>
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
