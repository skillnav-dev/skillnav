export type HackerAgainCategory =
  | "视频"
  | "书"
  | "论文"
  | "电影"
  | "游戏"
  | "地点"
  | "工具"
  | "产品"
  | "播客"
  | "维基"
  | "目录"
  | "评测"
  | "博客"
  | "代码库";

export type HackerAgainLanguage = "zh" | "en" | "mixed";

export interface HackerAgainSite {
  slug: string;
  nameZh: string;
  nameEn?: string;
  blurbZh: string;
  category: HackerAgainCategory;
  language: HackerAgainLanguage;
  url: string;
  secondaryUrl?: string;
  hasMcp?: boolean;
  hasDataset?: boolean;
  licenseNote?: string;
  complianceNote?: string;
  status?: "online" | "unverified";
  clonePrompt?: string;
}

export const HACKERAGAIN_LAST_VERIFIED = "2026-12-03";

export const HACKERAGAIN_CATEGORIES = [
  "全部",
  "视频",
  "书",
  "论文",
  "电影",
  "游戏",
  "地点",
  "工具",
  "产品",
  "播客",
  "维基",
  "目录",
  "评测",
  "博客",
  "代码库",
] as const;

export type HackerAgainCategoryFilter =
  (typeof HACKERAGAIN_CATEGORIES)[number];

const LANGUAGE_LABEL: Record<HackerAgainLanguage, string> = {
  zh: "中文",
  en: "英文",
  mixed: "中英",
};

export function hackerAgainLanguageLabel(
  language: HackerAgainLanguage,
): string {
  return LANGUAGE_LABEL[language];
}

/**
 * HN 灵感站外链导航数据。
 * Keep entries grouped by category so the "全部" view reads in category order.
 */
