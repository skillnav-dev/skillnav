#!/usr/bin/env node
/**
 * Daily sync for /models/leaderboard → src/data/models-leaderboard.json
 *
 * Sources (zero API keys):
 * - Epoch AI benchmark hub ZIP (CC BY 4.0): coding / science / office / knowledge benchmarks
 * - LMArena leaderboard dataset on Hugging Face (CC BY 4.0): blind human preference
 * - OpenRouter public models API: prices (display only, never affect rank)
 *
 * Benchmarks, domains and weights live in config/models-leaderboard.json.
 *
 * Flags (for offline runs): --epoch-zip <path> --arena-json <path> --openrouter-json <path>
 *                           --dry-run (print summary, don't write)
 */

import { billing } from "./lib/price-window.mjs";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadEpochDir,
  readEpochCsv,
  loadArena,
  loadOpenRouterModels,
  nameKey,
} from "./lib/leaderboard-data.mjs";
import { transformValue, scoreModels } from "./lib/leaderboard-score.mjs";
import { recordModelChanges } from "./lib/model-changes.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const CONFIG_PATH = join(ROOT, "config/models-leaderboard.json");
const OUTPUT_PATH = argValue("--out") || join(ROOT, "src/data/models-leaderboard.json");

function argValue(name) {
  const idx = process.argv.indexOf(name);
  return idx > 0 ? process.argv[idx + 1] : undefined;
}

const round = (n, d = 4) => Math.round(n * 10 ** d) / 10 ** d;

/** Collect best raw score per Epoch model group for each Epoch benchmark. */
function collectEpoch(dir, config) {
  const metaRows = readEpochCsv(dir, "model_metadata.csv") || [];
  const versionMeta = new Map(metaRows.filter((r) => r.model_version).map((r) => [r.model_version, r]));
  const groups = new Map(); // group → { meta, raw: Map(benchId → raw) }

  for (const b of config.benchmarks.filter((x) => x.file)) {
    const rows = readEpochCsv(dir, b.file);
    if (!rows) {
      console.warn(`[leaderboard] missing file ${b.file}, skipping ${b.id}`);
      continue;
    }
    for (const r of rows) {
      const version = r["Model version"];
      const meta = versionMeta.get(version);
      if (!meta || !meta.model_group) continue;
      // Results served by an older fallback model are not the model's own.
      if (/fallback/i.test(version) || /fallback/i.test(r.Name || "")) continue;
      const raw = Number(r[b.column]);
      if (!Number.isFinite(raw) || r[b.column] === "") continue;
      const g = groups.get(meta.model_group) || { meta, raw: new Map() };
      // Best result across reasoning-effort variants of the same model.
      if (!g.raw.has(b.id) || raw > g.raw.get(b.id)) g.raw.set(b.id, raw);
      groups.set(meta.model_group, g);
    }
  }
  return groups;
}

/** Attach LMArena ratings (best variant per model) to Epoch model groups. */
function attachArena(groups, arena, config) {
  const byKey = new Map([...groups.keys()].map((g) => [nameKey(g), g]));
  for (const [alias, target] of Object.entries(config.aliases || {})) byKey.set(nameKey(alias), target);
  let matched = 0;
  for (const b of config.benchmarks.filter((x) => x.arenaConfig)) {
    for (const row of arena[b.arenaConfig] || []) {
      const group = byKey.get(nameKey(row.model_name));
      if (!group || !groups.has(group) || !Number.isFinite(row.rating)) continue;
      const g = groups.get(group);
      if (!g.raw.has(b.id) || row.rating > g.raw.get(b.id)) g.raw.set(b.id, row.rating);
      if (!g.license && row.license) g.license = row.license;
      matched++;
    }
  }
  return matched;
}

function buildPriceIndex(openrouterModels, config) {
  const byKey = new Map();
  for (const m of openrouterModels) {
    if (!m.id || m.id.includes(":")) continue;
    const price = billing(m.pricing);
    if (!price || price.requestUsd) continue;
    const prompt = Number(m.pricing?.prompt);
    const completion = Number(m.pricing?.completion);
    if (!Number.isFinite(prompt) || !Number.isFinite(completion) || prompt < 0) continue;
    const name = String(m.name || "").replace(/^[^:]{1,24}:\s*/, "");
    const entry = {
      openrouterId: m.id,
      prompt: round(prompt * 1e6),
      completion: round(completion * 1e6),
      cacheRead: Number.isFinite(Number(m.pricing?.input_cache_read))
        ? round(Number(m.pricing.input_cache_read) * 1e6)
        : null,
    };
    for (const k of [nameKey(name), nameKey(m.id.split("/")[1])]) if (!byKey.has(k)) byKey.set(k, entry);
  }
  const byId = new Map([...byKey.values()].map((e) => [e.openrouterId, e]));
  return (group) => {
    const override = config.openrouterOverrides?.[group];
    if (override) return byId.get(override) || null;
    return byKey.get(nameKey(group)) || null;
  };
}

