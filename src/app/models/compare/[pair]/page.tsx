import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd, FAQJsonLd } from "@/components/shared/json-ld";
import { CompareTable } from "@/components/models/compare/compare-table";
import { CompareVerdict } from "@/components/models/compare/compare-verdict";
import { CompareTryLinks } from "@/components/models/compare/compare-try-links";
import {
  compareDescription,
  compareFacts,
  compareFaq,
  compareTitle,
} from "@/components/models/compare/compare-text";
import { USD_TO_RMB } from "@/components/models/leaderboard-format";
import { catalogUpdatedAt, leaderboardData } from "@/data/model-catalog";
import { getComparePair, getComparePairs, getComparePairsForModel } from "@/data/model-compare";
import { siteConfig } from "@/lib/constants";

interface PageProps {
  params: Promise<{ pair: string }>;
}

// Data is bundled at build time; the daily model sync commits new JSON and redeploys.
export const revalidate = 86400;
export const dynamicParams = false;

export function generateStaticParams() {
  return getComparePairs().map((p) => ({ pair: p.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { pair: slug } = await params;
  const pair = getComparePair(slug);
  if (!pair) return {};

  const title = `${compareTitle(pair.a, pair.b)}：哪个好？价格与评测对比`;
  const description = compareDescription(pair.a, pair.b, pair.config.verdict);
  const url = `${siteConfig.url}/models/compare/${pair.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website" },
  };
}

export default async function ModelComparePage({ params }: PageProps) {
  const { pair: slug } = await params;
  const pair = getComparePair(slug);
  if (!pair) notFound();

  const { a, b, config } = pair;
  const name = compareTitle(a, b);
  const facts = compareFacts(a, b, leaderboardData.domains);
  const faq = compareFaq(a, b, config);
  const more = [...getComparePairsForModel(a.slug), ...getComparePairsForModel(b.slug)]
    .filter((p, i, all) => p.slug !== pair.slug && all.findIndex((x) => x.slug === p.slug) === i)
    .slice(0, 8);

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
          { name: "模型对比", href: "/models/compare" },
          { name, href: `/models/compare/${pair.slug}` },
        ]}
      />
      <FAQJsonLd questions={faq} />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageBreadcrumb
          items={[
            { label: "首页", href: "/" },
            { label: "模型", href: "/models" },
            { label: "模型对比", href: "/models/compare" },
            { label: name },
          ]}
        />
        <header className="mb-6 space-y-2 border-b border-border/60 pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{name}：哪个好？</h1>
          <div className="flex flex-wrap gap-2">
            {[a, b].map((m) => (
              <Badge key={m.slug} variant="outline">
                {m.name} · {m.organization}
                {m.isChinese ? " · 国产" : ""}
                {m.isOpen ? " · 开源" : ""}
              </Badge>
            ))}
          </div>
        </header>

        <div className="space-y-10">
          <CompareVerdict a={a} b={b} config={config} facts={facts} />
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">并排对比</h2>
            <CompareTable models={[a, b]} domains={leaderboardData.domains} />
            <p className="text-xs text-muted-foreground">
              加粗为该项更优的一方。分数是 SkillNav 综合榜按第三方公开评测计算的 0–100 分，计算方法见
              <Link href="/models/leaderboard" className="px-1 text-foreground underline-offset-4 hover:underline">
                模型综合榜
              </Link>
              。
            </p>
          </section>
          <CompareTryLinks models={[a, b]} source="model_compare" />

          {more.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-foreground">相关对比</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {more.map((p) => (
                  <li key={p.slug}>
                    <Link
                      href={`/models/compare/${p.slug}`}
                      className="block rounded-md border border-border/60 px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted/30"
                    >
                      {compareTitle(p.a, p.b)}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="text-xs text-muted-foreground">
            数据来源：
            {leaderboardData.dataSources.map((s, i) => (
              <span key={s.url}>
                {i > 0 && "、"}
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="px-0.5 text-foreground underline-offset-4 hover:underline">
                  {s.name}
                </a>
              </span>
            ))}
            。人民币按 1 美元约 {USD_TO_RMB} 元折算，官方直连价格可能不同。价格更新于 <span className="font-mono tabular-nums">{catalogUpdatedAt.slice(0, 10)}</span>
            ，评测更新于 <span className="font-mono tabular-nums">{leaderboardData.updatedAt.slice(0, 10)}</span>。
          </p>
        </div>
      </div>
    </>
  );
}
