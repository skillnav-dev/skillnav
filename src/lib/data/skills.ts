import type { Skill } from "@/data/types";

const isSupabaseConfigured = () =>
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Filter to only published skills using the status column.
 * Replaces legacy excludeHidden() which used is_hidden.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function onlyPublished<T extends { eq: (...args: any[]) => any }>(query: T): T {
  return query.eq("status", "published");
}

/**
 * Get all skills, sorted by stars descending.
 */
export async function getSkills(options?: {
  limit?: number;
  offset?: number;
  category?: string;
  source?: string;
  search?: string;
  tab?: string;
  sort?: string;
}): Promise<Skill[]> {
  if (!isSupabaseConfigured()) {
    const { mockSkills } = await import("@/data/mock-skills");
    let results = [...mockSkills];
    if (options?.category) {
      results = results.filter((s) => s.category === options.category);
    }
    if (options?.search) {
      const q = options.search.toLowerCase();
      results = results.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.nameZh?.includes(q) ||
          s.description.toLowerCase().includes(q),
      );
    }
    const start = options?.offset ?? 0;
    if (options?.limit) {
      results = results.slice(start, start + options.limit);
    }
    return results;
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const { mapSkillRow } = await import("@/lib/supabase/mappers");
  const supabase = await createServerClient();

  const sortField = options?.sort === "latest" ? "created_at" : "stars";
  let query = supabase
    .from("skills")
    .select("*")
    .order(sortField, { ascending: false });

  query = onlyPublished(query);

  if (options?.category) query = query.eq("category", options.category);
  if (options?.source) query = query.eq("source", options.source);
  if (options?.tab === "featured") {
    query = query.eq("is_featured", true).in("quality_tier", ["A", "B"]);
  }
  if (options?.search) {
    query = query.or(
      `name.ilike.%${options.search}%,name_zh.ilike.%${options.search}%`,
    );
  }
  if (options?.limit) {
    const start = options.offset ?? 0;
    query = query.range(start, start + options.limit - 1);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(mapSkillRow);
}

/**
 * Get a single skill by slug.
 */
export async function getSkillBySlug(slug: string): Promise<Skill | null> {
  if (!isSupabaseConfigured()) {
    const { mockSkills } = await import("@/data/mock-skills");
    return mockSkills.find((s) => s.slug === slug) ?? null;
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const { mapSkillRow } = await import("@/lib/supabase/mappers");
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("skills")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .single();

  if (error) return null;
  return mapSkillRow(data);
}

/**
 * Get featured skills for homepage.
 */
export async function getFeaturedSkills(limit = 6): Promise<Skill[]> {
  if (!isSupabaseConfigured()) {
    const { mockSkills } = await import("@/data/mock-skills");
    return mockSkills.slice(0, limit);
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const { mapSkillRow } = await import("@/lib/supabase/mappers");
  const supabase = await createServerClient();

  let query = supabase
    .from("skills")
    .select("*")
    .eq("source", "curated")
    .order("stars", { ascending: false })
    .order("name", { ascending: true })
    .limit(limit);

  query = onlyPublished(query);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map(mapSkillRow);
}

/**
 * Get total skills count.
 */
export async function getSkillsCount(): Promise<number> {
  if (!isSupabaseConfigured()) {
    const { mockSkills } = await import("@/data/mock-skills");
    return mockSkills.length;
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const supabase = await createServerClient();

  let query = supabase
    .from("skills")
    .select("*", { count: "exact", head: true });

  query = onlyPublished(query);

  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

/** Most rows the repo index or a repo detail reads, to stay within the Worker's limits. */
const REPO_MAX_ROWS = 1000;

/** Characters GitHub allows; of these only "." is special in a regex. */
const REPO_PATTERN = /^[\w.-]+\/[\w.-]+$/;

/**
 * Regex for the GitHub URLs of exactly this repo, valid in both Postgres and JS.
 * Not LIKE: there "_" matches any character, and a leading "%" also matches
 * another repo's URL that contains this one in its path.
 */
function repoUrlPattern(repo: string): string {
  return `^(https?://)?(www\\.)?github\\.com/${repo.replaceAll(".", "\\.")}(/|$)`;
}

/**
 * Get skills with total count (for paginated listing).
 *
 * With `all` or `repo`, `offset` is ignored: matching rows are read from the
 * start in batches of `limit`, up to REPO_MAX_ROWS, and `skills.length < total`
 * means some were left out. `repo` ("owner/name") matches that repo exactly, so
 * similar repos take up neither the batches nor the total.
 */
export async function getSkillsWithCount(options?: {
  limit?: number;
  offset?: number;
  all?: boolean;
  repo?: string;
  category?: string;
  source?: string;
  search?: string;
  tab?: string;
  sort?: string;
}): Promise<{ skills: Skill[]; total: number }> {
  const repo = options?.repo;
  const readAll = options?.all || !!repo;
  if (repo && !REPO_PATTERN.test(repo)) return { skills: [], total: 0 };

  if (!isSupabaseConfigured()) {
    const { mockSkills } = await import("@/data/mock-skills");
    let results = [...mockSkills];
    if (repo) {
      const repoUrl = new RegExp(repoUrlPattern(repo));
      results = results.filter((s) => repoUrl.test(s.githubUrl ?? ""));
    }
    if (options?.category) {
      results = results.filter((s) => s.category === options.category);
    }
    if (options?.search) {
      const q = options.search.toLowerCase();
      results = results.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.nameZh?.includes(q) ||
          s.description.toLowerCase().includes(q),
      );
    }
    const total = results.length;
    const start = options?.offset ?? 0;
    if (options?.limit) {
      results = results.slice(start, start + options.limit);
    }
    return { skills: results, total };
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const { mapSkillRow } = await import("@/lib/supabase/mappers");
  const supabase = await createServerClient();

  const sortField = options?.sort === "latest" ? "created_at" : "stars";
  const buildQuery = (start: number, limit?: number) => {
    let query = supabase
      .from("skills")
      .select("*", { count: "exact" })
      .order(sortField, { ascending: false });

    query = onlyPublished(query);

    // Stars tie within a repo; a unique column keeps batches from overlapping.
    if (readAll) query = query.order("id", { ascending: true });
    if (repo) query = query.filter("github_url", "match", repoUrlPattern(repo));
    if (options?.category) query = query.eq("category", options.category);
    if (options?.source) query = query.eq("source", options.source);
    if (options?.tab === "featured") {
      query = query.eq("is_featured", true).in("quality_tier", ["A", "B"]);
    }
    if (options?.search) {
      query = query.or(
        `name.ilike.%${options.search}%,name_zh.ilike.%${options.search}%`,
      );
    }
    if (limit) query = query.range(start, start + limit - 1);
    return query;
  };

  if (readAll) {
    const batchSize = options?.limit ?? 500;
    // Keyed by id: a row added between two batches makes the next repeat a row.
    const skills = new Map<string, Skill>();
    let read = 0;
    let total = 0;
    while (read < REPO_MAX_ROWS) {
      const size = Math.min(batchSize, REPO_MAX_ROWS - read);
      const { data, count, error } = await buildQuery(read, size);
      // Rows were removed between two batches: everything left has been read.
      if (error?.code === "PGRST103" && read > 0) {
        total = skills.size;
        break;
      }
      if (error) throw error;
      for (const row of data ?? []) {
        const skill = mapSkillRow(row);
        skills.set(skill.id, skill);
      }
      // Advance by what came back: the server may cap a batch below `size`.
      read += data?.length ?? 0;
      total = count ?? skills.size;
      if (!data?.length || read >= total) break;
    }
    return { skills: [...skills.values()], total };
  }

  const { data, count, error } = await buildQuery(
    options?.offset ?? 0,
    options?.limit,
  );
  // PostgREST returns 416 when a formerly valid page is past the last row.
  if (error?.code === "PGRST103" && (options?.offset ?? 0) > 0 && options?.limit) {
    return { skills: [], total: 0 };
  }
  if (error) throw error;
  return {
    skills: (data ?? []).map(mapSkillRow),
    total: count ?? 0,
  };
}

/**
 * Get distinct skill categories.
 */
export async function getSkillCategories(): Promise<string[]> {
  if (!isSupabaseConfigured()) {
    const { mockSkills } = await import("@/data/mock-skills");
    return [...new Set(mockSkills.map((s) => s.category))].sort();
  }

  const { createServerClient } = await import("@/lib/supabase/server");
  const supabase = await createServerClient();

  let query = supabase.from("skills").select("category");

  query = onlyPublished(query);

  const { data, error } = (await query) as {
    data: { category: string }[] | null;
    error: unknown;
  };
  if (error) throw error;
  return [
    ...new Set((data ?? []).map((r) => r.category).filter(Boolean)),
  ].sort();
}

/**
 * Get distinct platform values from visible skills.
 */
export async function getSkillPlatforms(): Promise<string[]> {
  if (!isSupabaseConfigured()) return ["claude"];

  const { createServerClient } = await import("@/lib/supabase/server");
  const supabase = await createServerClient();

  let query = supabase.from("skills").select("platform");
  query = onlyPublished(query);

  const { data, error } = (await query) as {
    data: { platform: string[] }[] | null;
    error: unknown;
  };
  if (error) throw error;

  const platforms = new Set<string>();
  for (const row of data ?? []) {
    for (const p of row.platform ?? []) {
      if (p) platforms.add(p);
    }
  }
  return [...platforms].sort();
}

/**
 * Get distinct repo_source values from visible skills.
 */
export async function getSkillRepoSources(): Promise<string[]> {
  if (!isSupabaseConfigured()) return [];

  const { createServerClient } = await import("@/lib/supabase/server");
  const supabase = await createServerClient();

  let query = supabase.from("skills").select("repo_source");
  query = onlyPublished(query);

  const { data, error } = (await query) as {
    data: { repo_source: string | null }[] | null;
    error: unknown;
  };
  if (error) throw error;

  return [
    ...new Set(
      (data ?? []).map((r) => r.repo_source).filter(Boolean) as string[],
    ),
  ].sort();
}

/**
 * Get all skill slugs (for generateStaticParams).
 */
export async function getAllSkillSlugs(): Promise<string[]> {
  if (!isSupabaseConfigured()) {
    const { mockSkills } = await import("@/data/mock-skills");
    return mockSkills.map((s) => s.slug);
  }

  const { createStaticClient } = await import("@/lib/supabase/static");
  const supabase = createStaticClient();

  let query = supabase.from("skills").select("slug");

  query = onlyPublished(query);

  const { data, error } = (await query) as {
    data: { slug: string }[] | null;
    error: unknown;
  };

  if (error) throw error;
  return (data ?? []).map((r) => r.slug);
}

/**
 * Get curated skill slugs with updated_at for sitemap.
 * Only includes curated (non-ClawHub) skills to keep sitemap lean.
 */
export async function getSitemapSkills(): Promise<
  { slug: string; updatedAt: string }[]
> {
  if (!isSupabaseConfigured()) {
    const { mockSkills } = await import("@/data/mock-skills");
    return mockSkills.map((s) => ({ slug: s.slug, updatedAt: s.createdAt }));
  }

  const { createStaticClient } = await import("@/lib/supabase/static");
  const supabase = createStaticClient();

  const { data, error } = (await supabase
    .from("skills")
    .select("slug, updated_at")
    .eq("source", "curated")
    .eq("status", "published")) as {
    data: { slug: string; updated_at: string }[] | null;
    error: unknown;
  };

  if (error) throw error;
  return (data ?? []).map((r) => ({
    slug: r.slug,
    updatedAt: r.updated_at,
  }));
}
