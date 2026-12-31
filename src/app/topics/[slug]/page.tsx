import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Star } from "lucide-react";
import {
  BreadcrumbJsonLd,
  FAQJsonLd,
  JsonLd,
} from "@/components/shared/json-ld";
import { TopicOutboundLink } from "@/components/topics/topic-outbound-link";
import { ProviderCodingPlans } from "@/components/models/provider-coding-plans";
import { DestinationLink } from "@/components/shared/destination-link";
import { FreeApiCta } from "@/components/shared/free-api-cta";
import { getTopicCodingPlans } from "@/data/coding-plans";
import { getFreeTokenItems } from "@/data/free-tokens";
import { TOPICS, getTopicConfig } from "@/data/topics";
import { getTopicDetail } from "@/lib/data/topics";
import { siteConfig } from "@/lib/constants";

export const revalidate = 3600;

export function generateStaticParams() {
  return TOPICS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const config = getTopicConfig(slug);
  if (!config) return {};

  return {
    title: config.seoTitle,
    description: config.seoDescription,
    alternates: { canonical: `${siteConfig.url}/topics/${config.slug}` },
    openGraph: {
      title: `${config.seoTitle} | SkillNav`,
      description: config.seoDescription,
      url: `${siteConfig.url}/topics/${config.slug}`,
    },
  };
}

