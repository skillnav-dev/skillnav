#!/usr/bin/env node
/**
 * Sync mainstream LLM pricing & context window data from OpenRouter's public API
 * into src/data/models-pricing.json.
 *
 * - Zero API key required.
 * - Only writes when model list / pricing actually changes (avoids noisy git diffs).
 * - Optional `--check-links` flag probes URLs in src/data/free-tokens.ts.
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const OUTPUT_PATH = join(ROOT, "src/data/models-pricing.json");
const FREE_TOKENS_PATH = join(ROOT, "src/data/free-tokens.ts");

const OPENROUTER_MODELS_URL = "https://openrouter.ai/api/v1/models";

const PROVIDER_META = {
  openai: { label: "OpenAI", url: "https://platform.openai.com/docs/pricing" },
  anthropic: { label: "Anthropic", url: "https://docs.anthropic.com/en/docs/about-claude/pricing" },
  google: { label: "Google", url: "https://ai.google.dev/gemini-api/docs/pricing" },
  deepseek: { label: "DeepSeek", url: "https://api-docs.deepseek.com/quick_start/pricing" },
  qwen: { label: "Qwen", url: "https://help.aliyun.com/zh/model-studio/models" },
  "x-ai": { label: "xAI", url: "https://docs.x.ai/docs/models" },
  "meta-llama": { label: "Meta", url: "https://openrouter.ai/meta-llama" },
  mistralai: { label: "Mistral", url: "https://mistral.ai/pricing" },
  "z-ai": { label: "Zhipu", url: "https://open.bigmodel.cn/pricing" },
  moonshotai: { label: "Moonshot", url: "https://platform.moonshot.cn/docs/pricing/chat" },
  minimax: { label: "MiniMax", url: "https://platform.minimaxi.com/document/Price" },
};

const SKIP_SUFFIXES = [":extended", ":nitro", ":floor", ":online", ":beta", ":exacto"];
const MAX_PER_PROVIDER = 10;

function toPerMillion(perTokenStr) {
  const n = Number(perTokenStr);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 1_000_000 * 10000) / 10000;
}

function cleanName(rawName, providerLabel) {
  let name = String(rawName || "").trim();
  const colonIdx = name.indexOf(":");
  if (colonIdx > 0 && colonIdx < 24) {
    name = name.slice(colonIdx + 1).trim();
  }
  if (name.toLowerCase().startsWith(providerLabel.toLowerCase() + " ")) {
    // Keep names like "DeepSeek V3" or "Qwen3" intact when meaningful
    if (!["DeepSeek", "Qwen", "Mistral", "MiniMax"].includes(providerLabel)) {
      // keep as-is
    }
  }
  return name;
}

async function fetchModels() {
  const res = await fetch(OPENROUTER_MODELS_URL, {
    headers: { Accept: "application/json", "User-Agent": "skillnav-model-sync/1.0" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    throw new Error(`OpenRouter API returned ${res.status}`);
  }
  const payload = await res.json();
  const raw = Array.isArray(payload?.data) ? payload.data : [];

  const byProvider = new Map();

  for (const m of raw) {
    const id = String(m.id || "");
    if (!id.includes("/")) continue;
    if (SKIP_SUFFIXES.some((s) => id.endsWith(s))) continue;

    const [providerSlug] = id.split("/");
    const meta = PROVIDER_META[providerSlug];
    if (!meta) continue;

    const promptPerMillion = toPerMillion(m.pricing?.prompt);
    const completionPerMillion = toPerMillion(m.pricing?.completion);
    if (promptPerMillion === null || completionPerMillion === null) continue;

    const contextLength = Number(m.context_length) || 0;
    if (contextLength <= 0) continue;

    const isFree = promptPerMillion === 0 && completionPerMillion === 0;
    // Skip dated snapshot duplicates like `-2024-08-06` when cleaner alias exists
    if (/-\d{4}-\d{2}-\d{2}$/.test(id) && !isFree) continue;

    const entry = {
      id,
      name: cleanName(m.name || id, meta.label),
      provider: meta.label,
      providerSlug,
      contextLength,
      promptPerMillion,
      completionPerMillion,
      isFree,
      created: Number(m.created) || 0,
      url: `https://openrouter.ai/${id}`,
      officialPricingUrl: meta.url,
    };

    if (!byProvider.has(providerSlug)) byProvider.set(providerSlug, []);
    byProvider.get(providerSlug).push(entry);
  }

  const selected = [];
  for (const slug of Object.keys(PROVIDER_META)) {
    const list = byProvider.get(slug) || [];
    // Sort newest first, keeping paid mainstream models + up to 2 free models per provider
    list.sort((a, b) => b.created - a.created);
    const paid = list.filter((x) => !x.isFree).slice(0, MAX_PER_PROVIDER - 2);
    const free = list.filter((x) => x.isFree).slice(0, 2);
    selected.push(...paid, ...free);
  }

  // Final stable sort: newest first, then id
  selected.sort((a, b) => b.created - a.created || a.id.localeCompare(b.id));
  return selected;
}

async function checkFreeTokenLinks() {
  if (!existsSync(FREE_TOKENS_PATH)) return [];
  const src = readFileSync(FREE_TOKENS_PATH, "utf-8");
  const urls = [...new Set([...src.matchAll(/url:\s*"(https?:\/\/[^"]+)"/g)].map((m) => m[1]))];
  const broken = [];
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        headers: { "User-Agent": "Mozilla/5.0 (compatible; skillnav-link-check/1.0)" },
        signal: AbortSignal.timeout(15_000),
      });
      // 403/429 are common Cloudflare/bot walls on live pages, only flag 404/410/5xx
      if (res.status === 404 || res.status === 410 || res.status >= 500) {
        broken.push({ url, status: res.status });
      }
    } catch (err) {
      broken.push({ url, status: err?.message || "fetch error" });
    }
  }
  return broken;
}

async function main() {
  const models = await fetchModels();
  if (models.length === 0) {
    throw new Error("Fetched 0 models from OpenRouter — aborting write.");
  }

  let prevModelsJson = "";
  if (existsSync(OUTPUT_PATH)) {
    try {
      const prev = JSON.parse(readFileSync(OUTPUT_PATH, "utf-8"));
      prevModelsJson = JSON.stringify(prev.models || []);
    } catch {
      prevModelsJson = "";
    }
  }

  const nextModelsJson = JSON.stringify(models);
  if (prevModelsJson === nextModelsJson) {
    console.log(`[sync-models] No pricing changes (${models.length} models).`);
  } else {
    const out = {
      updatedAt: new Date().toISOString(),
      source: "openrouter",
      count: models.length,
      models,
    };
    writeFileSync(OUTPUT_PATH, JSON.stringify(out, null, 2) + "\n", "utf-8");
    console.log(`[sync-models] Updated ${OUTPUT_PATH} (${models.length} models).`);
  }

  if (process.argv.includes("--check-links")) {
    const broken = await checkFreeTokenLinks();
    if (broken.length > 0) {
      console.error("[sync-models] Broken free-token links:", JSON.stringify(broken));
      process.exitCode = 1;
    } else {
      console.log("[sync-models] All free-token links healthy.");
    }
  }
}

main().catch((err) => {
  console.error("[sync-models] Error:", err);
  process.exit(1);
});
