const isSupabaseConfigured = () =>
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Public daily brief dates for the sitemap (same filter as the /daily list).
 */
export async function getSitemapDailies(): Promise<{ date: string }[]> {
  if (!isSupabaseConfigured()) return [];

  const { createStaticClient } = await import("@/lib/supabase/static");
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from("daily_briefs" as "skills")
    .select("brief_date" as "slug")
    .in("status" as "slug", ["approved", "published"])
    .order("brief_date" as "created_at", { ascending: false })
    .limit(500);

  if (error || !data) return [];
  return (data as unknown as { brief_date: string }[]).map((r) => ({ date: r.brief_date }));
}
