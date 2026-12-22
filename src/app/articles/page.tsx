import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import { SectionHeader } from "@/components/shared/section-header";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { siteConfig } from "@/lib/constants";
import { ArticlesToolbar } from "@/components/articles/articles-toolbar";
import { ArticlesGrid } from "@/components/articles/articles-grid";
import { ArticlesSkeleton } from "@/components/articles/articles-skeleton";
import {
  getArticleCategories,
  getArticlesWithCount,
  getArticleSources,
} from "@/lib/data/articles";
import {
  articlesParamsCache,
  ARTICLES_PAGE_SIZE,
} from "@/lib/articles-search-params";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const { q, category, page } = await articlesParamsCache.parse(searchParams);
  const parts = ["资讯"];
  if (category) parts.push(category);
  if (q) parts.push(`「${q}」`);
  if (page > 1) parts.push(`第 ${page} 页`);

  const title = parts.join(" - ");
  const description = "AI Agent Skills 生态的最新动态、教程和深度分析。";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${siteConfig.url}/articles`,
    },
    alternates: {
      canonical: `${siteConfig.url}/articles`,
    },
  };
}

export default async function ArticlesPage({ searchParams }: PageProps) {
  const { q, category, source, sort, page } =
    await articlesParamsCache.parse(searchParams);

  const offset = (Math.max(1, page) - 1) * ARTICLES_PAGE_SIZE;

  const filters = new URLSearchParams();
  for (const [key, value] of Object.entries({ q, category, source, sort })) {
    // "latest" is the default sort, so page links omit it too.
    if (value && !(key === "sort" && value === "latest")) {
      filters.set(key, value);
    }
  }
  const firstPage = filters.size ? `/articles?${filters}` : "/articles";

  // Beyond safe integers the row range is no longer exact, so never query it.
  if (!Number.isSafeInteger(offset + ARTICLES_PAGE_SIZE - 1)) redirect(firstPage);

  // Parallel fetch: categories + sources + count for toolbar
  const [categories, sources, { articles, total }] = await Promise.all([
    getArticleCategories(),
    getArticleSources(),
    getArticlesWithCount({
      limit: ARTICLES_PAGE_SIZE,
      offset,
      category: category || undefined,
      source: source || undefined,
      search: q || undefined,
      sort: sort || undefined,
      excludeSource: "arxiv",
    }),
  ]);

  if (page > 1 && !articles.length) redirect(firstPage);

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "资讯", href: "/articles" },
        ]}
      />
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <SectionHeader
          as="h1"
          title="资讯"
          description="AI Agent Skills 生态的最新动态、教程和深度分析"
        />
        <div className="mt-6">
          <ArticlesToolbar
            categories={categories}
            sources={sources}
            totalCount={total}
          />
        </div>
        <Suspense
          key={`${q}-${category}-${source}-${sort}-${page}`}
          fallback={<ArticlesSkeleton />}
        >
          <ArticlesGrid
            q={q}
            category={category}
            source={source}
            sort={sort}
            page={page}
            excludeSource="arxiv"
          />
        </Suspense>
      </div>
    </>
  );
}
