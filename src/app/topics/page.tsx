import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BreadcrumbJsonLd, JsonLd } from "@/components/shared/json-ld";
import { siteConfig } from "@/lib/constants";
import { TOPIC_GROUPS } from "@/data/topics";
import { getTopicsIndex } from "@/lib/data/topics";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "AI 专题中枢：厂商模型、MCP、Agent 与 AI 编码",
  description:
    "按厂商模型与核心技术方向聚合 SkillNav 实时 API 价格、免费额度、精选 Skills / MCP 工具与中文实战资讯。",
  alternates: { canonical: `${siteConfig.url}/topics` },
};

function formatRelativeDate(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return "";
  const diffHours = Math.floor((Date.now() - ts) / (1000 * 60 * 60));
  if (diffHours < 1) return "刚刚";
  if (diffHours < 24) return `${diffHours} 小时前`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} 天前`;
  return iso.slice(0, 10);
}

export default async function TopicsIndexPage() {
  const entries = await getTopicsIndex();

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "专题", href: "/topics" },
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "SkillNav AI 专题中枢",
          description:
            "按厂商模型与核心技术方向聚合 API 价格、免费额度、精选 Skills、MCP 与实战资讯。",
          url: `${siteConfig.url}/topics`,
          inLanguage: "zh-CN",
          mainEntity: {
            "@type": "ItemList",
            itemListElement: entries.map((e, idx) => ({
              "@type": "ListItem",
              position: idx + 1,
              name: e.config.name,
              url: `${siteConfig.url}/topics/${e.config.slug}`,
            })),
          },
        }}
      />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8 space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            专题
          </h1>
          <p className="text-sm text-muted-foreground">
            按厂商模型与技术方向聚合 API 价格、免费额度、精选工具与最新实战资讯。
          </p>
        </div>

        <div className="space-y-10">
          {TOPIC_GROUPS.map((group) => {
            const groupEntries = entries.filter(
              (e) => e.config.group === group.key
            );
            return (
              <section key={group.key} className="space-y-4">
                <h2 className="text-sm font-medium text-muted-foreground">
                  {group.label}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {groupEntries.map((entry) => {
                    const stats: string[] = [];
                    if (entry.modelsCount > 0)
                      stats.push(`${entry.modelsCount} 模型`);
                    if (entry.skillsCount + entry.mcpCount > 0)
                      stats.push(
                        `${entry.skillsCount + entry.mcpCount} 工具`
                      );
                    if (entry.recent30dArticles > 0)
                      stats.push(`近 30 天 ${entry.recent30dArticles} 篇`);
                    else if (entry.totalArticles > 0)
                      stats.push(`${entry.totalArticles} 篇资讯`);

                    return (
                      <Link
                        key={entry.config.slug}
                        href={`/topics/${entry.config.slug}`}
                        className="group flex flex-col justify-between rounded-lg border border-border/60 p-4 transition-colors hover:border-foreground/30 hover:bg-muted/20"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base font-semibold text-foreground">
                              {entry.config.name}
                            </h3>
                            <ArrowRight className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                          </div>

                          {entry.latestArticle ? (
                            <p className="line-clamp-2 text-xs leading-relaxed text-foreground/80">
                              {entry.latestArticle.title}
                            </p>
                          ) : (
                            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                              {entry.config.geoDefinition}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/40 pt-2.5 text-[11px] text-muted-foreground">
                          <span className="font-mono tabular-nums">
                            {stats.join(" · ")}
                          </span>
                          {entry.latestArticle?.publishedAt && (
                            <span className="font-mono tabular-nums">
                              {formatRelativeDate(
                                entry.latestArticle.publishedAt
                              )}
                            </span>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
