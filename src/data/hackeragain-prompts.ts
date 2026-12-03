/**
 * Architectural vibe-coding clone prompts for all /hackeragain sites.
 * Each prompt specifies exact data sources, MVP scope, and guardrails so
 * developers can paste it straight into Claude Code / Cursor / Antigravity.
 */
export const HACKERAGAIN_PROMPTS: Record<string, string> = {
  "showreel-hn": `Build a minimalist "Showreel HN" reel viewer (Next.js App Router + Tailwind CSS) for Show HN demo videos.
1. Data pipeline: Daily Node script querying HN Algolia API (tags=show_hn, query=youtube OR vimeo OR loom OR .mp4, points>20). Extract demo video URLs, product links, HN points, and maker comments.
2. UI: Smooth vertical/horizontal snap-scroll reel with muted autoplay preview, one-click unmute, product link, and HN thread button.
3. Guardrails: Static JSON output updated daily via GitHub Actions, zero DB, mobile-first snap scrolling.`,

  hacktok: `Build a minimalist "HackTok" vertical short-video feed (Next.js + Tailwind CSS) for Hacker News tech clips.
1. Data pipeline: Query HN Algolia API for YouTube links with points > 40, enrich duration via YouTube oEmbed/Data API, and filter for short talks/demos (< 15 min) or chapter highlights.
2. UI: Mobile-first 9:16 full-height CSS scroll-snap feed with swipe/arrow-key navigation, minimal overlay (title, HN score, discussion link), and zero clutter.
3. Guardrails: Lazy-load only the active and adjacent iframe players for smooth 60fps scrolling; static JSON, no auth.`,

  "qiaomu-hacker-books": `Build a Chinese "Hacker Bookshelf" (Next.js + Tailwind CSS) curating developer books discussed on Hacker News with Chinese reading notes.
1. Data pipeline: Pull top HN-mentioned books via HN Algolia API + Open Library metadata, then run a lightweight LLM compilation pass to generate concise Chinese summaries, target audience tags, and legitimate official store/Douban links.
2. UI: Minimalist bookshelf grid with Chinese category tabs (架构 / AI / 创业 / 经典 CS), search bar, and clean book detail drawer.
3. Guardrails: Static JSON, official metadata only (no pirated files), zero DB.`,

  "dair-hacker-papers": `Build a curated "Hacker Papers" collection portal (Next.js + Tailwind CSS) modeled after DAIR.AI's topic-based paper hubs.
1. Data pipeline: Fetch arXiv metadata via arXiv API for papers matching curated topic lists (Agents, Systems, Reasoning, Compilers) or high HN discussion counts. Store normalized JSON with title, authors, abstract, PDF link, and topic tags.
2. UI: Clean topic sidebar + dense paper cards showing year, one-line takeaway, arXiv PDF link, and BibTeX one-click copy.
3. Guardrails: Static JSON synced weekly via GitHub Actions, fast client-side search, zero auth.`,

  "qiaomu-hacker-papers": `Build a Chinese-language "HN / Hacker Papers" digest site (Next.js + Tailwind CSS).
1. Data pipeline: Daily Node script fetching arXiv URLs from HN Algolia API (query=arxiv.org, points>30), pulling abstracts from arXiv API, and compiling faithful Chinese titles + 3-bullet key takeaways via LLM with hash-based caching.
2. UI: Clean reading feed with topic filters, side-by-side arXiv original link + HN discussion link, and reading-time badges.
3. Guardrails: Cache LLM translations by arXiv ID so each paper is compiled once; static JSON, zero DB.`,

  hackerpapers: `Build a minimalist "HackerPapers" index (Next.js + Tailwind CSS) ranking arXiv papers by Hacker News community engagement.
1. Data pipeline: Query HN Algolia API for arxiv.org/abs/ and arxiv.org/pdf/ submissions, normalize arXiv IDs, aggregate total HN points and unique commenters per paper, and enrich title/authors/published date from arXiv API.
2. UI: Sortable table (Top Score / Most Commenters / Newest) with instant keyword filter and direct links to both arXiv and the HN thread.
3. Guardrails: Static JSON updated daily via GitHub Actions, zero DB, ultra-fast load.`,

  hnmovies: `Build a minimalist "HNMovies" directory (Next.js + Tailwind CSS) with an open JSON dataset and optional MCP endpoint.
1. Data pipeline: Scan HN Algolia API for "Ask HN" movie recommendation threads and IMDb/Letterboxd links in comments; aggregate mention counts and enrich posters/year/genres via TMDB API.
2. Features: Filterable movie grid (Sci-Fi, Thriller, Documentary, Classic), top HN comment quotes per film, a public \`/api/movies.json\` dataset endpoint, and a lightweight read-only MCP tool returning recommendations by mood/genre.
3. Guardrails: Weekly GitHub Actions refresh, static JSON + edge API route, zero auth.`,

  hackergames: `Build a minimalist "HackerGames" archive (Next.js + Tailwind CSS) cataloging games discussed on Hacker News from 2006 to today.
1. Data pipeline: Query HN Algolia API for Steam/itch.io links and "Ask HN" game threads, extract game titles, release year, platforms, and HN mention counts into a static JSON dataset.
2. UI: Filter by decade/year, genre (Puzzle, Strategy, Indie, Retro), and HN score; compact cards with Steam/itch.io link and original HN threads.
3. Guardrails: Client-side instant search across static JSON, zero DB, zero auth.`,

  "hacker-living": `Build a minimalist "Hacker Living" interactive map (Next.js + Tailwind CSS + Leaflet/MapLibre) of places recommended by HN users.
1. Data pipeline: Extract city/cafe/neighborhood/travel recommendations from HN Algolia API ("Ask HN" travel & living threads), geocode place names via Nominatim/OpenStreetMap, and attach the top supporting HN comment snippets.
2. UI: Full-height interactive map with clustered pins + collapsible side list filtered by category (Work Cafes, Cities to Live, Bookstores, Travel) and clicking a pin shows the HN quote and link.
3. Guardrails: Pre-geocoded static GeoJSON updated weekly, free OpenStreetMap tiles, zero DB.`,

  hackertools: `Build a minimalist "HackerTools" developer utility directory (Next.js + Tailwind CSS).
1. Data pipeline: Aggregate frequently praised CLI tools, web utilities, and self-hosted apps from HN Algolia API ("Ask HN" tools threads & Show HN with points > 80) into categorized static JSON.
2. UI: Linear-style searchable directory with category pills (CLI, Network, DB, Productivity, Privacy), open-source badge, and one-click outbound link + HN discussion link.
3. Guardrails: Static JSON updated weekly via GitHub Actions, zero bloat, fast keyboard search (\`/\`).`,

  "still-unbuilt": `Build a minimalist "Still Unbuilt" idea board (Next.js + Tailwind CSS) collecting the top 100 tools HN users repeatedly wish existed.
1. Data pipeline: Query HN Algolia API for comments containing phrases like "I wish someone built", "why doesn't X exist", and "I'd pay for a tool that"; cluster similar requests with an LLM into 100 crisp problem statements with source HN thread links.
2. UI: Clean ranked list with category tags, demand-count badge, original HN quote, and a "Copy Build Prompt" button for each unbuilt idea.
3. Guardrails: Static JSON, transparent source links for every idea, zero auth.`,

  hackerjobs: `Build a minimalist "HackerJobs" board (Next.js + Tailwind CSS) parsing the monthly "Ask HN: Who is hiring?" threads.
1. Data pipeline: Daily Node script fetching the latest "Who is hiring" thread ID from HN Algolia API, pulling top-level comments via HN Firebase/Algolia API, and parsing company, role, location, remote/onsite, visa, and tech stack via structured regex + lightweight LLM fallback.
2. UI: Instant search + filter chips (Remote, Full-time, Intern, Role/Stack), clean scannable job cards with direct link to the exact HN comment.
3. Guardrails: Static JSON refreshed daily during the first week of each month, zero DB, zero login.`,

  hackerproducts: `Build a minimalist "HackerProducts" directory (Next.js + Tailwind CSS) focused on launched Show HN products.
1. Data pipeline: Query HN Algolia API (tags=show_hn, points>30), filter out pure blog posts/libraries to keep live web/desktop/mobile products, and extract OpenGraph title, favicon, and one-line summary.
2. UI: Clean 3-column product grid with category filter, sort by Points / Newest, and direct links to the product and Show HN thread.
3. Guardrails: Static JSON synced daily via GitHub Actions, zero DB.`,

  hackershow: `Build a minimalist "HackerShow" archive (Next.js + Tailwind CSS) organizing Show HN launches since 2008 into 4 curated channels.
1. Data pipeline: Pull Show HN submissions from HN Algolia API by year/score buckets and classify into 4 channels (DevTools, AI/Data, Consumer Apps, Hardware/Fun) using deterministic keyword rules.
2. UI: 4-channel top switcher + year slider + instant search + compact launch cards showing launch year, HN points, and comments.
3. Guardrails: Paginated/chunked static JSON by channel so initial load stays tiny, zero DB.`,

  hackerzon: `Build a minimalist "HackerZon" catalog (Next.js + Tailwind CSS) of physical products and gear recommended on Hacker News (with zero affiliate spam).
1. Data pipeline: Query HN Algolia API comments for amazon.com/dp/ ASIN links across "Ask HN" gear/desk/hardware threads, deduplicate by ASIN, rank by unique thread mentions, and group into categories (Keyboards, Chairs, Audio, Tools, Books).
2. UI: Clean product table/grid showing item name, HN mention count, top user review quotes from HN, and clean non-affiliate Amazon links + HN thread links.
3. Guardrails: Static JSON updated weekly, zero tracking bloat, transparent link policy.`,

  "still-working-on-it": `Build a minimalist "Still Working On It" searchable archive (Next.js + Tailwind CSS) of HN's monthly "What are you working on?" threads since 2009.
1. Data pipeline: Query HN Algolia API for all "Ask HN: What are you working on?" parent stories, pull top-level project comments, extract project URLs, author handles, and timestamps, and index by keyword and year.
2. UI: Fast full-text search + year filter + "Track same author across months" view to see how indie projects evolve over time.
3. Guardrails: Pre-built static search index (JSON/MiniSearch) updated monthly via GitHub Actions, zero DB.`,

  hackerpodcasts: `Build a minimalist "HackerPodcasts" directory (Next.js + Tailwind CSS) of podcasts frequently recommended by Hacker News readers.
1. Data pipeline: Extract podcast names, RSS feeds, and Apple/Spotify links from HN Algolia API ("Ask HN" podcast recommendation threads), rank by unique mentions, and fetch latest episode titles from each podcast's RSS feed.
2. UI: Clean directory with topic tags (Systems, Startups, AI, Security, History), mention count, RSS copy button, and direct listen links.
3. Guardrails: Static JSON refreshed weekly via GitHub Actions, zero DB.`,

  hackercast: `Build a minimalist "HackerCast" topic-based podcast hub (Next.js + Tailwind CSS) for HN-curated shows.
1. Data pipeline: Maintain a curated JSON list of top HN-recommended podcast RSS feeds; a daily script parses the latest 5 episodes per feed (title, audio enclosure URL, duration, publish date).
2. UI: Topic filter bar + clean episode feed with an inline persistent HTML5 audio player at the bottom so users can browse while listening.
3. Guardrails: Stream audio directly from original publisher RSS enclosures (never re-host audio), static JSON, zero auth.`,

  hackerpodcast: `Build a minimalist "HackerPodcast" companion directory (Next.js + Tailwind CSS) indexing specific HN-discussed podcast episodes rather than just shows.
1. Data pipeline: Query HN Algolia API for stories linking to major podcast platforms (overcast.fm, podcasts.apple.com, open.spotify.com/episode, transistor.fm) with points > 20.
2. UI: Searchable episode list sorted by HN score or date, showing show name, guest/topic summary, listen link, and HN discussion link.
3. Guardrails: Static JSON updated daily via GitHub Actions, zero DB.`,

  "hacker-radio": `Build a minimalist "Hacker Radio" instant-play web radio (Next.js + Tailwind CSS) streaming episodes from HN-recommended tech podcasts.
1. Data pipeline: Pull latest episode audio URLs from a curated list of 15–20 top HN tech podcast RSS feeds via a daily Node script into static JSON.
2. UI: Dead-simple radio interface — big Play/Pause button, Next Episode skip, playback speed toggle (1x / 1.25x / 1.5x), current show/episode title, and source link.
3. Guardrails: Stream directly from publisher RSS audio URLs, persist last played position in localStorage, zero backend.`,

  wikihack: `Build a minimalist "Wikihack" knowledge base (Next.js + Tailwind CSS) synthesizing recurring Hacker News wisdom by topic.
1. Data pipeline: For curated developer topics (PostgreSQL tuning, Career advice, Self-hosting, Pricing SaaS), fetch top HN threads via Algolia API and compile structured Markdown wiki pages citing exact HN comments as footnotes.
2. UI: Clean docs-style layout with left topic sidebar, table of contents, instant search, and clickable HN citation links.
3. Guardrails: Static MDX/Markdown pages generated via script, zero DB, fast edge caching.`,

  hackeragain: `Build a minimalist "HackerAgain" meta-directory (Next.js + Tailwind CSS) indexing all Hacker News derivative websites in one place.
1. Data model: Maintain a typed TypeScript/JSON catalog of HN-inspired sites with category, language, blurb, live status, and optional clone prompt.
2. Automation: Add a weekly GitHub Action that probes every URL for liveness (flagging 404/5xx/DNS errors) and updates a "last verified" date.
3. UI: Instant search + category filter pills + 3-column card grid + clean outbound click analytics.`,

  hackerhype: `Build a minimalist "HackerHype" momentum tracker (Next.js + Tailwind CSS) showing which HN derivative tools and projects are gaining traction.
1. Data pipeline: Daily script querying HN Algolia API for stories mentioning HN ecosystem projects/tools over the last 7/30/90 days, computing velocity (points + comments delta).
2. UI: Clean leaderboard table with sparkline/trend badge, timeframe switcher (7d / 30d / All-time), and direct links to each site and its latest HN spike.
3. Guardrails: Static JSON history snapshots committed daily via GitHub Actions, zero DB.`,

  hackereverything: `Build a minimalist "HackerEverything" unified recommendation index (Next.js + Tailwind CSS) combining books, talks, papers, repos, and tools mentioned in HN comments.
1. Data pipeline: Query HN Algolia API for high-signal recommendation comments, classify extracted URLs by media type (Book, Talk, Paper, Repo, Tool) via domain rules, and tag topics via lightweight LLM.
2. UI: Single unified search bar + media-type tabs + topic tag cloud + dense list view showing cross-media recommendations for any topic.
3. Guardrails: Static JSON updated weekly, strict deduplication by canonical URL, zero DB.`,

  "y-recombinator": `Build a minimalist "Y Recombinator" consensus explorer (Next.js + Tailwind CSS) ranking the most cross-referenced HN threads and comments.
1. Data pipeline: Scan HN Algolia API comments for internal links to \`news.ycombinator.com/item?id=\`, count how many distinct users cite each thread/comment as a reference, and group by topic.
2. UI: Clean topic directory showing the "most-cited HN classics" ranked by citation count, with preview snippets and direct links to the canonical threads.
3. Guardrails: Static JSON updated weekly via GitHub Actions, zero DB.`,

  trustmebro: `Build a minimalist "Trust Me Bro" community review aggregator (Next.js + Tailwind CSS) summarizing real developer sentiment on SaaS & dev tools from HN comments.
1. Data pipeline: For a curated list of dev tools/SaaS, fetch recent HN comment mentions via Algolia API and summarize recurring Pros, Cons, and Alternatives with direct links to the underlying HN comments.
2. UI: Clean product cards with sentiment breakdown (Loved / Mixed / Frustrated), 3 bullet pros & cons, and verifiable HN quote links.
3. Guardrails: Static JSON refreshed weekly, every claim backed by a real HN comment URL (no hallucinated reviews).`,

  hackerchurn: `Build a minimalist "HackerChurn" tracker (Next.js + Tailwind CSS) cataloging SaaS and platforms developers frequently complain about or migrate away from on HN.
1. Data pipeline: Query HN Algolia API for high-engagement threads/comments with migration phrases ("leaving X", "migrated off X", "alternative to X", "X pricing hike"), extract product names, top pain points, and what users switched to.
2. UI: Ranked table of most-complained-about tools with top 3 churn reasons, most-cited alternatives, and links to original HN threads.
3. Guardrails: Objective aggregation with direct HN source links, static JSON updated weekly, zero DB.`,

  hackergit: `Build a minimalist "HackerGit" large-scale search engine (Next.js + Tailwind CSS) for GitHub repositories mentioned on Hacker News.
1. Data pipeline: Batch-index github.com/owner/repo URLs from HN Algolia API into a compact static search index (or SQLite/FTS5/Supabase) storing repo slug, HN mention count, max HN score, primary language, and stars.
2. UI: Ultra-fast search-first interface with language filter, minimum-stars slider, and sortable results table linking to GitHub + all referencing HN threads.
3. Guardrails: Paginated API or chunked index for smooth browsing across tens of thousands of repos, zero auth.`,

  hackerrepos: `Build a minimalist "HackerRepos" curated directory (Next.js + Tailwind CSS) highlighting fresh open-source repos hitting the HN front page.
1. Data pipeline: Daily GitHub Action querying HN Algolia API (query=github.com, points>60, last 7 days), deduplicating repos, and enriching README one-liner + stars + license via GitHub API.
2. UI: Clean daily/weekly digest view with language pills, one-click copy \`git clone\` command, and side-by-side GitHub + HN discussion links.
3. Guardrails: Static JSON updated daily, zero DB, mobile-friendly dense layout.`,
};
