#!/usr/bin/env node
/**
 * Checks the affiliate registry (src/data/affiliate-programs.ts) before a
 * link goes live, and weekly afterwards:
 *
 * - every program id matches a free-token row, otherwise its link shows
 *   nowhere (upstream sync can drop a row, e.g. siliconflow / z-ai-zhipu-ai);
 * - every live program has an https referral URL that still answers;
 * - no referral URL is hard-coded anywhere else under src/.
 *
 * Usage: node scripts/check-affiliate.mjs [--offline]
 * Exits 1 on any problem.
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const REGISTRY = join(ROOT, "src/data/affiliate-programs.ts");
const FREE_TOKENS_TS = join(ROOT, "src/data/free-tokens.ts");
const FREE_TOKENS_JSON = join(ROOT, "src/data/free-tokens-synced.json");
const offline = process.argv.includes("--offline");

function parsePrograms(src) {
  const start = src.indexOf("export const AFFILIATE_PROGRAMS");
  const body = src.slice(start, src.indexOf("export const AFFILIATE_OVERRIDES", start));
  return body
    .split(/\n\s*\{\n/)
    .slice(1)
    .map((block) => ({
      id: block.match(/\bid:\s*"([^"]+)"/)?.[1],
      status: block.match(/\bstatus:\s*"([^"]+)"/)?.[1],
      url: block.match(/\burl:\s*"([^"]+)"/)?.[1],
    }))
    .filter((p) => p.id);
}

function freeTokenIds() {
  const ids = new Set();
  for (const m of readFileSync(FREE_TOKENS_TS, "utf-8").matchAll(/\bid:\s*"([^"]+)"/g)) ids.add(m[1]);
  for (const item of JSON.parse(readFileSync(FREE_TOKENS_JSON, "utf-8")).items ?? []) ids.add(item.id);
  return ids;
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (/\.(ts|tsx|json)$/.test(name)) yield full;
  }
}

async function probe(url) {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; skillnav-link-check/1.0)" },
      signal: AbortSignal.timeout(15_000),
    });
    return res.status === 404 || res.status === 410 || res.status >= 500 ? `HTTP ${res.status}` : null;
  } catch (err) {
    return err?.message || "fetch error";
  }
}

async function main() {
  const programs = parsePrograms(readFileSync(REGISTRY, "utf-8"));
  const rows = freeTokenIds();
  const problems = [];

  for (const p of programs) {
    if (!rows.has(p.id)) problems.push(`${p.id}: no free-token row with this id, the link would show nowhere`);
    if (p.status === "live" && !p.url?.startsWith("https://")) problems.push(`${p.id}: live without an https url`);
  }

  const liveUrls = programs.filter((p) => p.status === "live" && p.url).map((p) => p.url);
  for (const file of walk(join(ROOT, "src"))) {
    if (file === REGISTRY) continue;
    const text = readFileSync(file, "utf-8");
    for (const url of liveUrls) {
      if (text.includes(url)) problems.push(`${relative(ROOT, file)}: hard-codes ${url}; use AFFILIATE_OVERRIDES`);
    }
  }

  if (!offline) {
    for (const p of programs.filter((x) => x.status === "live" && x.url)) {
      const err = await probe(p.url);
      if (err) problems.push(`${p.id}: ${p.url} -> ${err}`);
    }
  }

  const live = programs.filter((p) => p.status === "live").length;
  console.log(`[check-affiliate] ${programs.length} programs, ${live} live.`);
  if (problems.length) {
    for (const line of problems) console.error(`[check-affiliate] ${line}`);
    process.exit(1);
  }
  console.log("[check-affiliate] OK");
}

main();
