import type { Article } from "@/data/types";
import type { ArticleRow } from "@/lib/supabase/types";

const isSupabaseConfigured = () =>
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Get all articles, sorted by published date descending.
 */
export async function getArticles(options?: {
  limit?: number;
  offset?: number;
  category?: string;
}): Promise<Article[]> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    let results = [...mockArticles];
    if (options?.category) {
      results = results.filter((a) => a.category === options.category);
    }
    const start = options?.offset ?? 0;
    if (options?.limit) {
      results = results.slice(start, start + options.limit);
    }
    return results;
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const { mapArticleRow } = await import("@/lib/supabase/mappers");
  const supabase = await createServerClient();

  let query = supabase
    .from("articles")
    .select("*")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  if (options?.category) query = query.eq("article_type", options.category);
  if (options?.limit) {
    const start = options.offset ?? 0;
    query = query.range(start, start + options.limit - 1);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(mapArticleRow);
}

/**
 * Get a single article by slug.
 */
export async function getArticleBySlug(slug: string): Promise<Article | null> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return mockArticles.find((a) => a.slug === slug) ?? null;
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const { mapArticleRow } = await import("@/lib/supabase/mappers");
  const supabase = await createServerClient();

  // Select without content/content_zh to reduce CF Worker memory pressure.
  // Long articles load content client-side via Supabase REST API.
  const LIGHT_COLS =
    "id, slug, title, title_zh, summary, summary_zh, intro_zh, source, source_url, cover_image, reading_time, article_type, status, relevance_score, content_tier, series, series_number, published_at, created_at" as const;
  const { data, error } = await supabase
    .from("articles")
    .select(LIGHT_COLS)
    .eq("slug", slug)
    .eq("status", "published")
    .single();

  if (error || !data) return null;
  // Map with empty content — client-side fetch fills it for long articles
  const row = data as Record<string, unknown>;
  return mapArticleRow({
    ...row,
    content: null,
    content_zh: null,
  } as ArticleRow);
}

/**
 * Check if a slug exists with non-published status (hidden/draft).
 * Used to distinguish "redirect" from "404" for SEO.
 */
export async function isArticleSlugHidden(slug: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  const { createServerClient } = await import("@/lib/supabase/server");
  const supabase = await createServerClient();

  const { count } = await supabase
    .from("articles")
    .select("id", { count: "exact", head: true })
    .eq("slug", slug)
    .neq("status", "published");

  return (count ?? 0) > 0;
}

/**
 * Get latest articles for homepage.
 */
export async function getLatestArticles(limit = 3): Promise<Article[]> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return mockArticles.slice(0, limit);
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const { mapArticleRow } = await import("@/lib/supabase/mappers");
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []).map(mapArticleRow);
}

/**
 * Get total published articles count.
 */
export async function getArticlesCount(): Promise<number> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return mockArticles.length;
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const supabase = await createServerClient();

  const { count, error } = await supabase
    .from("articles")
    .select("*", { count: "exact", head: true })
    .eq("status", "published");

  if (error) throw error;
  return count ?? 0;
}

/**
 * Get articles with total count (for paginated listing).
 */
export async function getArticlesWithCount(options?: {
  limit?: number;
  offset?: number;
  category?: string;
  source?: string;
  excludeSource?: string;
  search?: string;
  sort?: string;
  contentTier?: string;
}): Promise<{ articles: Article[]; total: number }> {
  const ascending = options?.sort === "oldest";

  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    let results = [...mockArticles];
    if (options?.category) {
      results = results.filter((a) => a.category === options.category);
    }
    if (options?.source) {
      results = results.filter((a) => a.source === options.source);
    }
    if (options?.excludeSource) {
      results = results.filter((a) => a.source !== options.excludeSource);
    }
    if (options?.contentTier) {
      results = results.filter((a) => a.contentTier === options.contentTier);
    }
    if (options?.search) {
      const q = options.search.toLowerCase();
      results = results.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.titleZh?.includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.summaryZh?.includes(q),
      );
    }
    if (ascending) results.reverse();
    const total = results.length;
    const start = options?.offset ?? 0;
    if (options?.limit) {
      results = results.slice(start, start + options.limit);
    }
    return { articles: results, total };
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const { mapArticleRow } = await import("@/lib/supabase/mappers");
  const supabase = await createServerClient();

  let query = supabase
    .from("articles")
    .select("*", { count: "exact" })
    .eq("status", "published")
    .order("published_at", { ascending });

  if (options?.category) query = query.eq("article_type", options.category);
  if (options?.source) query = query.eq("source", options.source);
  if (options?.excludeSource)
    query = query.neq("source", options.excludeSource);
  if (options?.contentTier)
    query = query.eq("content_tier", options.contentTier);
  if (options?.search) {
    query = query.or(
      `title.ilike.%${options.search}%,title_zh.ilike.%${options.search}%`,
    );
  }
  if (options?.limit) {
    const start = options.offset ?? 0;
    query = query.range(start, start + options.limit - 1);
  }

  const { data, count, error } = await query;
  // PostgREST returns 416 when a formerly valid page is past the last row.
  if (error?.code === "PGRST103" && (options?.offset ?? 0) > 0 && options?.limit) {
    return { articles: [], total: 0 };
  }
  if (error) throw error;
  return {
    articles: (data ?? []).map(mapArticleRow),
    total: count ?? 0,
  };
}

