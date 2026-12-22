/**
 * Offline audit of MCP category evidence. Report only.
 *
 * Pure functions: no DB, network, env or file access. The report describes the
 * rows passed in, not production, and never proposes a category to write. A
 * stored category that equals the keyword result may still be a human choice,
 * so its origin is always reported as unknown.
 */

import { categorize } from "./categorize.mjs";

// Seed-era MCP categories → unified categories (same pairs as reclassify-all.mjs)
export const SEED_CATEGORY_MAP = {
  "文件系统": "数据与存储",
  "数据库": "数据与存储",
  "Web & API": "平台与服务",
  "AI & LLM": "AI 与智能体",
  "开发工具": "编码与调试",
};

// docs/plans/content-quality-system.md lists monitoring under DevOps
const SPEC_MONITORING = { category: "DevOps", pattern: /monitor|监控/i };

/**
 * @param {{slug?: string, name?: string|null, name_zh?: string|null,
 *   description?: string|null, description_zh?: string|null,
 *   category?: string|null, tags?: string[]|null}} row
 * @param {string} [seedCategory] Raw category from the repo seed, if any
 */
export function auditMcpCategory(row, seedCategory) {
  const tags = Array.isArray(row.tags) ? row.tags : [];
  const description = [row.description, row.description_zh].filter(Boolean).join(" ");

  const evidence = [
    { basis: "keywords", category: categorize(row.name || "", tags, description) },
  ];
  if (seedCategory) {
    evidence.push({ basis: "seed", category: SEED_CATEGORY_MAP[seedCategory] ?? seedCategory });
  }
  const text = [row.name, row.name_zh, description, ...tags].filter(Boolean).join(" ");
  if (SPEC_MONITORING.pattern.test(text)) {
    evidence.push({ basis: "spec-monitoring", category: SPEC_MONITORING.category });
  }

  const storedCategory = row.category || null;
  return {
    slug: row.slug ?? null,
    storedCategory,
    storedOrigin: "unknown",
    evidence,
    evidenceConflict: new Set(evidence.map((e) => e.category)).size > 1,
    differsFromStored: evidence
      .filter((e) => e.category !== storedCategory)
      .map((e) => e.basis),
  };
}

/**
 * @param {Array<object>} rows
 * @param {Record<string, string>} [seedCategories] slug → raw seed category
 */
export function auditMcpCategories(rows, seedCategories = {}) {
  const entries = rows.map((row) => auditMcpCategory(row, seedCategories[row.slug]));
  return {
    scope: "input-rows-only",
    total: entries.length,
    conflicts: entries.filter((e) => e.evidenceConflict).length,
    entries,
  };
}
