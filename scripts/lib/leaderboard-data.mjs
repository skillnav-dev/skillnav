/**
 * Data loaders for the /models/leaderboard sync.
 * - Epoch AI benchmark hub ZIP (CSV, CC BY 4.0)
 * - LMArena leaderboard dataset via Hugging Face datasets-server (CC BY 4.0)
 * - OpenRouter public models API (pricing only)
 */

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const EPOCH_ZIP_URL = "https://epoch.ai/data/benchmark_data.zip";
export const OPENROUTER_MODELS_URL = "https://openrouter.ai/api/v1/models";
const ARENA_FILTER_URL = "https://datasets-server.huggingface.co/filter";
const ARENA_DATASET = "lmarena-ai/leaderboard-dataset";

/** Minimal RFC 4180 CSV parser (handles quotes, escaped quotes, newlines in fields). */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  const [header, ...body] = rows;
  if (!header) return [];
  return body
    .filter((r) => r.some((v) => v !== ""))
    .map((r) => Object.fromEntries(header.map((h, idx) => [h, r[idx] ?? ""])));
}

// Reasoning-effort suffixes such as "(High)" or "(xHigh)" are variants of the same model.
const EFFORT_SUFFIX =
  /\((?:x?high|max|medium|low|minimal|none|unknown|thinking|non-thinking|reasoning)\)/gi;

/** Normalize a model name into a comparable key: "Claude Opus 5.5 (High)" → "claudeopus55". */
export function nameKey(name) {
  return String(name || "")
    .replace(EFFORT_SUFFIX, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

async function fetchWithRetry(url, init = {}, attempts = 3) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, {
        ...init,
        headers: { "User-Agent": "skillnav-leaderboard-sync", ...(init.headers || {}) },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      return res;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
  }
  throw lastErr;
}

/** Download (or reuse a local copy of) the Epoch ZIP and unzip it; returns the directory. */
export async function loadEpochDir(localZip) {
  const dir = mkdtempSync(join(tmpdir(), "epoch-"));
  let zipPath = localZip;
  if (!zipPath) {
    const res = await fetchWithRetry(EPOCH_ZIP_URL);
    zipPath = join(dir, "benchmark_data.zip");
    writeFileSync(zipPath, Buffer.from(await res.arrayBuffer()));
  }
  execFileSync("unzip", ["-o", "-q", zipPath, "-d", join(dir, "data")]);
  return join(dir, "data");
}

export function readEpochCsv(dir, file) {
  const path = join(dir, file);
  if (!existsSync(path)) return null;
  return parseCsv(readFileSync(path, "utf-8"));
}

/** Fetch overall-category rows for one LMArena config (e.g. text, webdev). */
export async function fetchArenaRows(config) {
  const rows = [];
  for (let offset = 0; offset < 5000; offset += 100) {
    const params = new URLSearchParams({
      dataset: ARENA_DATASET,
      config,
      split: "latest",
      where: `"category"='overall'`,
      offset: String(offset),
      length: "100",
    });
    const res = await fetchWithRetry(`${ARENA_FILTER_URL}?${params}`);
    const json = await res.json();
    const batch = (json.rows || []).map((r) => r.row);
    rows.push(...batch);
    if (batch.length < 100 || rows.length >= (json.num_rows_total ?? 0)) break;
  }
  return rows;
}

export async function loadArena(localJson, configs) {
  if (localJson) return JSON.parse(readFileSync(localJson, "utf-8"));
  const out = {};
  for (const cfg of configs) out[cfg] = await fetchArenaRows(cfg);
  return out;
}

export async function loadOpenRouterModels(localJson) {
  if (localJson) return JSON.parse(readFileSync(localJson, "utf-8")).data || [];
  const res = await fetchWithRetry(OPENROUTER_MODELS_URL);
  const json = await res.json();
  return json.data || [];
}
