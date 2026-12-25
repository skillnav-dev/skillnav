import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import { SectionHeader } from "@/components/shared/section-header";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { siteConfig } from "@/lib/constants";
import { listCanonical } from "@/lib/list-canonical";
import { SkillsToolbar } from "@/components/skills/skills-toolbar";
import { SkillsGrid } from "@/components/skills/skills-grid";
import {
  SkillsRepoIndex,
  SkillsRepoDetail,
} from "@/components/skills/skills-repo-grid";
import { SkillsSkeleton } from "@/components/skills/skills-skeleton";
import { getSkillCategories, getSkillsWithCount } from "@/lib/data";
import { loadSkillsParams, PAGE_SIZE } from "@/lib/skills-search-params";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const { q, category, tab, sort, repo, page } =
    await loadSkillsParams(searchParams);
  const parts = ["Skills 导航"];
  if (tab === "featured") parts.push("精选");
  if (category) parts.push(category);
  if (q) parts.push(`「${q}」`);
  if (page > 1) parts.push(`第 ${page} 页`);

  const title = parts.join(" - ");
  // Without a tab the page shows the repository index, which has no pages.
  const canonical = listCanonical("/skills", {
    page: tab ? page : 1,
    filters: { q, category, sort, repo },
    kept: { tab },
  });
  const isFirstPage = canonical === `${siteConfig.url}/skills`;
  const description =
    "浏览和发现最好用的 AI Agent Skills，支持 Claude Code、Codex 等多平台。";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${siteConfig.url}/skills`,
    },
    alternates: {
      canonical,
      // Later pages have no counterpart in the other language.
      ...(isFirstPage && {
        languages: {
          "zh-CN": `${siteConfig.url}/skills`,
          en: `${siteConfig.url}/en/skills`,
        },
      }),
    },
  };
}

export default async function SkillsPage({ searchParams }: PageProps) {
  const { q, category, tab, sort, repo, page } =
    await loadSkillsParams(searchParams);

  // Determine view mode:
  // - repo param set → show skills in that repo
  // - tab set (featured/latest) or search active → flat grid
  // - default → repo index (cards)
  const isRepoDetail = !!repo;
  const isFlatView = !!tab || !!q || !!category || !!sort;

  // Only fetch categories + count for flat view
  const [categories, countResult] = await Promise.all([
    getSkillCategories(),
    isFlatView || isRepoDetail
      ? getSkillsWithCount({
          limit: PAGE_SIZE,
          offset: isRepoDetail ? 0 : (Math.max(1, page) - 1) * PAGE_SIZE,
          category: category || undefined,
          search: q || undefined,
          tab: tab || undefined,
          sort: sort || undefined,
        })
      : Promise.resolve({ skills: [], total: 0 }),
  ]);

  if (isFlatView && !isRepoDetail && page > 1 && !countResult.skills.length) {
    const filters = new URLSearchParams();
    for (const [key, value] of Object.entries({ q, category, tab, sort })) {
      if (value) filters.set(key, value);
    }
    redirect(filters.size ? `/skills?${filters}` : "/skills");
  }

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "Skills", href: "/skills" },
        ]}
      />
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <SectionHeader
          as="h1"
          title="Skills 导航"
          description="浏览和发现最好用的 AI Agent Skills，按 GitHub 仓库分类展示"
        />
        <div className="mt-6">
          <SkillsToolbar
            categories={categories}
            totalCount={countResult.total}
            isRepoView={!isFlatView && !isRepoDetail}
          />
        </div>
        <Suspense
          key={`${q}-${category}-${tab}-${sort}-${repo}-${page}`}
          fallback={<SkillsSkeleton />}
        >
          {isRepoDetail ? (
            <SkillsRepoDetail repo={repo} q={q} category={category} />
          ) : isFlatView ? (
            <SkillsGrid
              result={countResult}
              q={q}
              category={category}
              tab={tab}
              sort={sort}
              page={page}
            />
          ) : (
            <SkillsRepoIndex />
          )}
        </Suspense>
      </div>
    </>
  );
}
