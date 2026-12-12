const isSupabaseConfigured = () =>
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Markdown body of a published article (Chinese first), fetched on its own so
 * the page can server-render it. Returns null when missing.
 */
export async function getArticleBody(slug: string): Promise<string | null> {
  if (!isSupabaseConfigured()) {
    const { mockArticles } = await import("@/data/mock-articles");
    const a = mockArticles.find((m) => m.slug === slug);
    return a?.contentZh || a?.content || null;
  }

  const { createStaticClient } = await import("@/lib/supabase/static");
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from("articles")
    .select("content, content_zh")
    .eq("slug", slug)
    .eq("status", "published")
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  const row = data as { content: string | null; content_zh: string | null };
  return row.content_zh || row.content || null;
}