export const hackerAgainSites: HackerAgainSite[] = [
  {
    slug: "hackertube",
    nameZh: "HackerTube",
    nameEn: "HackerTube",
    blurbZh: "Hacker News 相关的技术与黑客向视频合集，适合随便刷一刷。",
    category: "视频",
    language: "en",
    url: "https://hackertube.org",
    licenseNote: "若引用其开放数据，请遵循 ODC-By 并注明出处。",
    status: "online",
    clonePrompt: `Build a minimalist "HackerTube" web app (Next.js App Router + Tailwind CSS) that curates top YouTube videos discussed on Hacker News.
1. Data source: Query HN Algolia API (https://hn.algolia.com/api/v1/search?query=youtube.com/watch&tags=story&numericFilters=points>50). Extract YouTube video IDs, HN points, comment count, title, and HN discussion URL.
2. Storage & sync: Write a daily Node script that fetches & deduplicates videos into a static JSON file (zero DB required for MVP).
3. UI (Linear-style minimal): Search bar + sort tabs (Top / Latest / Most Discussed) + 3-column video thumbnail grid. Clicking a card opens an inline YouTube embed modal alongside a direct link to the HN discussion thread.
4. Guardrails: No auth, no backend DB, responsive mobile layout, fast edge caching.`,
  },
  {
    slug: "hackertv",
    nameZh: "HackerTV",
    nameEn: "HackerTV",
    blurbZh: "把 HN 上反复被推荐的 YouTube 视频排成 24 小时不停播的主题频道，打开就能看（数据来自 HackerTube）。",
    category: "视频",
    language: "en",
    url: "https://hackertv.org",
    status: "online",
    clonePrompt: `Build a minimalist "HackerTV" continuous-play web app (Next.js + Tailwind CSS) that turns top Hacker News YouTube talks into themed live-feeling channels.
1. Data source: Pull high-score YouTube stories from HN Algolia API (points > 80) and bucket them into 4–5 channels (Systems, AI, Startups, Classics, Science) via keyword rules.
2. Playback experience: Full-viewport YouTube IFrame Player with auto-advance to the next video in the channel, a slim channel switcher bar, keyboard shortcuts (J/K next/prev, M mute), and a subtle link to the original HN discussion.
3. Guardrails: Deterministic channel schedule based on current UTC timestamp so opening the page feels like tuning into a live broadcast. Zero auth, zero DB.`,
  },
  {
    slug: "showreel-hn",
    nameZh: "Showreel HN",
    nameEn: "Showreel HN",
    blurbZh: "Show HN 作品与演示视频，卷轴式浏览。",
    category: "视频",
    language: "en",
    url: "https://showreel-hn.netlify.app",
    status: "online",
  },
  {
    slug: "hacktok",
    nameZh: "HackTok",
    nameEn: "HackTok",
    blurbZh: "基于 HackerTube 数据的竖屏视频流，刷 HN 相关短视频。",
    category: "视频",
    language: "en",
    url: "https://hacktok.org",
    status: "online",
  },
  {
    slug: "hackerbooks",
    nameZh: "HackerBooks",
    nameEn: "HackerBooks",
    blurbZh: "HN 上常被提起的技术书与阅读清单。",
    category: "书",
    language: "en",
    url: "https://hackerbooks.org",
    status: "online",
    clonePrompt: `Build a minimalist "HackerBooks" directory (Next.js + Tailwind CSS) ranking the most-recommended books on Hacker News.
1. Data pipeline: Write a Node script querying HN Algolia API for "Ask HN" book threads and comment links pointing to amazon.com/dp/ or goodreads.com/book/show/. Count unique thread mentions per book and enrich title/author/cover via Open Library API.
2. UI: Clean searchable table/grid with category filters (CS, Engineering, Startup, Sci-Fi), mention count badge, and expandable top 3 HN comment quotes explaining why developers recommend it.
3. Guardrails: Static JSON output updated weekly via GitHub Actions, zero DB, clean outbound links.`,
  },
  {
    slug: "qiaomu-hacker-books",
    nameZh: "乔木黑客书架",
    nameEn: "Qiaomu Hacker Books",
    blurbZh: "中文书讯与书架导航，帮你发现值得读的书。",
    category: "书",
    language: "zh",
    url: "https://hackerbooks.qiaomu.ai",
    complianceNote:
      "仅链官方站点，提供公开书讯与正规购买信息，不含盗版资源。",
    status: "online",
  },
  {
    slug: "dair-hacker-papers",
    nameZh: "DAIR 黑客论文集",
    nameEn: "DAIR Hacker Papers",
    blurbZh: "DAIR.AI 整理的黑客向论文合集，方便按主题逛。",
    category: "论文",
    language: "en",
    url: "https://academy.dair.ai/papers/collections/hacker-papers",
    status: "online",
  },
  {
    slug: "qiaomu-hacker-papers",
    nameZh: "乔木黑客论文",
    nameEn: "Qiaomu Hacker Papers",
    blurbZh: "面向中文读者的 HN / 黑客圈论文精选与导读。",
    category: "论文",
    language: "zh",
    url: "https://hackerpapers.qiaomu.ai",
    status: "online",
  },
  {
    slug: "hackerpapers",
    nameZh: "HackerPapers",
    nameEn: "HackerPapers",
    blurbZh: "英文原版论文站：arXiv 论文按 HN 评论者排序，可回看原讨论。",
    category: "论文",
    language: "en",
    url: "https://hackerpaper.kaipfister.de",
    status: "online",
  },
  {
    slug: "hnmovies",
    nameZh: "HNMovies",
    nameEn: "HNMovies",
    blurbZh: "HN 圈常聊的电影与片单，另有 MCP 与开放数据包。",
    category: "电影",
    language: "en",
    url: "https://hnmovies.org",
    hasMcp: true,
    hasDataset: true,
    status: "online",
  },
  {
    slug: "hackercinema",
    nameZh: "HackerCinema",
    nameEn: "HackerCinema",
    blurbZh: "看 HN 评论对电影和剧集的看法，还能查片源信息，补充 HNMovies 的片单。",
    category: "电影",
    language: "en",
    url: "https://hacker-cinema.chapra.co/",
    complianceNote: "仅链接 TMDB、JustWatch 等正规片源信息，不提供盗版观看。",
    status: "online",
  },
  {
    slug: "hackergames",
    nameZh: "HackerGames",
    nameEn: "HackerGames",
    blurbZh: "收录 2006–2026 年 HN 讨论过的游戏。",
    category: "游戏",
    language: "en",
    url: "https://architrixs.github.io/HackerGames/",
    status: "online",
  },
  {
    slug: "hn-arcade",
    nameZh: "HN Arcade",
    nameEn: "HN Arcade",
    blurbZh: "收录经过人工审核的 Show HN 独立游戏，可回看讨论，补充 HackerGames 的游戏目录。",
    category: "游戏",
    language: "en",
    url: "https://hnarcade.com",
    status: "online",
  },
  {
    slug: "hacker-living",
    nameZh: "Hacker Living",
    nameEn: "Hacker Living",
    blurbZh: "HN 用户推荐的地点地图，按评论找值得去的地方。",
    category: "地点",
    language: "en",
    url: "https://hacker.living",
    status: "online",
  },
  {
    slug: "hackertools",
    nameZh: "HackerTools",
    nameEn: "HackerTools",
    blurbZh: "实用开发与效率工具目录，按需挑着用。",
    category: "工具",
    language: "en",
    url: "https://shouvik12.github.io/hackertools",
    status: "online",
  },
  {
    slug: "still-unbuilt",
    nameZh: "Still Unbuilt",
    nameEn: "Still Unbuilt",
    blurbZh: "汇总 HN 上反复被点名「一直想要」的 100 个工具。",
    category: "工具",
    language: "en",
    url: "https://stillunbuilt.shiptiffin.app",
    status: "online",
  },
  {
    slug: "hackerjobs",
    nameZh: "hackerjobs",
    nameEn: "hackerjobs",
    blurbZh: "Who is hiring 招聘板，浏览 HN 月度招聘帖里的岗位。",
    category: "工具",
    language: "en",
    url: "https://flaviaouyang.github.io/hackerjobs",
    status: "online",
  },
  {
    slug: "hackerproducts",
    nameZh: "HackerProducts",
    nameEn: "HackerProducts",
    blurbZh: "Show HN 与产品向作品目录，看看大家在做什么。",
    category: "产品",
    language: "en",
    url: "https://hackerproducts.pages.dev",
    status: "online",
  },
  {
    slug: "hackershow",
    nameZh: "HackerShow",
    nameEn: "HackerShow",
    blurbZh: "收录 2008 年以来所有 Show HN，分四个频道浏览。",
    category: "产品",
    language: "en",
    url: "https://www.hackershow.org",
    status: "online",
  },
  {
    slug: "hackerzon",
    nameZh: "HackerZon",
    nameEn: "HackerZon",
    blurbZh: "HN 提到的亚马逊商品合集，无返利链接。",
    category: "产品",
    language: "en",
    url: "https://hackerzon.pages.dev",
    status: "online",
  },
  {
    slug: "still-working-on-it",
    nameZh: "Still Working On It",
    nameEn: "Still Working On It",
    blurbZh: "可搜索 2009 年以来 HN「What are you working on?」帖子里的项目，看看大家在做什么。",
    category: "产品",
    language: "en",
    url: "https://stillworkingonit.vercel.app/",
    status: "online",
  },
  {
    slug: "hackerpodcasts",
    nameZh: "HackerPodcasts",
    nameEn: "HackerPodcasts",
    blurbZh: "HN 与黑客圈相关播客导航。",
    category: "播客",
    language: "en",
    url: "https://www.hackerpodcasts.org/",
    status: "online",
  },
  {
    slug: "hackercast",
    nameZh: "HackerCast",
    nameEn: "HackerCast",
    blurbZh: "HN 相关播客合集，按主题收听。",
    category: "播客",
    language: "en",
    url: "https://hackercast.org",
    status: "online",
  },
  {
    slug: "hackerpodcast",
    nameZh: "HackerPodcast",
    nameEn: "HackerPodcast",
    blurbZh: "另一家 HN 播客导航，补充 HackerPodcasts 的覆盖面。",
    category: "播客",
    language: "en",
    url: "https://hackerpodcast.org",
    status: "online",
  },
  {
    slug: "hacker-radio",
    nameZh: "Hacker Radio",
    nameEn: "Hacker Radio",
    blurbZh: "把 HN 推荐的播客做成电台式播放，打开就能听。",
    category: "播客",
    language: "en",
    url: "https://sunmer.github.io/podcast-radio",
    status: "online",
  },
  {
    slug: "wikihack",
    nameZh: "Wikihack",
    nameEn: "Wikihack",
    blurbZh: "HN 灵感主题的维基知识库；主站打不开时可试备链。",
    category: "维基",
    language: "en",
    url: "https://wikihack.org",
    secondaryUrl: "https://wikihack.netlify.app",
    status: "online",
  },
  {
    slug: "hackeragain",
    nameZh: "HackerAgain",
    nameEn: "HackerAgain",
    blurbZh: "英文原版导航目录，也是本页的灵感来源。",
    category: "目录",
    language: "en",
    url: "https://hackeragain.com",
    status: "online",
  },
  {
    slug: "hackerhype",
    nameZh: "HackerHype",
    nameEn: "HackerHype",
    blurbZh: "HN 灵感站相关的热度与目录索引。",
    category: "目录",
    language: "en",
    url: "https://epestr.com/hackerhype",
    status: "online",
  },
  {
    slug: "hackereverything",
    nameZh: "HackerEverything",
    nameEn: "HackerEverything",
    blurbZh: "综合类导航：把 HN 评论里反复推荐的书、演讲、论文、代码库和工具按主题打标签。",
    category: "目录",
    language: "en",
    url: "https://hackereverything.pages.dev/",
    status: "online",
  },
  {
    slug: "y-recombinator",
    nameZh: "Y Recombinator",
    nameEn: "Y Recombinator",
    blurbZh: "汇总 HN 用户互相推荐的帖子和评论，按推荐人数排序、分话题浏览。",
    category: "目录",
    language: "en",
    url: "https://yrecombinator.org/",
    status: "online",
  },
  {
    slug: "school-of-hn",
    nameZh: "School of HN",
    nameEn: "School of HN",
    blurbZh: "按推荐人数浏览 HN 工程师互荐的文章、演讲、论文和书，补充 Y Recombinator 和 HackerEverything。",
    category: "目录",
    language: "en",
    url: "https://school-of-hn.pages.dev",
    status: "online",
  },
  {
    slug: "hn-atlas",
    nameZh: "HN Atlas",
    nameEn: "HN Atlas",
    blurbZh: "按品类浏览 HN 衍生项目和灵感站，可直达原站与讨论，补充 HackerHype 和本页。",
    category: "目录",
    language: "en",
    url: "https://hn-atlas.bensontech.dev/",
    status: "online",
  },
  {
    slug: "trustmebro",
    nameZh: "Trust Me Bro",
    nameEn: "Trust Me Bro",
    blurbZh: "社区风格的产品与工具评测、推荐。",
    category: "评测",
    language: "en",
    url: "https://trustmebro.reviews",
    status: "online",
  },
  {
    slug: "hackerchurn",
    nameZh: "HackerChurn",
    nameEn: "HackerChurn",
    blurbZh: "统计 HN 上吐槽最多的 SaaS，看看大家在抱怨什么。",
    category: "评测",
    language: "en",
    url: "https://hissingkitty.com/hacker-churn",
    status: "online",
  },
  {
    slug: "hackerfriction",
    nameZh: "HackerFriction",
    nameEn: "HackerFriction",
    blurbZh: "从 HN 评论整理产品可用性和体验问题，按提及人数排序并链回评论，补充 HackerChurn 的 SaaS 吐槽榜。",
    category: "评测",
    language: "en",
    url: "https://hackerfriction.org",
    status: "online",
  },
  {
    slug: "hackerblogs",
    nameZh: "HackerBlogs",
    nameEn: "Hacker Blogs",
    blurbZh: "HN 上常被链接的个人和公司博客合集，可看热门文章，还能导出 OPML 订阅。",
    category: "博客",
    language: "en",
    url: "https://hackerblogs.org",
    status: "online",
    clonePrompt: `Build a minimalist "HackerBlogs" aggregator (Next.js + Tailwind CSS) showcasing independent engineering blogs frequently featured on Hacker News.
1. Data pipeline: Query HN Algolia API for stories with points > 100 over the past 12 months, group by root domain, exclude big news/social domains (github, youtube, nytimes, medium), and keep personal/engineering blogs with >= 3 front-page hits. Auto-discover each blog's RSS/Atom feed URL.
2. Features: Clean blog list sorted by total HN hits, latest 3 posts per blog, tag filter, and a one-click "Export OPML" button so users can import all feeds into any RSS reader.
3. Guardrails: Static JSON synced daily via GitHub Actions, zero DB, ultra-fast load.`,
  },
  {
    slug: "hnrepos",
    nameZh: "hnrepos",
    nameEn: "hnrepos",
    blurbZh: "收录 HN 讨论里提到的代码仓库，可按主题浏览，并回看原始讨论。",
    category: "代码库",
    language: "en",
    url: "https://hnrepos.com",
    status: "online",
    clonePrompt: `Build a minimalist "hnrepos" explorer (Next.js + Tailwind CSS) indexing open-source GitHub repositories trending on Hacker News.
1. Data pipeline: Daily Node script querying HN Algolia API (query=github.com, tags=story, points>50), parsing owner/repo URLs, and enriching with GitHub REST API (stars, language, description, license).
2. UI: Dense, scannable table/card list with language & topic filters, sort by HN points / GitHub stars / newest, and side-by-side links to both the GitHub repo and the HN discussion thread.
3. Guardrails: Store in static JSON updated daily via GitHub Actions, handle GitHub rate limits via GITHUB_TOKEN, zero auth.`,
  },
  {
    slug: "hackergit",
    nameZh: "HackerGit",
    nameEn: "HackerGit",
    blurbZh: "收录约 15 万个在 HN 被提及的 GitHub 仓库，可检索浏览。",
    category: "代码库",
    language: "en",
    url: "https://hackergit.org",
    status: "online",
  },
  {
    slug: "hackerrepos",
    nameZh: "HackerRepos",
    nameEn: "HackerRepos",
    blurbZh: "另一份 HN 相关代码库目录，与 hnrepos 互补。",
    category: "代码库",
    language: "en",
    url: "https://hackerrepos.fyi",
    status: "online",
  },
];

export const HACKERAGAIN_REFERENCE = {
  titleZh: "V2EX：大家在聊哪些 HN 灵感站",
  url: "https://www.v2ex.com/t/1253963",
} as const;
