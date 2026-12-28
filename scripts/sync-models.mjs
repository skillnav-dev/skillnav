#!/usr/bin/env node
/**
 * Daily upstream sync for /models:
 * 1. Model pricing & context window from OpenRouter public API → src/data/models-pricing.json
 * 2. Permanent free LLM APIs from mnfst/awesome-free-llm-apis (CC0-1.0) → src/data/free-tokens-synced.json
 *
 * Also records which models' prices changed today (src/data/model-changes.json, for the sitemap).
 *
 * - Zero API key required.
 * - Only writes files when content actually changes (avoids noisy git diffs).
 * - Optional `--check-links` flag probes domestic/extra URLs in src/data/free-tokens.ts.
 */

import { rankedModelIds, selectModels } from "./lib/select-models.mjs";
import { billing, extendHistory, priceDay } from "./lib/price-window.mjs";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { recordModelChanges } from "./lib/model-changes.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const MODELS_OUTPUT_PATH = join(ROOT, "src/data/models-pricing.json");
const LEADERBOARD_PATH = join(ROOT, "src/data/models-leaderboard.json");
const FREE_OUTPUT_PATH = join(ROOT, "src/data/free-tokens-synced.json");
const FREE_TOKENS_TS_PATH = join(ROOT, "src/data/free-tokens.ts");

const OPENROUTER_MODELS_URL = "https://openrouter.ai/api/v1/models";
const FREE_APIS_UPSTREAM_URL =
  "https://raw.githubusercontent.com/mnfst/awesome-free-llm-apis/main/data.json";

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
  "bytedance-seed": { label: "ByteDance Seed", url: "https://www.volcengine.com/product/ark" },
  baidu: { label: "Baidu", url: "https://cloud.baidu.com/product/wenxinworkshop" },
  tencent: { label: "Tencent", url: "https://cloud.tencent.com/product/hunyuan" },
  stepfun: { label: "StepFun", url: "https://platform.stepfun.com/" },
  xiaomi: { label: "Xiaomi", url: "https://mimo.mi.com/docs/en-US/news/previous-news/billing" },
  nvidia: { label: "NVIDIA", url: "https://openrouter.ai/nvidia" },
  thinkingmachines: {
    label: "Thinking Machines",
    url: "https://openrouter.ai/thinkingmachines",
  },
};

// OpenRouter has listed some makers under more than one prefix.
const PROVIDER_ALIASES = { "stepfun-ai": "stepfun", meta: "meta-llama" };

// Listed only when a model of theirs is ranked, so the rest of their catalog
// neither fills the table nor pushes out models already shown (Llama).
const RANKED_ONLY_PREFIXES = new Set(["meta", "nvidia", "thinkingmachines"]);

const SKIP_SUFFIXES = [":extended", ":nitro", ":floor", ":online", ":beta", ":exacto"];

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function cleanName(rawName) {
  let name = String(rawName || "").trim();
  const colonIdx = name.indexOf(":");
  if (colonIdx > 0 && colonIdx < 24) {
    name = name.slice(colonIdx + 1).trim();
  }
  return name;
}

function writeJsonIfChanged(filePath, keyToCompare, nextPayload) {
  let prevStr = "";
  if (existsSync(filePath)) {
    try {
      const prev = JSON.parse(readFileSync(filePath, "utf-8"));
      prevStr = JSON.stringify(prev[keyToCompare] ?? null);
    } catch {
      prevStr = "";
    }
  }
  const nextStr = JSON.stringify(nextPayload[keyToCompare] ?? null);
  if (prevStr === nextStr) {
    return false;
  }
  writeFileSync(filePath, JSON.stringify(nextPayload, null, 2) + "\n", "utf-8");
  return true;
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

  // Written by sync-leaderboard.mjs, which runs after this script: a model
  // ranked for the first time today is guaranteed a row from tomorrow.
  const rankedIds = rankedModelIds(
    JSON.parse(readFileSync(LEADERBOARD_PATH, "utf-8")),
  );
  if (rankedIds.size === 0) {
    throw new Error("No ranked models in models-leaderboard.json — aborting.");
  }
  const entries = [];

  for (const m of raw) {
    const id = String(m.id || "");
    if (!id.includes("/")) continue;
    if (SKIP_SUFFIXES.some((s) => id.endsWith(s))) continue;

    const [rawPrefix] = id.split("/");
    const providerSlug = PROVIDER_ALIASES[rawPrefix] ?? rawPrefix;
    const meta = PROVIDER_META[providerSlug];
    if (!meta) continue;

    const price = billing(m.pricing);
    if (!price) continue;

    const contextLength = Number(m.context_length) || 0;
    if (contextLength <= 0) continue;

    const { isFree } = price;
    const isDatedSnapshot = /-\d{4}-\d{2}-\d{2}$/.test(id);
    if (isDatedSnapshot && !isFree && !rankedIds.has(id)) continue;

    entries.push({
      id,
      name: cleanName(m.name || id),
      provider: meta.label,
      providerSlug,
      contextLength,
      ...price,
      created: Number(m.created) || 0,
      url: `https://openrouter.ai/${id}`,
      officialPricingUrl: meta.url,
      rankedOnly: RANKED_ONLY_PREFIXES.has(rawPrefix),
    });
  }

  // Usually a maker missing from PROVIDER_META, or a model gone from OpenRouter.
  const known = new Set(entries.map((e) => e.id));
  const missing = [...rankedIds].filter((id) => !known.has(id));
  if (missing.length > 0) {
    console.warn(`[sync-models] Ranked but not listed: ${missing.join(", ")}`);
  }
  return selectModels(entries, rankedIds);
}

