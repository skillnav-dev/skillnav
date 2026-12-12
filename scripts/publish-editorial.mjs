#!/usr/bin/env node
/**
 * Publish editorial articles kept as Markdown in content/editorial/*.md.
 * Runs in CI (.github/workflows/publish-editorial.yml) on push to main, so a
 * cloud session without DB credentials can ship an article through a PR.
 *
 * File format: front matter between `---` lines (flat `key: value`), then the
 * Chinese body (content_zh). Required keys: slug, title, title_zh, summary,
 * summary_zh. Optional: article_type (analysis|guide|tutorial, default
 * analysis), status (published|draft, default published), source_url,
 * published_at (ISO), relevance_score (default 4).
 *
 * Usage:
 *   node scripts/publish-editorial.mjs [--dry-run] [file ...]   # default: all files
 */

import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { validateEnv } from "./lib/validate-env.mjs";

const DIR = "content/editorial";
const REQUIRED = ["slug", "title", "title_zh", "summary", "summary_zh"];
const TYPES = new Set(["analysis", "guide", "tutorial"]);
const MIN_BODY_CHARS = 200; // ops manual §5.3: under 200 Chinese chars never ships

/** Parses flat front matter; values may be wrapped in double quotes. */
export function parseEditorial(text, file) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: missing front matter`);
  const meta = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([a-z_]+):\s*(.*)$/);
    if (!kv) continue;
    meta[kv[1]] = kv[2].trim().replace(/^"(.*)"$/, "$1");
  }
  const body = m[2].trim();
  const missing = REQUIRED.filter((k) => !meta[k]);
  if (missing.length) throw new Error(`${file}: missing ${missing.join(", ")}`);
  if (meta.slug !== basename(file, ".md")) throw new Error(`${file}: slug must match file name`);
  if (body.length < MIN_BODY_CHARS) throw new Error(`${file}: body under ${MIN_BODY_CHARS} chars`);
  const type = meta.article_type || "analysis";
  if (!TYPES.has(type)) throw new Error(`${file}: bad article_type ${type}`);
  return {
    slug: meta.slug,
    title: meta.title,
    title_zh: meta.title_zh,
    summary: meta.summary,
    summary_zh: meta.summary_zh,
    content: `## Summary\n\n${meta.summary}\n\nThe full article is in Chinese.`,
    content_zh: body,
    source: "manual",
    source_url: meta.source_url || `https://skillnav.dev/articles/${meta.slug}`,
    article_type: type,
    content_tier: "editorial",
    reading_time: Math.max(1, Math.ceil(body.length / 1500)),
    relevance_score: Number(meta.relevance_score || 4),
    status: meta.status === "draft" ? "draft" : "published",
    published_at: meta.published_at || new Date().toISOString(),
  };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const isArticle = (f) => f.endsWith(".md") && basename(f) !== "README.md";
  const files = args.filter(isArticle);
  const targets = files.length
    ? files
    : readdirSync(DIR).filter(isArticle).map((f) => join(DIR, f));

  const records = targets.map((f) => parseEditorial(readFileSync(f, "utf8"), f));
  for (const r of records) console.log(`${r.status}  /articles/${r.slug}  ${r.title_zh}`);
  if (dryRun || !records.length) return;

  validateEnv(["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]);
  const { createAdminClient } = await import("./lib/supabase-admin.mjs");
  const supabase = createAdminClient();
  for (const r of records) {
    // Keep the original publish date when an article is edited later.
    const { data: existing } = await supabase
      .from("articles")
      .select("published_at")
      .eq("source_url", r.source_url)
      .maybeSingle();
    if (existing?.published_at) r.published_at = existing.published_at;
    const { error } = await supabase.from("articles").upsert(r, { onConflict: "source_url" });
    if (error) throw new Error(`${r.slug}: ${error.message}`);
    console.log(`Upserted ${r.slug}`);
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
