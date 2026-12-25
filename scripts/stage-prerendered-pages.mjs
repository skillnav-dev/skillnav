#!/usr/bin/env node
/**
 * Moves prerendered article and MCP pages from the OpenNext cache into the
 * static assets, where the Worker serves them without rendering.
 *
 * Runs between `opennextjs-cloudflare build` and `deploy`. Moved entries are
 * removed from the cache output, because each deploy uploads that folder to R2
 * under a new build ID and never deletes the old copies.
 *
 * Usage: node scripts/stage-prerendered-pages.mjs [project root]
 */

import fs from "node:fs";
import path from "node:path";
import { PAGES_DIR, pageAsset } from "../src/lib/prerendered-page.mjs";

const root = path.resolve(process.argv[2] ?? ".");
const out = path.join(root, ".open-next");
const assetsDir = path.join(out, "assets");
const buildId = fs.readFileSync(path.join(root, ".next/BUILD_ID"), "utf8").trim();

// Workers Free allows 20,000 static files per version.
const MAX_ASSET_FILES = 20_000;
const WARN_ASSET_FILES = 16_000;

function* walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(file);
    else yield file;
  }
}

function writeAsset(pathname, kind, content) {
  const file = path.join(assetsDir, pageAsset(pathname, kind));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

const manifest = JSON.parse(
  fs.readFileSync(path.join(root, ".next/prerender-manifest.json"), "utf8"),
);
const missing = new Set(
  Object.keys(manifest.routes).filter((route) => pageAsset(route, "html.txt")),
);
const expected = missing.size;
let skipped = 0;

fs.rmSync(path.join(assetsDir, PAGES_DIR), { recursive: true, force: true });

for (const file of walk(path.join(out, "cache", buildId))) {
  // OpenNext stores entries as <cache>/<build>/<kind>/<hash>/$/<route>.cache
  const route = file.split(`${path.sep}$${path.sep}`).pop().replace(/\.cache$/, "");
  const pathname = `/${route.split(path.sep).join("/").replace(/^\//, "")}`;
  if (!missing.has(pathname)) continue;
  const page = JSON.parse(fs.readFileSync(file, "utf8"));
  // Unpublished while building: keep the 404 or redirect in the page cache.
  if ((page.meta?.status ?? 200) !== 200) {
    missing.delete(pathname);
    skipped += 1;
    continue;
  }
  if (page.type !== "app" || !page.html || !page.rsc) {
    throw new Error(`Unexpected cache entry for ${pathname}`);
  }
  writeAsset(pathname, "html.txt", page.html);
  writeAsset(pathname, "rsc.txt", page.rsc);
  writeAsset(pathname, "segments.json", JSON.stringify(page.segmentData ?? {}));
  fs.rmSync(file);
  missing.delete(pathname);
}

// The build also saved the database answer behind each of these pages. Nothing
// reads them any more, and every entry would be one more R2 upload.
const PAGE_READ = /\/rest\/v1\/(?:articles|mcp_servers|tool_permissions)\?.*\bslug=eq\./;
for (const file of walk(path.join(out, "cache/__fetch", buildId))) {
  const entry = JSON.parse(fs.readFileSync(file, "utf8"));
  if (PAGE_READ.test(entry.data?.url ?? "")) fs.rmSync(file);
}

if (expected === 0 || missing.size > 0) {
  console.error(
    `Staged ${expected - missing.size} of ${expected} pages.`,
    [...missing].slice(0, 5),
  );
  process.exit(1);
}

const files = [...walk(assetsDir)].length;
if (files > MAX_ASSET_FILES) {
  console.error(`${files} static files, over the limit of ${MAX_ASSET_FILES}.`);
  process.exit(1);
}
if (files > WARN_ASSET_FILES) {
  console.log(`::warning::${files} static files; the limit is ${MAX_ASSET_FILES}.`);
}
console.log(`Staged ${expected - skipped} pages (${files} static files in total).`);
