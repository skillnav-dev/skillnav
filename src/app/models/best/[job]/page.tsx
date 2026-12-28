import { FreeRoutes } from "@/components/models/free-routes";
import type { Metadata } from "next";
import Link from "next/link";
import { DestinationLink } from "@/components/shared/destination-link";
import { notFound } from "next/navigation";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd, FAQJsonLd } from "@/components/shared/json-ld";
import { BestTable } from "@/components/models/best/best-table";
import { BestTry } from "@/components/models/best/best-try";
import { BestSources } from "@/components/models/best/best-sources";
import { verdictText } from "@/components/models/best/best-text";
import { BEST_JOBS, getBestJob } from "@/data/model-best-for";
import { isThinEvidence, rankJob } from "@/data/model-best-ranking";
import { leaderboardData } from "@/data/model-catalog";
import { siteConfig } from "@/lib/constants";

interface PageProps {
  params: Promise<{ job: string }>;
}

// Data is bundled at build time; the daily model sync commits new JSON and redeploys.
export const revalidate = 86400;
export const dynamicParams = false;

export function generateStaticParams() {
  return BEST_JOBS.map((j) => ({ job: j.slug }));
}

const MONTH = leaderboardData.updatedAt.slice(0, 7).replace("-", " 年 ") + " 月";

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { job: slug } = await params;
  const job = getBestJob(slug);
  if (!job) return {};
  const title = `${job.question}？（${MONTH}）`;
  const description = job.slug === "free" ? job.rule : `${verdictText(job, rankJob(job))}${job.rule}`.slice(0, 160);
  const url = `${siteConfig.url}/models/best/${job.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website" },
  };
}

export default async function BestJobPage({ params }: PageProps) {
  const { job: slug } = await params;
  const job = getBestJob(slug);
  if (!job) notFound();

  if (slug === "free") return <FreeRoutes />;
  const rows = rankJob(job);
  const top = rows.slice(0, 5);
  const verdict = verdictText(job, rows);
  const thin = isThinEvidence(job);
  const others = BEST_JOBS.filter((j) => j.slug !== job.slug);

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
          { name: "按任务选模型", href: "/models/best" },
          { name: job.name, href: `/models/best/${job.slug}` },
        ]}
      />
      <FAQJsonLd questions={[{ question: `${job.question}？`, answer: verdict }]} />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageBreadcrumb
          items={[
            { label: "首页", href: "/" },
            { label: "模型", href: "/models" },
            { label: "按任务选模型", href: "/models/best" },
            { label: job.name },
          ]}
        />
        <header className="mb-6 space-y-2 border-b border-border/60 pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{job.question}？</h1>
          <p className="text-sm text-muted-foreground">
            {MONTH} · 从 {rows.length} 个符合条件的模型里排出前 {top.length} 名 · 评测更新于{" "}
            <span className="font-mono tabular-nums">{leaderboardData.updatedAt.slice(0, 10)}</span>
          </p>
        </header>

        <div className="space-y-10">
          <section className="space-y-3">
            {thin && (
              <p className="rounded-md border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
                数据不足，仅供参考：{job.thinEvidence ?? "这一项目前只有 1 项公开评测可用。"}
              </p>
            )}
            <div className="space-y-2 rounded-lg border border-border/60 bg-muted/20 p-4">
              <h2 className="text-sm font-semibold text-foreground">结论</h2>
              <p className="text-sm leading-relaxed text-foreground">{verdict}</p>
              <p className="text-sm leading-relaxed text-muted-foreground">{job.take}</p>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">前 {top.length} 名</h2>
            <BestTable job={job} rows={top} />
            <p className="text-xs text-muted-foreground">
              排序规则：{job.rule}价格为 OpenRouter 每百万 token 美元价，点模型名看详情。
              <Link href="/models/leaderboard" className="pl-1 text-foreground underline-offset-4 hover:underline">
                看完整综合榜 →
              </Link>
            </p>
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-foreground">适合谁</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {job.fitFor.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-foreground">不适合谁</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {job.notFor.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </section>

          <BestTry rows={top} jobSlug={job.slug} />
          <BestSources job={job} />

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">按其它任务选</h2>
            <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {others.map((j) => (
                <Link
                  key={j.slug}
                  href={`/models/best/${j.slug}`}
                  className="text-foreground underline-offset-4 hover:underline"
                >
                  {j.name}
                </Link>
              ))}
              <DestinationLink href="/models/free" className="text-foreground underline-offset-4 hover:underline">
                免费 API 额度
              </DestinationLink>
              <Link href="/models/coding-plans" className="text-foreground underline-offset-4 hover:underline">
                编程套餐对比
              </Link>
            </nav>
          </section>
        </div>
      </div>
    </>
  );
}
