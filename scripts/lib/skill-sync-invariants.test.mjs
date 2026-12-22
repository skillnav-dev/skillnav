// Regression tests for docs/troubleshooting/2026-12-22-skill-sync-truncation-and-slug-conflict.md
// Offline: no network, database or environment access.
// node --test scripts/lib/skill-sync-invariants.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dedupeSkills, normalizeCuratedSkillUrl, planSkillWrites } from "./curated-identity.mjs";
import { normalizeGithubUrl } from "./sources/awesome-skills.mjs";

// The sync script runs main() on import, so evaluate only the functions under test.
const source = readFileSync(new URL("../sync-curated-skills.mjs", import.meta.url), "utf8");
function load(name, from, to, deps) {
  const start = source.indexOf(from);
  const end = source.indexOf(to, start);
  assert.ok(start > 0 && end > start, `${name} markers moved: update this fixture`);
  return new Function(...Object.keys(deps), `${source.slice(start, end)}\nreturn ${name};`)(
    ...Object.values(deps));
}

// ─── Truncation (T1–T4) ─────────────────────────────────────────────

const parse = load("parseSkillMd", "function parseSkillMd(", "// ─── Slug generation", {
  skillDescription: (_yaml, fallback) => fallback,
});
const LIMIT = 50000;
const MARKER = "\n\n<!-- truncated -->";
const ROCKET = "🚀";
const layouts = {
  frontmatter: (body) => `---\nname: x\n---\n\n${body}`,
  "heading only": (body) => `# Title\n\n${body}`,
};

for (const [layout, wrap] of Object.entries(layouts)) {
  const cut = (body) => parse(wrap(body)).body;

  test(`${layout}: a body within the limit is unchanged`, () => {
    for (const body of ["short", "a".repeat(LIMIT), "a".repeat(LIMIT - 2) + ROCKET]) {
      assert.equal(cut(body), body);
    }
  });

  test(`${layout}: a longer body keeps the longest prefix of whole characters`, () => {
    const cases = [
      ["a".repeat(LIMIT + 1), "a".repeat(LIMIT)],
      // Pair ends at the limit, straddles it, starts after it.
      ["a".repeat(LIMIT - 2) + ROCKET + "b", "a".repeat(LIMIT - 2) + ROCKET],
      ["a".repeat(LIMIT - 1) + ROCKET, "a".repeat(LIMIT - 1)],
      ["a".repeat(LIMIT) + ROCKET, "a".repeat(LIMIT)],
      ["中".repeat(LIMIT + 1), "中".repeat(LIMIT)],
      [ROCKET.repeat(LIMIT), ROCKET.repeat(LIMIT / 2)],
      ["a" + ROCKET.repeat(LIMIT), "a" + ROCKET.repeat(LIMIT / 2 - 1)],
    ];
    for (const [index, [body, prefix]] of cases.entries()) {
      const result = cut(body);
      // Not assert.equal: a failure would print both 50000-character bodies.
      assert.ok(result === prefix + MARKER, `case ${index}: length ${result.length}`);
      assert.ok(result.isWellFormed(), `case ${index}`);
    }
  });
}

// ─── Same-slug candidates (S1–S4) ───────────────────────────────────

const REPO = "https://github.com/org/repo";
const row = (folder, slug = "example") => ({
  slug, source: "curated", github_url: `${REPO}/tree/main/${folder}/${slug}`,
});
const a = row("a");
const b = row("b");
const c = row("c");
const orders = [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]];

function dedupe(rows, stored) {
  const warnings = [];
  const kept = dedupeSkills(rows, normalizeGithubUrl, { warn: (m) => warnings.push(m) }, stored);
  return { kept, warnings };
}

test("the stored source wins in every candidate order", () => {
  for (const rows of orders) {
    for (const stored of rows) {
      const { kept, warnings } = dedupe(rows, new Map([["example", stored.github_url]]));
      assert.deepEqual(kept, [stored]);
      assert.equal(warnings.length, 2);
      assert.deepEqual(planSkillWrites(kept, new Set(["example"])).refresh, [stored]);
    }
  }
});

test("without a stored match the first candidate is kept", () => {
  const maps = [
    undefined,
    new Map(),
    new Map([["example", `${REPO}/tree/main/gone/example`]]),
    new Map([["other", b.github_url]]),
    // Same folder in another form: the UPDATE compares exactly and would not match.
    new Map([["example", `${b.github_url}/SKILL.md`]]),
  ];
  for (const stored of maps) {
    for (const rows of orders) assert.deepEqual(dedupe(rows, stored).kept, [rows[0]]);
  }
});

test("a repeated stored source is still kept once", () => {
  const { kept, warnings } = dedupe([a, b, { ...b }], new Map([["example", b.github_url]]));
  assert.deepEqual(kept, [b]);
  assert.equal(warnings.length, 2);
});

test("a discovery row never counts as the stored curated source", () => {
  const discovery = { ...b, source: "awesome-list" };
  assert.deepEqual(dedupe([a, discovery], new Map([["example", b.github_url]])).kept, [a]);
});

test("a conflict on one slug does not affect other slugs", () => {
  const other = row("a", "other");
  assert.deepEqual(dedupe([a, other, b], new Map([["example", b.github_url]])).kept, [other, b]);
});

// ─── Wiring in the sync script ──────────────────────────────────────

test("stored URLs are read from curated rows only, unmodified", async () => {
  const fetchExisting = load("fetchExistingSkills", "async function fetchExistingSkills(", "// ─── Main", {
    log: { info() {} }, normalizeGithubUrl, normalizeCuratedSkillUrl,
  });
  const rows = [
    { slug: "one", source: "curated", github_url: `${REPO}/blob/main/one/SKILL.md` },
    { slug: "two", source: "awesome-list", github_url: REPO },
    { slug: "three", source: "curated", github_url: null },
  ];
  let columns;
  const query = {
    select(value) { columns = value.split(",").map((s) => s.trim()); return query; },
    order: () => query,
    // Return only the selected columns, as the database does.
    range: async (from, to) => ({
      data: rows.slice(from, to + 1).map((r) => Object.fromEntries(columns.map((k) => [k, r[k]]))),
      error: null,
    }),
  };
  const existing = await fetchExisting({ from: () => query });
  assert.deepEqual([...existing.curatedUrlBySlug], [["one", rows[0].github_url]]);
  assert.deepEqual([...existing.slugs], ["one", "two", "three"]);
});

test("the live run passes stored URLs and the UPDATE still checks the source", () => {
  assert.match(source, /curatedUrlBySlug = existing\.curatedUrlBySlug;/);
  assert.match(source, /const dedupedSkills = dedupeSkills\(allSkills, normalizeGithubUrl, log, curatedUrlBySlug\);/);
  assert.match(source,
    /\.eq\("slug", row\.slug\)\.eq\("source", "curated"\)\.eq\("github_url", row\.github_url\)/);
});