function formatContext(len: number): string {
  if (len >= 1_000_000) {
    const m = len / 1_000_000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  return `${Math.round(len / 1000)}K`;
}

function formatUsd(val: number): string {
  if (val === 0) return "免费";
  if (val < 0.01) return `$${val.toFixed(4)}`;
  if (val < 1) return `$${val.toFixed(3)}`;
  return `$${val.toFixed(2)}`;
}

export default async function TopicDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getTopicDetail(slug);
  if (!data) notFound();

  const { config, models, freeTokens, skills, mcpServers, articles } = data;
  const updatedDate = data.lastModified.slice(0, 10);

  // Build concise factual anchor summary for GEO
  const paidModels = models.filter((m) => !m.isFree && m.promptPerMillion > 0);
  const lowestInput =
    paidModels.length > 0
      ? Math.min(...paidModels.map((m) => m.promptPerMillion))
      : null;

  const factParts: string[] = [];
  if (models.length > 0) {
    factParts.push(
      `收录主流模型 ${models.length} 款${
        lowestInput !== null ? `（输入低至 ${formatUsd(lowestInput)}/1M Token）` : ""
      }`
    );
  }
  if (freeTokens.length > 0) {
    factParts.push(`关联免费/试用 API 渠道 ${freeTokens.length} 家`);
  }
  if (skills.length > 0 || mcpServers.length > 0) {
    factParts.push(
      `精选工具 ${skills.length} 个 Skills、${mcpServers.length} 个 MCP`
    );
  }
  if (data.totalArticles > 0) {
    factParts.push(
      `中文实战资讯 ${data.totalArticles} 篇（近 30 天新增 ${data.recent30dArticles} 篇）`
    );
  }

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "专题", href: "/topics" },
          { name: config.name, href: `/topics/${config.slug}` },
        ]}
      />
      <FAQJsonLd questions={config.faqs} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: config.seoTitle,
          description: config.seoDescription,
          url: `${siteConfig.url}/topics/${config.slug}`,
          dateModified: data.lastModified,
          inLanguage: "zh-CN",
          publisher: {
            "@type": "Organization",
            name: siteConfig.name,
            url: siteConfig.url,
          },
        }}
      />

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-10">
        {/* Block 1: GEO Entity Definition + Dynamic Fact Anchor */}
        <header className="space-y-3 border-b border-border/60 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <nav className="flex items-center gap-1.5">
              <Link href="/topics" className="hover:text-foreground">
                专题
              </Link>
              <span>/</span>
              <span className="text-foreground">{config.name}</span>
            </nav>
            <span className="font-mono tabular-nums">更新 {updatedDate}</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {config.name}
          </h1>

          <p className="text-sm leading-relaxed text-foreground/90">
            {config.geoDefinition}
          </p>

          {factParts.length > 0 && (
            <p className="text-xs leading-relaxed text-muted-foreground">
              截至 {updatedDate}，SkillNav {factParts.join("，")}。
            </p>
          )}
        </header>

        {/* Block 2: Models Pricing + Free / Referral Channels */}
        {(models.length > 0 || freeTokens.length > 0) && (
          <section className="space-y-6">
            {freeTokens.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-foreground">
                    免费与试用 API 入口
                  </h2>
                  <DestinationLink
                    href="/models/free"
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    全部 {getFreeTokenItems().length} 家 →
                  </DestinationLink>
                </div>
                <div className="overflow-x-auto rounded-lg border border-border/60">
                  <table className="w-full border-collapse text-left text-sm max-sm:block">
                    <thead>
                      <tr className="border-b border-border/60 bg-muted/30 text-xs text-muted-foreground max-sm:hidden">
                        <th className="px-4 py-2 font-medium">平台</th>
                        <th className="px-3 py-2 font-medium">额度</th>
                        <th className="px-3 py-2 font-medium">说明与限制</th>
                        <th className="px-4 py-2 text-right font-medium">入口</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40 max-sm:block">
                      {freeTokens.map((item) => (
                        <tr
                          key={item.id}
                          className="hover:bg-muted/20 max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:items-center max-sm:gap-x-3 max-sm:gap-y-1.5 max-sm:px-4 max-sm:py-3"
                        >
                          <td className="whitespace-nowrap px-4 py-2.5 font-medium text-foreground max-sm:col-start-1 max-sm:row-start-1 max-sm:min-w-0 max-sm:whitespace-normal max-sm:p-0">
                            <div className="flex items-center gap-1.5 max-sm:flex-wrap">
                              <span>{item.provider}</span>
                              {item.isAffiliate && (
                                <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-normal text-amber-600 dark:text-amber-400">
                                  广告
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 max-sm:col-span-2 max-sm:min-w-0 max-sm:whitespace-normal max-sm:p-0">
                            <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                              {item.quotaAmount}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-xs text-muted-foreground max-sm:col-span-2 max-sm:min-w-0 max-sm:p-0">
                            {item.quota}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-right max-sm:col-start-2 max-sm:row-start-1 max-sm:p-0">
                            <TopicOutboundLink
                              href={item.url}
                              topic={config.slug}
                              kind="free_token"
                              target={item.id}
                              isAffiliate={Boolean(item.isAffiliate)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-foreground/80 hover:text-foreground max-sm:-mr-2 max-sm:min-h-9 max-sm:px-2"
                            >
                              去领
                              <ExternalLink className="size-3" />
                            </TopicOutboundLink>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {models.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-foreground">
                    模型 API 实时价格
                  </h2>
                  <Link
                    href="/models"
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    完整比价表 →
                  </Link>
                </div>
                <div className="overflow-x-auto rounded-lg border border-border/60">
                  <table className="w-full border-collapse text-left text-sm max-sm:block">
                    <thead>
                      <tr className="border-b border-border/60 bg-muted/30 text-xs text-muted-foreground max-sm:hidden">
                        <th className="px-4 py-2 font-medium">模型</th>
                        <th className="px-3 py-2 font-medium">上下文</th>
                        <th className="px-3 py-2 font-medium">输入 / 1M</th>
                        <th className="px-3 py-2 font-medium">输出 / 1M</th>
                        <th className="px-4 py-2 text-right font-medium">定价页</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40 max-sm:block">
                      {models.map((m) => (
                        <tr
                          key={m.id}
                          className="hover:bg-muted/20 max-sm:grid max-sm:grid-cols-3 max-sm:items-center max-sm:gap-x-3 max-sm:gap-y-2 max-sm:px-4 max-sm:py-3"
                        >
                          <td className="px-4 py-2.5 max-sm:col-span-2 max-sm:row-start-1 max-sm:min-w-0 max-sm:p-0">
                            <div className="font-medium text-foreground">
                              {m.name}
                            </div>
                            <div className="font-mono text-xs text-muted-foreground max-sm:break-all">
                              {m.id}
                            </div>
                          </td>
                          <td
                            data-label="上下文"
                            className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums text-muted-foreground max-sm:min-w-0 max-sm:p-0 max-sm:before:block max-sm:before:font-sans max-sm:before:text-[11px] max-sm:before:text-muted-foreground max-sm:before:content-[attr(data-label)]"
                          >
                            {formatContext(m.contextLength)}
                          </td>
                          <td
                            data-label="输入 / 1M"
                            className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums max-sm:min-w-0 max-sm:p-0 max-sm:before:block max-sm:before:font-sans max-sm:before:text-[11px] max-sm:before:text-muted-foreground max-sm:before:content-[attr(data-label)]"
                          >
                            {formatUsd(m.promptPerMillion)}
                          </td>
                          <td
                            data-label="输出 / 1M"
                            className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums max-sm:min-w-0 max-sm:p-0 max-sm:before:block max-sm:before:font-sans max-sm:before:text-[11px] max-sm:before:text-muted-foreground max-sm:before:content-[attr(data-label)]"
                          >
                            {formatUsd(m.completionPerMillion)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-right max-sm:col-start-3 max-sm:row-start-1 max-sm:p-0">
                            <TopicOutboundLink
                              href={m.officialPricingUrl}
                              topic={config.slug}
                              kind="model"
                              target={m.id}
                              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground max-sm:-mr-2 max-sm:min-h-9 max-sm:px-2"
                            >
                              官网
                              <ExternalLink className="size-3" />
                            </TopicOutboundLink>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Block 2.5: Subscription prices of the same vendor */}
        <ProviderCodingPlans plans={getTopicCodingPlans(config.slug)} />

        {/* Block 3: Curated Skills & MCP Servers (Internal Link Hub) */}
        {(skills.length > 0 || mcpServers.length > 0) && (
          <section className="space-y-6">
            {skills.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-foreground">
                    精选 Skills
                  </h2>
                  <Link
                    href="/skills"
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    全部 Skills →
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {skills.map((s) => (
                    <Link
                      key={s.slug}
                      href={`/skills/${s.slug}`}
                      className="min-w-0 rounded-lg border border-border/60 p-3.5 [overflow-wrap:anywhere] transition-colors hover:border-foreground/30 hover:bg-muted/20"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-foreground">
                          {s.name}
                        </span>
                        {s.stars > 0 && (
                          <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                            <Star className="size-3" />
                            {s.stars}
                          </span>
                        )}
                      </div>
                      {s.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                          {s.description}
                        </p>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {mcpServers.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-foreground">
                    精选 MCP Server
                  </h2>
                  <Link
                    href="/mcp"
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    全部 MCP →
                  </Link>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {mcpServers.map((m) => (
                    <Link
                      key={m.slug}
                      href={`/mcp/${m.slug}`}
                      className="min-w-0 rounded-lg border border-border/60 p-3.5 [overflow-wrap:anywhere] transition-colors hover:border-foreground/30 hover:bg-muted/20"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-foreground">
                          {m.name}
                        </span>
                        {m.stars > 0 && (
                          <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
                            <Star className="size-3" />
                            {m.stars}
                          </span>
                        )}
                      </div>
                      {m.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                          {m.description}
                        </p>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Block 4: Latest Articles (Freshness Signal) */}
        {articles.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-foreground">
                最新实战资讯
              </h2>
              <Link
                href="/articles"
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                全部资讯 →
              </Link>
            </div>
            <div className="divide-y divide-border/40 rounded-lg border border-border/60">
              {articles.map((a) => (
                <Link
                  key={a.slug}
                  href={`/articles/${a.slug}`}
                  className="block px-4 py-3 transition-colors hover:bg-muted/20"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {a.title}
                    </span>
                    {a.publishedAt && (
                      <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                        {a.publishedAt.slice(0, 10)}
                      </span>
                    )}
                  </div>
                  {a.summary && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {a.summary}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Block 4.5: Free API entry. Topic pages are the top landing pages
            but every visit was a single page view with no path onward. */}
        <FreeApiCta
          source="topic_detail"
          description="这几家国内平台注册就送额度，OpenAI 兼容接口，国内直连；也可以先看综合榜和费用计算器再选。"
        />

        {/* Block 5: Visible FAQ (Matches FAQJsonLd for GEO) */}
        <section className="space-y-3 border-t border-border/60 pt-8">
          <h2 className="text-base font-semibold text-foreground">常见问题</h2>
          <div className="divide-y divide-border/40 rounded-lg border border-border/60">
            {config.faqs.map((faq) => (
              <div key={faq.question} className="p-4 space-y-1.5">
                <h3 className="text-sm font-medium text-foreground">
                  {faq.question}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
