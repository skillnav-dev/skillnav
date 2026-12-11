#!/usr/bin/env node
/**
 * Weekly liveness check for /hackeragain sites.
 * Only flags entries marked `status: "online"` (ignores already-marked `unverified` entries).
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE_PATH = join(__dirname, "../src/data/hackeragain-sites.ts");

async function main() {
  const src = readFileSync(FILE_PATH, "utf-8");
  const blocks = src.split(/(?=\{\s*\n\s*slug:)/g).slice(1);
  const targets = [];

  for (const block of blocks) {
    const slug = block.match(/slug:\s*"([^"]+)"/)?.[1];
    const url = block.match(/url:\s*"(https?:\/\/[^"]+)"/)?.[1];
    const status = block.match(/status:\s*"([^"]+)"/)?.[1] || "online";
    if (slug && url && status !== "unverified") {
      targets.push({ slug, url });
    }
  }

  const results = await Promise.all(
    targets.map(async (t) => {
      try {
        const res = await fetch(t.url, {
          redirect: "follow",
          headers: { "User-Agent": "Mozilla/5.0 (compatible; skillnav-link-check/1.0)" },
          signal: AbortSignal.timeout(15_000),
        });
        const ok = res.status < 400 || res.status === 403 || res.status === 429;
        return { ...t, status: res.status, ok };
      } catch (err) {
        return { ...t, status: err?.cause?.code || err?.name || "fetch error", ok: false };
      }
    })
  );

  const broken = results.filter((r) => !r.ok);
  console.log(`[check-hackeragain] Checked ${results.length} online sites — ${broken.length} broken.`);
  if (broken.length > 0) {
    for (const b of broken) {
      console.error(`  ✗ ${b.slug} (${b.url}) -> ${b.status}`);
    }
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[check-hackeragain] Error:", err);
  process.exit(1);
});
