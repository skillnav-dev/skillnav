import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CATEGORY_KEYWORDS, categorize } from "./categorize.mjs";
import { SEED_CATEGORY_MAP, auditMcpCategories, auditMcpCategory } from "./mcp-category.mjs";

// Repo files are read as text. Importing the scripts would run their entry points.
const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

const SEED_CATEGORY = "开发工具";

// Synthetic row using the repo seed copy, not production data.
const sentry = (over = {}) => ({
  id: "synthetic-id",
  slug: "sentry",
  source: "manual",
  name: "Sentry",
  name_zh: "Sentry 错误监控",
  description: "Search and analyze error reports from Sentry for debugging.",
  description_zh: "搜索和分析 Sentry 错误报告，辅助调试。",
  category: SEED_CATEGORY,
  tags: [],
  ...over,
});

test("fixture matches both repo seeds", () => {
  for (const path of ["scripts/migrate-mcp-to-db.mjs", "src/data/mcp-servers.ts"]) {
    const block = read(path).match(/slug: "sentry",[\s\S]*?\n  \}/)?.[0] ?? "";
    const row = sentry();
    for (const line of [
      `name: "${row.name}"`,
      `nameZh: "${row.name_zh}"`,
      `description: "${row.description}"`,
      `descriptionZh: "${row.description_zh}"`,
      `category: "${SEED_CATEGORY}"`,
    ]) {
      assert.ok(block.includes(line), `${path}: ${line}`);
    }
  }
});

test("seed map agrees with reclassify-all.mjs", () => {
  const source = read("scripts/reclassify-all.mjs");
  for (const [from, to] of Object.entries(SEED_CATEGORY_MAP)) {
    assert.ok(source.includes(`"${from}": "${to}"`), from);
  }
});

test("keywords put monitoring under security while the spec puts it under DevOps", () => {
  const devopsRow = read("docs/plans/content-quality-system.md")
    .split("\n")
    .find((line) => line.startsWith("| DevOps | `devops` |"));
  assert.match(devopsRow ?? "", /监控.*monitoring/);

  for (const keyword of ["sentry", "monitoring"]) {
    assert.ok(CATEGORY_KEYWORDS["安全与合规"].includes(keyword), keyword);
    assert.ok(!CATEGORY_KEYWORDS["DevOps"].includes(keyword), keyword);
  }
  assert.equal(categorize("Monitoring", ["monitoring"], ""), "安全与合规");
});

test("Sentry evidence conflicts three ways: keywords, seed and spec", () => {
  const entry = auditMcpCategory(sentry(), SEED_CATEGORY);
  assert.deepEqual(entry.evidence, [
    { basis: "keywords", category: "安全与合规" },
    { basis: "seed", category: "编码与调试" },
    { basis: "spec-monitoring", category: "DevOps" },
  ]);
  assert.equal(entry.evidenceConflict, true);
});

test("every stored category is reported verbatim with unknown origin", () => {
  const stored = [
    ...Object.keys(CATEGORY_KEYWORDS), "其他", "开发工具", "安全监控", "自定义分类",
  ];
  for (const category of stored) {
    const entry = auditMcpCategory(sentry({ category }), SEED_CATEGORY);
    assert.equal(entry.storedCategory, category);
    assert.equal(entry.storedOrigin, "unknown");
    assert.equal(entry.evidenceConflict, true);
  }
  for (const category of ["", null, undefined]) {
    assert.equal(auditMcpCategory(sentry({ category })).storedCategory, null);
  }
});

test("a stored value equal to the keyword result is still only reported", () => {
  const entry = auditMcpCategory(sentry({ category: "安全与合规" }), SEED_CATEGORY);
  assert.equal(entry.storedCategory, "安全与合规");
  assert.equal(entry.storedOrigin, "unknown");
  assert.deepEqual(entry.differsFromStored, ["seed", "spec-monitoring"]);
});

test("report carries no row id or update plan, and input is not mutated", () => {
  const rows = [
    sentry(),
    { slug: "postgres", name: "PostgreSQL", description: "Query PostgreSQL databases.", category: "数据库", tags: null },
  ];
  const before = structuredClone(rows);
  const report = auditMcpCategories(rows, { sentry: SEED_CATEGORY });

  assert.deepEqual(rows, before);
  assert.deepEqual(Object.keys(report).sort(), ["conflicts", "entries", "scope", "total"]);
  assert.equal(report.scope, "input-rows-only");
  assert.equal(report.total, 2);
  assert.equal(report.conflicts, 1);
  for (const entry of report.entries) {
    assert.deepEqual(Object.keys(entry).sort(), [
      "differsFromStored", "evidence", "evidenceConflict", "slug", "storedCategory", "storedOrigin",
    ]);
  }
});

test("audit module stays offline and is not wired into the write script", () => {
  const source = read("scripts/lib/mcp-category.mjs");
  const imports = [...source.matchAll(/^import .* from "(.+)";$/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ["./categorize.mjs"]);
  assert.doesNotMatch(source, /process\.|fetch\(|import\(|supabase/);
  assert.ok(!read("scripts/reclassify-all.mjs").includes("mcp-category"));
});
