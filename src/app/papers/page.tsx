import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { createLoader, parseAsInteger } from "nuqs/server";
import { SectionHeader } from "@/components/shared/section-header";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { siteConfig } from "@/lib/constants";
import { ArticleCard } from "@/components/articles/article-card";
import { ArticlesPagination } from "@/components/articles/articles-pagination";
import type { Article } from "@/data/types";
import { getPapersWithCount } from "@/lib/data/articles";

const PAGE_SIZE = 12;
const loadPapersParams = createLoader({ page: parseAsInteger.withDefault(1) });

export const metadata: Metadata = {
  title: "论文",
  description:
    "AI 前沿论文中文翻译与导读，覆盖智能体、多模态、具身智能等方向。",
  openGraph: {
    title: "论文",
    description: "AI 前沿论文中文翻译与导读",
    url: `${siteConfig.url}/papers`,
  },
  alternates: {
    canonical: `${siteConfig.url}/papers`,
  },
};

export const revalidate = 300; // ISR: 5 min

interface PapersListProps {
  articles: Article[];
  total: number;
  page: number;
}

function PapersList({ articles, total, page }: PapersListProps) {
  const totalPages = Math.ceil(total / PAGE_SIZE);

  if (articles.length === 0) {
    return (
      <div className="rounded-lg border border-border/40 bg-muted/30 p-12 text-center">
        <p className="text-muted-foreground">暂无论文</p>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {articles.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>
      {totalPages > 1 && (
        <div className="mt-8">
          <ArticlesPagination
            currentPage={page}
            totalPages={totalPages}
            buildPageUrl={(p) => (p > 1 ? `/papers?page=${p}` : "/papers")}
          />
        </div>
      )}
    </div>
  );
}

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function PapersPage({ searchParams }: PageProps) {
  const params = await loadPapersParams(searchParams);
  const page = Math.max(1, params.page);
  const offset = (page - 1) * PAGE_SIZE;

  // Beyond safe integers the row range is no longer exact, so never query it.
  if (!Number.isSafeInteger(offset + PAGE_SIZE - 1)) redirect("/papers");

  // Fetch before streaming starts, so a stale page gets a real HTTP redirect.
  const { articles, total } = await getPapersWithCount({
    limit: PAGE_SIZE,
    offset,
  });
  if (page > 1 && !articles.length) redirect("/papers");

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "论文", href: "/papers" },
        ]}
      />
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <SectionHeader
          as="h1"
          title="论文"
          description="AI 前沿论文中文翻译与导读，覆盖智能体、多模态、具身智能等方向"
        />
        <PapersList articles={articles} total={total} page={page} />
      </div>
    </>
  );
}
