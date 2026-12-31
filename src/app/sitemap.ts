import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/constants";
import { PACKS } from "@/data/packs";
import {
  getSitemapSkills,
  getSitemapArticles,
  getSitemapMcpServers,
  getSitemapWeeklies,
  getSitemapDailies,
} from "@/lib/data";
import { getTopicsIndex } from "@/lib/data/topics";
import * as dates from "@/lib/sitemap-dates";
import { isListedInSitemap } from "@/lib/sitemap-articles";
import { LEARN_CONCEPTS } from "@/data/learn";
import { SERIES_META } from "@/data/series";
import { getModelCatalog } from "@/data/model-catalog";
import { ALL_PROVIDER_PAGES, getProviderPageModels } from "@/data/model-providers";
import { ALTERNATIVE_TARGETS } from "@/data/model-alternatives";
import { getMonthlySnapshots } from "@/data/monthly-rankings";
import { BEST_JOBS } from "@/data/model-best-for";
import { getComparePairs } from "@/data/model-compare";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [skills, articles, mcpServers, weeklies, dailies, topics] = await Promise.all([
    getSitemapSkills(),
    getSitemapArticles(),
    getSitemapMcpServers(),
    getSitemapWeeklies(),
    getSitemapDailies(),
    getTopicsIndex(),
  ]);
  const newestArticle = dates.latestDate(articles.map((a) => a.updatedAt));

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: siteConfig.url,
      lastModified: newestArticle,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteConfig.url}/skills`,
      lastModified: dates.latestDate(skills.map((s) => s.updatedAt)),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/articles`,
      lastModified: newestArticle,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${siteConfig.url}/mcp`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteConfig.url}/models`,
      lastModified: dates.pricingChangedAt,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/models/leaderboard`,
      lastModified: dates.leaderboardChangedAt,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/models/free`,
      lastModified: dates.freeTokensChangedAt,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${siteConfig.url}/models/best`,
      lastModified: dates.bestIndexChangedAt(),
      changeFrequency: "daily",
      priority: 0.8,
    },
    ...BEST_JOBS.map((j) => ({
      url: `${siteConfig.url}/models/best/${j.slug}`,
      lastModified: dates.bestJobChangedAt(j),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    {
      url: `${siteConfig.url}/models/coding-plans`,
      lastModified: dates.codingPlansChangedAt,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteConfig.url}/models/monthly`,
      lastModified: dates.monthlyChangedAt,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    ...getMonthlySnapshots().map((m) => ({
      url: `${siteConfig.url}/models/monthly/${m.month}`,
      lastModified: new Date(m.frozenAt),
      changeFrequency: "yearly" as const,
      priority: 0.7,
    })),
    {
      url: `${siteConfig.url}/models/alternatives`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...ALTERNATIVE_TARGETS.map((t) => ({
      url: `${siteConfig.url}/models/alternatives/${t.slug}`,
      lastModified: dates.alternativeChangedAt(t),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    {
      url: `${siteConfig.url}/tools/cost-calculator`,
      lastModified: dates.pricingChangedAt,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${siteConfig.url}/models/compare`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...getComparePairs().map((p) => ({
      url: `${siteConfig.url}/models/compare/${p.slug}`,
      lastModified: dates.modelsChangedAt([p.a, p.b]),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...ALL_PROVIDER_PAGES.map((p) => ({
      url: `${siteConfig.url}/models/providers/${p.slug}`,
      lastModified: dates.modelsChangedAt(getProviderPageModels(p)),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    // Pages without eval results are near copies of each other. They stay online
    // but are only listed once the leaderboard has data for the model.
    ...getModelCatalog().filter((m) => m.leaderboard).map((m) => ({
      url: `${siteConfig.url}/models/${m.slug}`,
      lastModified: dates.modelsChangedAt([m]),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    {
      url: `${siteConfig.url}/agent`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteConfig.url}/topics`,
      lastModified: dates.latestDate(topics.map((t) => t.latestArticleAt)),
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...topics.map((t) => ({
      url: `${siteConfig.url}/topics/${t.config.slug}`,
      lastModified: dates.latestDate([t.latestArticleAt]),
      changeFrequency: "daily" as const,
      priority: 0.85,
    })),
    {
      url: `${siteConfig.url}/grok-bot`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${siteConfig.url}/weekly`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    // Hubs that already get visits but were missing from the sitemap
    ...["/trending", "/papers", "/daily"].map((path) => ({
      url: `${siteConfig.url}${path}`,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    {
      url: `${siteConfig.url}/learn`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...LEARN_CONCEPTS.map((c) => ({
      url: `${siteConfig.url}/learn/what-is-${c.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    {
      url: `${siteConfig.url}/guides`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    ...Object.entries(SERIES_META)
      .filter(([, meta]) => meta.isGuide)
      .map(([slug]) => ({
        url: `${siteConfig.url}/guides/${slug}`,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    {
      url: `${siteConfig.url}/github`,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${siteConfig.url}/hackeragain`,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${siteConfig.url}/privacy`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
    {
      url: `${siteConfig.url}/showcase`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteConfig.url}/about`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${siteConfig.url}/about/affiliate`,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${siteConfig.url}/en/about/affiliate`,
      changeFrequency: "monthly",
      priority: 0.2,
    },
    {
      url: `${siteConfig.url}/packs`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    ...PACKS.map((p) => ({
      url: `${siteConfig.url}/packs/${p.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    {
      url: `${siteConfig.url}/docs/api`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  const skillPages: MetadataRoute.Sitemap = skills.map((s) => ({
    url: `${siteConfig.url}/skills/${s.slug}`,
    lastModified: new Date(s.updatedAt),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const mcpPages: MetadataRoute.Sitemap = mcpServers.map((m) => ({
    url: `${siteConfig.url}/mcp/${m.slug}`,
    lastModified: new Date(m.updatedAt),
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  const articlePages: MetadataRoute.Sitemap = articles.filter((a) => isListedInSitemap(a)).map((a) => ({
    url: `${siteConfig.url}/articles/${a.slug}`,
    lastModified: new Date(a.updatedAt),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const weeklyPages: MetadataRoute.Sitemap = weeklies.map((w) => ({
    url: `${siteConfig.url}/weekly/${w.slug}`,
    lastModified: new Date(w.updatedAt),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const dailyPages: MetadataRoute.Sitemap = dailies.map((d) => ({
    url: `${siteConfig.url}/daily/${d.date}`,
    lastModified: new Date(d.date),
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  return [
    ...staticPages,
    ...skillPages,
    ...mcpPages,
    ...articlePages,
    ...weeklyPages,
    ...dailyPages,
  ];
}
