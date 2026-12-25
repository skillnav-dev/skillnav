import { readSavedArticleBody } from "@/lib/article-body-cache.mjs";
import { throwReadError } from "./read-result";

const isSupabaseConfigured = () =>
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Markdown body of a published article (Chinese first), fetched on its own so
 * the page can server-render it. Returns null when missing, throws on failure.
 */
export async function getArticleBody(slug: string): Promise<string | null> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    const a = mockArticles.find((m) => m.slug === slug);
    return a?.contentZh || a?.content || null;
  }

  const saved = await readSavedArticleBody(slug);
  if (saved) return saved;

  const { createStaticClient } = await import("@/lib/supabase/static");
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from("articles")
    .select("content, content_zh")
    .eq("slug", slug)
    .eq("status", "published")
    .limit(1)
    .maybeSingle();

  // Do not let a failed read cache the page without its body.
  if (error) throwReadError("getArticleBody", error);
  if (!data) return null;
  const row = data as { content: string | null; content_zh: string | null };
  return row.content_zh || row.content || null;
}

export interface ArticleMarkdownSource {
  slug: string;
  title: string;
  summary: string;
  sourceUrl: string | null;
  isEditorial: boolean;
  publishedAt: string;
  body: string;
}

/** Fields needed for the plain Markdown mirror at /md/articles/[slug]. */
export async function getArticleMarkdownSource(
  slug: string,
): Promise<ArticleMarkdownSource | null> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    const a = mockArticles.find((m) => m.slug === slug);
    if (!a) return null;
    return {
      slug: a.slug,
      title: a.titleZh || a.title,
      summary: a.summaryZh || a.summary,
      sourceUrl: a.sourceUrl ?? null,
      isEditorial: a.contentTier === "editorial",
      publishedAt: a.publishedAt,
      body: a.contentZh || a.content,
    };
  }

  const { createStaticClient } = await import("@/lib/supabase/static");
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from("articles")
    .select(
      "slug, title, title_zh, summary, summary_zh, source_url, content_tier, published_at, content, content_zh",
    )
    .eq("slug", slug)
    .eq("status", "published")
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  const r = data as Record<string, string | null>;
  return {
    slug: r.slug ?? slug,
    title: r.title_zh || r.title || slug,
    summary: r.summary_zh || r.summary || "",
    sourceUrl: r.source_url,
    isEditorial: r.content_tier === "editorial",
    publishedAt: r.published_at ?? "",
    body: r.content_zh || r.content || "",
  };
}

/** Latest published articles, light columns only, for llms-full.txt. */
export async function getLlmsArticles(
  limit: number,
): Promise<
  { slug: string; title: string; summary: string; publishedAt: string }[]
> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    return mockArticles.slice(0, limit).map((a) => ({
      slug: a.slug,
      title: a.titleZh || a.title,
      summary: a.summaryZh || a.summary,
      publishedAt: a.publishedAt,
    }));
  }

  const { createStaticClient } = await import("@/lib/supabase/static");
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from("articles")
    .select("slug, title, title_zh, summary, summary_zh, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return (data as Record<string, string | null>[]).map((r) => ({
    slug: r.slug ?? "",
    title: r.title_zh || r.title || "",
    summary: r.summary_zh || r.summary || "",
    publishedAt: r.published_at ?? "",
  }));
}
