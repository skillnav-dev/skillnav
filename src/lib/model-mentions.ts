import { getModelCatalog, type CatalogModel } from "@/data/model-catalog";

/**
 * Finds catalog models named in article titles. Matching is strict: an alias
 * must carry a version number, must not be shared by two models, and must sit
 * on token boundaries, so "GPT-6" never matches "GPT-6.2".
 */

/** Lowercase, split letter/digit runs, collapse separators: "Qwen4-Max" → "qwen 4 max". */
export function normalizeMentionText(text: string): string {
  return text
    .toLowerCase()
    .replace(/([a-z])(\d)/g, "$1 $2")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/[\s\-_/·（）()]+/g, " ")
    .trim();
}

/** Full model name, and the name without a trailing snapshot date ("DeepSeek V4.1 Flash 1017"). */
function aliasesFor(model: CatalogModel): { exact: string; undated: string | null } {
  const exact = normalizeMentionText(model.name);
  const undated = exact.replace(/ \d{4}$/, "");
  return { exact, undated: undated !== exact ? undated : null };
}

// Only versioned names are specific enough to link.
const isSpecific = (alias: string) => /\d/.test(alias) && alias.length >= 4;

let aliasIndex: { alias: string; slug: string }[] | null = null;

function uniqueOwners(pairs: [string, string][]): Map<string, string> {
  const owners = new Map<string, Set<string>>();
  for (const [alias, slug] of pairs) {
    if (!owners.has(alias)) owners.set(alias, new Set());
    owners.get(alias)!.add(slug);
  }
  return new Map([...owners].filter(([, s]) => s.size === 1).map(([a, s]) => [a, [...s][0]]));
}

function getAliasIndex(): { alias: string; slug: string }[] {
  if (aliasIndex) return aliasIndex;
  const models = getModelCatalog().map((m) => ({ slug: m.slug, ...aliasesFor(m) }));
  // Exact names win; an undated alias only counts when no model is called exactly that.
  const exact = uniqueOwners(models.map((m) => [m.exact, m.slug]));
  const exactNames = new Set(models.map((m) => m.exact));
  const undated = uniqueOwners(
    models.filter((m) => m.undated && !exactNames.has(m.undated)).map((m) => [m.undated!, m.slug]),
  );
  aliasIndex = [...exact, ...undated]
    .filter(([alias]) => isSpecific(alias))
    .map(([alias, slug]) => ({ alias, slug }))
    .sort((a, b) => b.alias.length - a.alias.length);
  return aliasIndex;
}

function isBoundary(text: string, start: number, end: number): boolean {
  const before = start === 0 ? "" : text[start - 1];
  const after = text.slice(end, end + 2);
  if (before && /[a-z0-9.]/.test(before)) return false;
  if (/^[a-z0-9]/.test(after)) return false;
  if (/^\.\d/.test(after)) return false;
  return true;
}

/** Slugs of models mentioned in `text`, longest alias wins on overlaps. */
export function findModelMentions(text: string): string[] {
  const norm = normalizeMentionText(text);
  const taken: [number, number][] = [];
  const found: string[] = [];
  for (const { alias, slug } of getAliasIndex()) {
    let from = 0;
    while (from <= norm.length) {
      const i = norm.indexOf(alias, from);
      if (i === -1) break;
      const end = i + alias.length;
      from = i + 1;
      if (!isBoundary(norm, i, end)) continue;
      if (taken.some(([s, e]) => i < e && end > s)) continue;
      taken.push([i, end]);
      if (!found.includes(slug)) found.push(slug);
    }
  }
  return found;
}

export interface MentionArticle {
  slug: string;
  title: string;
  publishedAt: string | null;
}

const RELATED_LIMIT = 5;
let articleIndex: Promise<Map<string, MentionArticle[]>> | null = null;

async function buildArticleIndex(): Promise<Map<string, MentionArticle[]>> {
  const index = new Map<string, MentionArticle[]>();
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return index;

  const { createStaticClient } = await import("@/lib/supabase/static");
  const { data, error } = await createStaticClient()
    .from("articles")
    .select("slug, title, title_zh, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(1000);
  if (error || !data) return index;

  for (const row of data as { slug: string; title: string; title_zh: string | null; published_at: string | null }[]) {
    const article = { slug: row.slug, title: row.title_zh || row.title, publishedAt: row.published_at };
    for (const slug of findModelMentions(`${row.title_zh ?? ""} | ${row.title}`)) {
      const list = index.get(slug) ?? [];
      if (list.length < RELATED_LIMIT) list.push(article);
      index.set(slug, list);
    }
  }
  return index;
}

/** Newest articles (max 5) whose title names this model; one Supabase query per worker. */
export async function getArticlesMentioningModel(modelSlug: string): Promise<MentionArticle[]> {
  articleIndex ??= buildArticleIndex().catch(() => new Map());
  return (await articleIndex).get(modelSlug) ?? [];
}
