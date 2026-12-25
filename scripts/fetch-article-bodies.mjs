#!/usr/bin/env node
/**
 * Downloads published article bodies to .cache/article-bodies before a build,
 * so prerendering every article does not read them all from the database again.
 *
 * Bodies already on disk are reused. Recent and editorial articles are always
 * read again because they are the ones that get edited. deploy.yml starts from
 * an empty folder once a week, which picks up edits to older articles.
 *
 * Usage: node scripts/fetch-article-bodies.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { ARTICLE_BODY_DIR } from "../src/lib/article-body-cache.mjs";

const RECENT_DAYS = 14;
const PAGE_SIZE = 500;
const BODY_BATCH = 50;

/** Slugs whose body must be read from the database. */
export function slugsToFetch(articles, cached, now = Date.now()) {
  const recent = now - RECENT_DAYS * 86_400_000;
  return articles
    .filter(
      (a) =>
        !cached.has(a.slug) ||
        a.content_tier === "editorial" ||
        Date.parse(a.published_at ?? a.created_at) >= recent ||
        Date.parse(a.created_at) >= recent,
    )
    .map((a) => a.slug);
}

async function listArticles(supabase) {
  const articles = [];
  let cursor;
  for (;;) {
    let query = supabase
      .from("articles")
      .select("id, slug, content_tier, published_at, created_at")
      .eq("status", "published")
      .order("id", { ascending: true })
      .limit(PAGE_SIZE);
    if (cursor) query = query.gt("id", cursor);
    const { data, error } = await query;
    if (error) throw new Error(`Listing articles failed: ${error.code}`);
    if (!data?.length) return articles;
    articles.push(...data);
    cursor = data.at(-1).id;
  }
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase environment variables are not set");
  const supabase = createClient(url, key);

  fs.mkdirSync(ARTICLE_BODY_DIR, { recursive: true });
  const cached = new Set(
    fs.readdirSync(ARTICLE_BODY_DIR).map((f) => path.basename(f, ".md")),
  );
  const articles = await listArticles(supabase);
  const slugs = slugsToFetch(articles, cached);

  for (let i = 0; i < slugs.length; i += BODY_BATCH) {
    const { data, error } = await supabase
      .from("articles")
      .select("slug, content_zh")
      .eq("status", "published")
      .in("slug", slugs.slice(i, i + BODY_BATCH));
    if (error) throw new Error(`Reading bodies failed: ${error.code}`);
    for (const { slug, content_zh } of data ?? []) {
      const file = path.join(ARTICLE_BODY_DIR, `${slug}.md`);
      // Without a Chinese body the page reads the original from the database.
      if (content_zh) fs.writeFileSync(file, content_zh);
      else fs.rmSync(file, { force: true });
    }
  }

  // Drop bodies of articles that are no longer published.
  const published = new Set(articles.map((a) => a.slug));
  for (const slug of cached) {
    if (!published.has(slug)) fs.rmSync(path.join(ARTICLE_BODY_DIR, `${slug}.md`));
  }
  console.log(`${articles.length} articles, ${slugs.length} bodies downloaded.`);
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) await main();
