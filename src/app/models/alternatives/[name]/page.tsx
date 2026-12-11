import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd, FAQJsonLd } from "@/components/shared/json-ld";
import { BestTable } from "@/components/models/best/best-table";
import { BestTry } from "@/components/models/best/best-try";
import { AltAccessList } from "@/components/models/alternatives/alt-access-list";
import { AltToolList } from "@/components/models/alternatives/alt-tool-list";
import { ALTERNATIVE_TARGETS, getAlternativeTarget, type AlternativeTarget } from "@/data/model-alternatives";
import {
  alternativeJob,
  alternativeVerdict,
  rankModelAlternatives,
} from "@/data/model-alternatives-ranking";
import { leaderboardData } from "@/data/model-catalog";
import { siteConfig } from "@/lib/constants";

interface PageProps {
  params: Promise<{ name: string }>;
}

// Data is bundled at build time; the daily model sync commits new JSON and redeploys.
export const revalidate = 86400;
export const dynamicParams = false;

export function generateStaticParams() {
  return ALTERNATIVE_TARGETS.map((t) => ({ name: t.slug }));
}

const MONTH = leaderboardData.updatedAt.slice(0, 7).replace("-", " 年 ") + " 月";

function verdictFor(t: AlternativeTarget): string {
  return t.kind === "tool" ? t.verdict : alternativeVerdict(t, rankModelAlternatives(t));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { name } = await params;
  const t = getAlternativeTarget(name);
  if (!t) return {};
  const title = `${t.question}？（${MONTH}）`;
  const description = verdictFor(t).slice(0, 160);
  const url = `${siteConfig.url}/models/alternatives/${t.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "website" } };
}

function BulletList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="space-y-2">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

export default async function AlternativePage({ params }: PageProps) {
  const { name } = await params;
  const t = getAlternativeTarget(name);
  if (!t) notFound();

  const verdict = verdictFor(t);
  const modelAlt = t.kind === "model" ? rankModelAlternatives(t) : null;
  const others = ALTERNATIVE_TARGETS.filter((o) => o.slug !== t.slug);

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
          { name: "替代品", href: "/models/alternatives" },
          { name: t.name, href: `/models/alternatives/${t.slug}` },
        ]}
      />
      <FAQJsonLd questions={[{ question: `${t.question}？`, answer: verdict }]} />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageBreadcrumb
          items={[
            { label: "首页", href: "/" },
            { label: "模型", href: "/models" },
            { label: "替代品", href: "/models/alternatives" },
            { label: t.name },
          ]}
        />
        <header className="mb-6 space-y-2 border-b border-border/60 pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t.question}？</h1>
          <p className="text-sm text-muted-foreground">
            {MONTH} · 评测更新于 <span className="font-mono tabular-nums">{leaderboardData.updatedAt.slice(0, 10)}</span>
          </p>
        </header>

        <div className="space-y-10">
          <section className="space-y-2 rounded-lg border border-border/60 bg-muted/20 p-4">
            <h2 className="text-sm font-semibold text-foreground">结论</h2>
            <p className="text-sm leading-relaxed text-foreground">{verdict}</p>
            <p className="text-sm leading-relaxed text-muted-foreground">{t.take}</p>
          </section>

          <BulletList title={`为什么要找 ${t.name} 的替代`} items={t.why} />

          {t.kind === "model" && modelAlt && (
            <>
              <section className="space-y-3">
                <h2 className="text-lg font-semibold text-foreground">国产替代前 {modelAlt.rows.length} 名</h2>
                <BestTable job={alternativeJob(t)} rows={modelAlt.rows} />
                <p className="text-xs text-muted-foreground">
                  按{t.metricLabel}排序，只看国产模型{t.minScore ? `、综合分 ${t.minScore} 以上` : ""}。
                  {modelAlt.benchmark && (
                    <>
                      对照：{t.name} 这一项最好的是{" "}
                      <Link href={`/models/${modelAlt.benchmark.model.slug}`} className="text-foreground underline-offset-4 hover:underline">
                        {modelAlt.benchmark.model.name}
                      </Link>
                      。
                    </>
                  )}
                  分数来自 SkillNav 综合榜（Epoch AI、LMArena 数据，CC BY 4.0），价格来自 OpenRouter。
                </p>
              </section>
              <section className="space-y-3">
                <h2 className="text-lg font-semibold text-foreground">国内怎么用</h2>
                <AltAccessList rows={modelAlt.rows} />
              </section>
            </>
          )}

          {t.kind === "tool" && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-foreground">替代选择</h2>
              <AltToolList target={t} />
              <p className="text-xs text-muted-foreground">
                套餐价格按各家官网核对，详见
                <Link href="/models/coding-plans" className="px-1 text-foreground underline-offset-4 hover:underline">
                  编程套餐对比
                </Link>
                。标「推广」的是推广链接，排序不受影响，
                <Link href="/about/affiliate" className="pl-1 text-foreground underline-offset-4 hover:underline">
                  推广链接说明
                </Link>
                。
              </p>
            </section>
          )}

          <section className="grid gap-4 md:grid-cols-2">
            <BulletList title="适合谁" items={t.fitFor} />
            <BulletList title="不适合谁" items={t.notFor} />
          </section>

          {modelAlt && <BestTry rows={modelAlt.rows} jobSlug={`alternatives-${t.slug}`} />}

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">其它替代品</h2>
            <nav className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {others.map((o) => (
                <Link key={o.slug} href={`/models/alternatives/${o.slug}`} className="text-foreground underline-offset-4 hover:underline">
                  {o.name} 替代
                </Link>
              ))}
              <Link href="/models/compare" className="text-foreground underline-offset-4 hover:underline">
                热门模型对比
              </Link>
              <Link href="/tools/cost-calculator" className="text-foreground underline-offset-4 hover:underline">
                API 费用计算器
              </Link>
            </nav>
          </section>
        </div>
      </div>
    </>
  );
}