async function fetchFreeTokenProviders() {
  const res = await fetch(FREE_APIS_UPSTREAM_URL, {
    headers: { Accept: "application/json", "User-Agent": "skillnav-model-sync/1.0" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    throw new Error(`mnfst/awesome-free-llm-apis returned ${res.status}`);
  }
  const payload = await res.json();
  const rawProviders = Array.isArray(payload?.providers) ? payload.providers : [];
  const lastUpdated = String(payload?.lastUpdated || new Date().toISOString().slice(0, 10));

  const items = rawProviders
    .filter((p) => p?.name && p?.url)
    .map((p) => {
      const modelList = Array.isArray(p.models) ? p.models : [];
      const topModelNames = modelList
        .slice(0, 3)
        .map((m) => String(m.name || m.id || "").split("/").pop())
        .filter(Boolean);
      const modelsSummary =
        topModelNames.length > 0
          ? `${topModelNames.join(" / ")}${modelList.length > 3 ? ` 等 ${modelList.length} 款` : ""}`
          : "多款开源/托管模型";

      const country = String(p.country || "").toUpperCase();
      const region = country === "CN" ? "国内" : "海外";

      return {
        id: slugify(p.name),
        provider: String(p.name).trim(),
        models: modelsSummary,
        quota: String(p.description || "").trim(),
        region,
        lastVerified: lastUpdated,
        url: String(p.url).trim(),
        baseUrl: p.baseUrl ? String(p.baseUrl).trim() : undefined,
        modelCount: modelList.length,
        source: "mnfst/awesome-free-llm-apis",
      };
    });

  return { lastUpdated, items };
}

async function checkExtraLinks() {
  if (!existsSync(FREE_TOKENS_TS_PATH)) return [];
  const src = readFileSync(FREE_TOKENS_TS_PATH, "utf-8");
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
  const [models, freeData] = await Promise.all([
    fetchModels(),
    fetchFreeTokenProviders().catch(async () => {
      console.warn("[sync-models] Free quota discovery failed, retrying once.");
      await new Promise(resolve => setTimeout(resolve, 2000));
      return fetchFreeTokenProviders();
    }),
  ]);

  if (models.length === 0) {
    throw new Error("Fetched 0 models from OpenRouter — aborting.");
  }
  if (freeData.items.length === 0) {
    throw new Error("Fetched 0 providers from mnfst/awesome-free-llm-apis — aborting.");
  }

  const before = JSON.parse(readFileSync(MODELS_OUTPUT_PATH, "utf8"));
  const historyFile = join(ROOT, "src/data/price-history.json");
  const history = JSON.parse(readFileSync(historyFile, "utf8"));
  const next = {
    updatedAt: new Date().toISOString(),
    source: "openrouter",
    count: models.length,
    models,
  };
  const updated = extendHistory(history, before, next);
  if (updated !== history) writeFileSync(historyFile, JSON.stringify(updated) + "\n");
  // Even an unchanged list proves the daily check happened.
  const modelsChanged = writeJsonIfChanged(MODELS_OUTPUT_PATH, priceDay(before.updatedAt) !== priceDay(next.updatedAt) ? "updatedAt" : "models", next);
  console.log(
    modelsChanged
      ? `[sync-models] Updated ${MODELS_OUTPUT_PATH} (${models.length} models).`
      : `[sync-models] No model pricing changes (${models.length} models).`
  );
  recordModelChanges();

  const freeChanged = writeJsonIfChanged(FREE_OUTPUT_PATH, "items", {
    updatedAt: new Date().toISOString(),
    upstreamLastUpdated: freeData.lastUpdated,
    source: "mnfst/awesome-free-llm-apis",
    license: "CC0-1.0",
    count: freeData.items.length,
    items: freeData.items,
  });
  console.log(
    freeChanged
      ? `[sync-models] Updated ${FREE_OUTPUT_PATH} (${freeData.items.length} free providers).`
      : `[sync-models] No free-token upstream changes (${freeData.items.length} providers).`
  );

  if (process.argv.includes("--check-links")) {
    const broken = await checkExtraLinks();
    if (broken.length > 0) {
      console.error("[sync-models] Broken extra free-token links:", JSON.stringify(broken));
      process.exitCode = 1;
    } else {
      console.log("[sync-models] All extra free-token links healthy.");
    }
  }
}

main().catch((err) => {
  console.error("[sync-models] Error:", err);
  process.exit(1);
});