/**
 * Get papers (source='arxiv') with total count for paginated listing.
 */
export async function getPapersWithCount(options?: {
  limit?: number;
  offset?: number;
}): Promise<{ articles: Article[]; total: number }> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    const results = mockArticles.filter((a) => a.source === "arxiv");
    const total = results.length;
    const start = options?.offset ?? 0;
    const sliced = options?.limit
      ? results.slice(start, start + options.limit)
      : results;
    return { articles: sliced, total };
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const { mapArticleRow } = await import("@/lib/supabase/mappers");
  const supabase = await createServerClient();

  let query = supabase
    .from("articles")
    .select("*", { count: "exact" })
    .eq("status", "published")
    .eq("source", "arxiv")
    .order("published_at", { ascending: false });

  if (options?.limit) {
    const start = options.offset ?? 0;
    query = query.range(start, start + options.limit - 1);
  }

  const { data, count, error } = await query;
  // PostgREST returns 416 when a formerly valid page is past the last row.
  if (error?.code === "PGRST103" && (options?.offset ?? 0) > 0 && options?.limit) {
    return { articles: [], total: 0 };
  }
  if (error) throw error;
  return {
    articles: (data ?? []).map(mapArticleRow),
    total: count ?? 0,
  };
}

/**
 * Get editorial (non-translated) articles.
 */
export async function getEditorialArticles(limit = 10): Promise<Article[]> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return mockArticles
      .filter((a) => a.contentTier === "editorial")
      .slice(0, limit);
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const { mapArticleRow } = await import("@/lib/supabase/mappers");
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .eq("status", "published")
    .eq("content_tier", "editorial")
    .order("published_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []).map(mapArticleRow);
}

/**
 * Get weekly newsletter articles, ordered by series number.
 */
export async function getWeeklyArticles(limit = 10): Promise<Article[]> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return mockArticles
      .filter((a) => a.series === "weekly")
      .sort((a, b) => (b.seriesNumber ?? 0) - (a.seriesNumber ?? 0))
      .slice(0, limit);
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const { mapArticleRow } = await import("@/lib/supabase/mappers");
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .eq("status", "published")
    .eq("series", "weekly")
    .order("series_number", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []).map(mapArticleRow);
}

/**
 * Get a single weekly article by slug.
 */
export async function getWeeklyBySlug(slug: string): Promise<Article | null> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return (
      mockArticles.find((a) => a.slug === slug && a.series === "weekly") ?? null
    );
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const { mapArticleRow } = await import("@/lib/supabase/mappers");
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .eq("slug", slug)
    .eq("series", "weekly")
    .eq("status", "published")
    .single();

  if (error) return null;
  return mapArticleRow(data);
}

/**
 * Get distinct article sources for filter UI.
 */
export async function getArticleSources(): Promise<string[]> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return [
      ...new Set(mockArticles.map((a) => a.source).filter(Boolean) as string[]),
    ].sort();
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const supabase = await createServerClient();

  const { data, error } = (await supabase
    .from("articles")
    .select("source")
    .eq("status", "published")) as {
    data: { source: string }[] | null;
    error: unknown;
  };
  if (error) throw error;
  return [...new Set((data ?? []).map((r) => r.source).filter(Boolean))].sort();
}

/**
 * Get distinct article categories.
 */
export async function getArticleCategories(): Promise<string[]> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return [...new Set(mockArticles.map((a) => a.category))].sort();
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const supabase = await createServerClient();

  const { data, error } = (await supabase
    .from("articles")
    .select("article_type")
    .eq("status", "published")) as {
    data: { article_type: string }[] | null;
    error: unknown;
  };
  if (error) throw error;
  return [
    ...new Set((data ?? []).map((r) => r.article_type).filter(Boolean)),
  ].sort();
}