async function main() {
  const config = JSON.parse(readFileSync(CONFIG_PATH, "utf-8"));
  const dryRun = process.argv.includes("--dry-run");
  const arenaConfigs = config.benchmarks.filter((b) => b.arenaConfig).map((b) => b.arenaConfig);

  const epochDir = await loadEpochDir(argValue("--epoch-zip"));
  const groups = collectEpoch(epochDir, config);
  const arena = await loadArena(argValue("--arena-json"), arenaConfigs);
  const arenaMatched = attachArena(groups, arena, config);
  const priceOf = buildPriceIndex(await loadOpenRouterModels(argValue("--openrouter-json")), config);

  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - config.maxAgeMonths);
  const cutoffStr = cutoff.toISOString().slice(0, 10);

  // Pool: recent models with enough results; reference set anchors the 50 ± 15 scale.
  const values = new Map();
  const referenceKeys = new Set();
  for (const [group, g] of groups) {
    if (!g.meta.date || g.meta.date < cutoffStr) continue;
    if (g.raw.size < config.minEvalsInPool) continue;
    const row = new Map();
    for (const b of config.benchmarks) {
      const raw = g.raw.get(b.id);
      if (raw != null) row.set(b.id, transformValue(raw, b.transform));
    }
    values.set(group, row);
    if (g.raw.size >= config.minEvalsForReference) referenceKeys.add(group);
  }

  const { scores, activeBenchmarks } = scoreModels(values, config.benchmarks, config.domains, referenceKeys);
  const benchById = Object.fromEntries(config.benchmarks.map((b) => [b.id, b]));

  const models = [];
  for (const [group, s] of scores) {
    const g = groups.get(group);
    const evals = [...g.raw.entries()]
      .filter(([id]) => activeBenchmarks.has(id))
      .map(([id, raw]) => ({ id, raw: round(raw) }));
    const orgs = new Set(evals.map((e) => benchById[e.id].org));
    const access = g.meta.accessibility || "";
    const isOpen = /open weights/i.test(access) || (g.license && !/proprietary/i.test(g.license));
    const price = priceOf(group);

    const reasons = [];
    for (const d of config.domains) {
      if (s.domains[d.id].evals < d.minEvals) reasons.push(`${d.label}评测不足 ${d.minEvals} 项`);
    }
    if (orgs.size < config.minEvalOrgsForRank) reasons.push(`评测机构少于 ${config.minEvalOrgsForRank} 家`);
    if (!price && !isOpen) reasons.push("没有公开 API 价格或开放权重");

    models.push({
      key: nameKey(group),
      name: group,
      organization: String(g.meta.organization || "").split(",")[0].trim(),
      isChinese: /china/i.test(g.meta.country || ""),
      isOpen: Boolean(isOpen),
      releaseDate: g.meta.date,
      score: s.score,
      domains: s.domains,
      coverage: evals.length,
      evals,
      price,
      rank: null,
      unrankedReason: reasons.length ? reasons.join("；") : null,
    });
  }

  models.sort((a, b) => b.score - a.score);
  let rank = 0;
  for (const m of models) if (!m.unrankedReason) m.rank = ++rank;

  // Value index: score per blended $ (input:output = 3:1), best ranked model = 100.
  const priced = models.filter((m) => m.rank && m.price && m.price.prompt > 0);
  const valueOf = (m) => m.score / ((3 * m.price.prompt + m.price.completion) / 4);
  const best = Math.max(...priced.map(valueOf), 0);
  for (const m of models) {
    m.valueIndex = best > 0 && priced.includes(m) ? Math.round((valueOf(m) / best) * 1000) / 10 : null;
  }

  // Keep every ranked model plus the strongest unranked ones (shown as "暂不排名").
  const unrankedShown = models.filter((m) => !m.rank && m.coverage >= 6).slice(0, config.maxUnrankedShown);
  const shown = models.filter((m) => m.rank || unrankedShown.includes(m));

  const benchmarks = config.benchmarks
    .filter((b) => activeBenchmarks.has(b.id))
    .map(({ id, name, domain, org, url }) => ({
      id,
      name,
      domain,
      org,
      url,
      models: shown.filter((m) => m.evals.some((e) => e.id === id)).length,
    }));

  const payload = {
    updatedAt: new Date().toISOString(),
    methodVersion: config.methodVersion,
    domains: config.domains.map(({ id, label, weight }) => ({ id, label, weight })),
    dataSources: config.dataSources,
    benchmarks,
    models: shown,
  };

  const ranked = models.filter((m) => m.rank).length;
  console.log(
    `[leaderboard] pool=${values.size} reference=${referenceKeys.size} ranked=${ranked} ` +
      `unranked=${models.length - ranked} benchmarks=${benchmarks.length} arenaMatches=${arenaMatched} ` +
      `priced=${models.filter((m) => m.price).length}`
  );
  for (const m of models.slice(0, 15)) {
    console.log(`  ${String(m.rank ?? "-").padStart(3)} ${m.score.toFixed(1)} ${m.name} (${m.coverage} evals)`);
  }
  if (ranked < 10) throw new Error(`Only ${ranked} ranked models — refusing to write a thin leaderboard.`);
  if (dryRun && !argValue("--out")) return;

  const prev = existsSync(OUTPUT_PATH) ? JSON.parse(readFileSync(OUTPUT_PATH, "utf-8")) : null;
  const strip = (p) => JSON.stringify({ ...p, updatedAt: undefined });
  if (prev && strip(prev) === strip(payload)) {
    console.log("[leaderboard] no changes");
    return;
  }
  writeFileSync(OUTPUT_PATH, JSON.stringify(payload, null, 2) + "\n", "utf-8");
  console.log(`[leaderboard] wrote ${OUTPUT_PATH}`);
  // A trial run with --out leaves the site's own data alone.
  if (!argValue("--out")) recordModelChanges();
}

main().catch((err) => {
  console.error("[leaderboard] failed:", err);
  process.exit(1);
});
