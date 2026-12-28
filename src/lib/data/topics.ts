import { TOPICS, getTopicConfig, type TopicConfig } from "@/data/topics";
import { LEGACY_SKILL_SLUG_LIST } from "@/data/legacy-skill-slugs";
import modelsPricingData from "@/data/models-pricing.json";
import { getFreeTokenItems, type FreeTokenItem } from "@/data/free-tokens";
import type { ModelPricingItem } from "@/components/models/models-workbench";

const isSupabaseConfigured = () =>
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export interface TopicArticleItem {
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
  articleType: string;
}

export interface TopicSkillItem {
  slug: string;
  name: string;
  description: string;
  stars: number;
  category: string;
}

export interface TopicMcpItem {
  slug: string;
  name: string;
  description: string;
  stars: number;
  category: string;
}

export interface TopicIndexEntry {
  config: TopicConfig;
  recent30dArticles: number;
  totalArticles: number;
  skillsCount: number;
  mcpCount: number;
  modelsCount: number;
  freeTokensCount: number;
  latestArticle: TopicArticleItem | null;
  /** Newest publish date among the topic's articles; null when there is none */
  latestArticleAt: string | null;
}

export interface TopicDetailData {
  config: TopicConfig;
  recent30dArticles: number;
  totalArticles: number;
  articles: TopicArticleItem[];
  skills: TopicSkillItem[];
  mcpServers: TopicMcpItem[];
  models: ModelPricingItem[];
  freeTokens: FreeTokenItem[];
  modelsUpdatedAt: string;
  lastModified: string;
}

function matchesKeywords(text: string, keywords: string[]): boolean {
  const lower = text.toLowerCase();
  return keywords.some((kw) => lower.includes(kw.toLowerCase()));
}

async function loadRawEntities(): Promise<{
  articles: TopicArticleItem[];
  skills: TopicSkillItem[];
  mcpServers: TopicMcpItem[];
}> {
  if (!isSupabaseConfigured()) {
    return { articles: [], skills: [], mcpServers: [] };
  }

  const { createStaticClient } = await import("@/lib/supabase/static");
  const supabase = createStaticClient();

  const [articlesRes, skillsRes, mcpRes] = await Promise.all([
    supabase
      .from("articles")
      .select("slug, title, title_zh, summary_zh, published_at, article_type")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(600),
    supabase
      .from("skills")
      .select("slug, name, name_zh, description, description_zh, stars, category, status")
      .not("slug", "in", LEGACY_SKILL_SLUG_LIST)
      .order("stars", { ascending: false })
      .limit(300),
    supabase
      .from("mcp_servers")
      .select("slug, name, description, description_zh, stars, category, status")
      .order("stars", { ascending: false })
      .limit(200),
  ]);

  interface RawArticleRow {
    slug: string;
    title: string;
    title_zh?: string | null;
    summary_zh?: string | null;
    published_at?: string | null;
    article_type?: string | null;
  }

  interface RawSkillRow {
    slug: string;
    name: string;
    name_zh?: string | null;
    description?: string | null;
    description_zh?: string | null;
    stars?: number | null;
    category?: string | null;
    status?: string | null;
  }

  interface RawMcpRow {
    slug: string;
    name: string;
    description?: string | null;
    description_zh?: string | null;
    stars?: number | null;
    category?: string | null;
    status?: string | null;
  }

  const articles: TopicArticleItem[] = (
    (articlesRes.data ?? []) as unknown as RawArticleRow[]
  ).map((a) => ({
    slug: a.slug,
    title: a.title_zh || a.title,
    summary: a.summary_zh || "",
    publishedAt: a.published_at || "",
    articleType: a.article_type || "analysis",
  }));

  const skills: TopicSkillItem[] = (
    (skillsRes.data ?? []) as unknown as RawSkillRow[]
  )
    .filter((s) => !s.status || s.status === "published" || s.status === "active")
    .map((s) => ({
      slug: s.slug,
      name: s.name_zh || s.name,
      description: s.description_zh || s.description || "",
      stars: Number(s.stars) || 0,
      category: s.category || "",
    }));

  const mcpServers: TopicMcpItem[] = (
    (mcpRes.data ?? []) as unknown as RawMcpRow[]
  )
    .filter((m) => !m.status || m.status === "published" || m.status === "active")
    .map((m) => ({
      slug: m.slug,
      name: m.name,
      description: m.description_zh || m.description || "",
      stars: Number(m.stars) || 0,
      category: m.category || "",
    }));

  return { articles, skills, mcpServers };
}