/**
 * Get all article slugs (for generateStaticParams).
 */
export async function getAllArticleSlugs(): Promise<string[]> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return mockArticles.map((a) => a.slug);
  }

  const { createStaticClient } = await import("@/lib/supabase/static");
  const supabase = createStaticClient();

  const { data, error } = (await supabase
    .from("articles")
    .select("slug")
    .eq("status", "published")) as {
    data: { slug: string }[] | null;
    error: unknown;
  };

  if (error) throw error;
  return (data ?? []).map((r) => r.slug);
}

/**
 * Get other articles in the same series (for series navigation).
 * Returns all series articles ordered by series_number, excluding the current one.
 */
export async function getSeriesArticles(
  series: string,
  excludeId: string,
): Promise<Article[]> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return mockArticles
      .filter((a) => a.series === series && a.id !== excludeId)
      .sort((a, b) => (a.seriesNumber ?? 0) - (b.seriesNumber ?? 0));
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const { mapArticleRow } = await import("@/lib/supabase/mappers");
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .eq("status", "published")
    .eq("series", series)
    .neq("id", excludeId)
    .order("series_number", { ascending: true });

  if (error) throw error;
  return (data ?? []).map(mapArticleRow);
}

/**
 * Get all articles in a series, ordered by series_number ascending.
 * Used by the guides landing page to render the full TOC.
 */
export async function getAllSeriesArticles(series: string): Promise<Article[]> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return mockArticles
      .filter((a) => a.series === series)
      .sort((a, b) => (a.seriesNumber ?? 0) - (b.seriesNumber ?? 0));
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const { mapArticleRow } = await import("@/lib/supabase/mappers");
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .eq("status", "published")
    .eq("series", series)
    .order("series_number", { ascending: true });

  if (error) throw error;
  return (data ?? []).map(mapArticleRow);
}

/**
 * Get all weekly slugs (for generateStaticParams).
 */
export async function getAllWeeklySlugs(): Promise<string[]> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return mockArticles.filter((a) => a.series === "weekly").map((a) => a.slug);
  }

  const { createStaticClient } = await import("@/lib/supabase/static");
  const supabase = createStaticClient();

  const { data, error } = (await supabase
    .from("articles")
    .select("slug")
    .eq("status", "published")
    .eq("series", "weekly")
    .order("series_number", { ascending: false })) as {
    data: { slug: string }[] | null;
    error: unknown;
  };

  if (error) throw error;
  return (data ?? []).map((r) => r.slug);
}

/**
 * Get weekly article slugs with published_at for sitemap.
 */
export async function getSitemapWeeklies(): Promise<
  { slug: string; updatedAt: string }[]
> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return mockArticles
      .filter((a) => a.series === "weekly")
      .map((a) => ({ slug: a.slug, updatedAt: a.publishedAt }));
  }

  const { createStaticClient } = await import("@/lib/supabase/static");
  const supabase = createStaticClient();

  const { data, error } = (await supabase
    .from("articles")
    .select("slug, published_at")
    .eq("status", "published")
    .eq("series", "weekly")) as {
    data: { slug: string; published_at: string }[] | null;
    error: unknown;
  };

  if (error) throw error;
  return (data ?? []).map((r) => ({
    slug: r.slug,
    updatedAt: r.published_at,
  }));
}

/**
 * Get published article slugs with updated_at for sitemap.
 */
export async function getSitemapArticles(): Promise<
  { slug: string; updatedAt: string }[]
> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return mockArticles.map((a) => ({
      slug: a.slug,
      updatedAt: a.publishedAt,
    }));
  }

  const { createStaticClient } = await import("@/lib/supabase/static");
  const supabase = createStaticClient();

  // Page by primary key so the API row cap cannot truncate the sitemap.
  const entries: { slug: string; updatedAt: string }[] = [];
  let cursor: string | undefined;
  for (;;) {
    let query = supabase
      .from("articles")
      .select("id, slug, published_at, created_at")
      .eq("status", "published")
      .order("id", { ascending: true })
      .limit(500);
    if (cursor) query = query.gt("id", cursor);

    const { data, error } = (await query) as {
      data: Pick<ArticleRow, "id" | "slug" | "published_at" | "created_at">[] | null;
      error: unknown;
    };
    if (error) throw error;
    if (!data?.length) return entries;

    for (const article of data) {
      entries.push({
        slug: article.slug,
        updatedAt: article.published_at ?? article.created_at,
      });
    }
    cursor = data[data.length - 1].id;
  }
}