function filterModelsForTopic(topic: TopicConfig): ModelPricingItem[] {
  const allModels = (modelsPricingData.models ?? []) as ModelPricingItem[];
  if (topic.modelProviders.length === 0) return [];
  return allModels.filter((m) => !("requestUsd" in m) && topic.modelProviders.includes(m.provider));
}

function filterFreeTokensForTopic(topic: TopicConfig): FreeTokenItem[] {
  if (topic.freeTokenIds.length === 0) return [];
  const all = getFreeTokenItems();
  const byId = new Map(all.map((item) => [item.id, item]));
  return topic.freeTokenIds
    .map((id) => byId.get(id))
    .filter((x): x is FreeTokenItem => Boolean(x));
}

function filterArticlesForTopic(
  articles: TopicArticleItem[],
  keywords: string[]
): TopicArticleItem[] {
  // Prioritize strict title matches so topic hubs never surface unrelated articles
  // that only mention a keyword in passing inside their summary.
  const titleHits = articles.filter((a) => matchesKeywords(a.title, keywords));
  if (titleHits.length >= 6) return titleHits;

  const hitSlugs = new Set(titleHits.map((a) => a.slug));
  const summaryHits = articles.filter(
    (a) => !hitSlugs.has(a.slug) && matchesKeywords(`${a.summary} ${a.slug}`, keywords)
  );
  return [...titleHits, ...summaryHits];
}

function latestPublishedAt(articles: TopicArticleItem[]): string | null {
  // Rows without a publish date carry "" and sort first, so scan them all.
  return articles.reduce<string | null>(
    (latest, a) =>
      a.publishedAt && (!latest || Date.parse(a.publishedAt) > Date.parse(latest))
        ? a.publishedAt
        : latest,
    null,
  );
}

export async function getTopicsIndex(): Promise<TopicIndexEntry[]> {
  const { articles, skills, mcpServers } = await loadRawEntities();
  const cutoff30d = Date.now() - 30 * 24 * 60 * 60 * 1000;

  return TOPICS.map((config) => {
    const matchedArticles = filterArticlesForTopic(articles, config.keywords);
    const recent30dArticles = matchedArticles.filter((a) => {
      const ts = Date.parse(a.publishedAt);
      return Number.isFinite(ts) && ts >= cutoff30d;
    }).length;

    const skillsCount = skills.filter((s) =>
      matchesKeywords(`${s.name} ${s.description} ${s.slug}`, config.keywords)
    ).length;

    const mcpCount = mcpServers.filter((m) =>
      matchesKeywords(`${m.name} ${m.description} ${m.slug}`, config.keywords)
    ).length;

    const modelsCount = filterModelsForTopic(config).length;
    const freeTokensCount = filterFreeTokensForTopic(config).length;

    return {
      config,
      recent30dArticles,
      totalArticles: matchedArticles.length,
      skillsCount,
      mcpCount,
      modelsCount,
      freeTokensCount,
      latestArticle: matchedArticles[0] ?? null,
      latestArticleAt: latestPublishedAt(matchedArticles),
    };
  });
}

export async function getTopicDetail(
  slug: string
): Promise<TopicDetailData | null> {
  const config = getTopicConfig(slug);
  if (!config) return null;

  const { articles, skills, mcpServers } = await loadRawEntities();
  const cutoff30d = Date.now() - 30 * 24 * 60 * 60 * 1000;

  const matchedArticles = filterArticlesForTopic(articles, config.keywords);
  const recent30dArticles = matchedArticles.filter((a) => {
    const ts = Date.parse(a.publishedAt);
    return Number.isFinite(ts) && ts >= cutoff30d;
  }).length;

  const matchedSkills = skills
    .filter((s) =>
      matchesKeywords(`${s.name} ${s.description} ${s.slug}`, config.keywords)
    )
    .slice(0, 8);

  const matchedMcps = mcpServers
    .filter((m) =>
      matchesKeywords(`${m.name} ${m.description} ${m.slug}`, config.keywords)
    )
    .slice(0, 8);

  const models = filterModelsForTopic(config);
  const freeTokens = filterFreeTokensForTopic(config);

  const articleTs = Date.parse(matchedArticles[0]?.publishedAt || "") || 0;
  const modelsTs = Date.parse(modelsPricingData.updatedAt || "") || 0;
  const lastModified =
    modelsTs >= articleTs && modelsPricingData.updatedAt
      ? modelsPricingData.updatedAt
      : matchedArticles[0]?.publishedAt || new Date().toISOString();

  return {
    config,
    recent30dArticles,
    totalArticles: matchedArticles.length,
    articles: matchedArticles.slice(0, 12),
    skills: matchedSkills,
    mcpServers: matchedMcps,
    models,
    freeTokens,
    modelsUpdatedAt: modelsPricingData.updatedAt || "",
    lastModified,
  };
}
