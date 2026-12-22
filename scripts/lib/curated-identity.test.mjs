import test from "node:test";
import assert from "node:assert/strict";
import { normalizeCuratedSkillUrl as key, hasLegacySlug, indexExistingSkills, selectCuratedPaths, dedupeSkills, curatedRefresh, planSkillWrites, compareWithExisting } from "./curated-identity.mjs";
import { normalizeGithubUrl } from "./sources/awesome-skills.mjs";
import { findAdapter } from "./curated-adapters.mjs";

const repo = "https://github.com/anthropics/skills";
const adapter = findAdapter("anthropics/skills");
const url = (name) => `${repo}/tree/main/skills/${name}`;
const row = (name) => ({ slug: `anthropic--${name}`, github_url: url(name), source: "curated" });
const dedupe = (rows) => dedupeSkills(rows, normalizeGithubUrl, { warn() {} });

test("tree and blob URLs identify a folder, without collapsing siblings", () => {
  assert.equal(key(url("pptx")), key(`${repo}/blob/release/skills/pptx/SKILL.md?plain=1`));
  assert.notEqual(key(url("pptx")), key(url("docx")));
  assert.notEqual(key(url("PPTX")), key(url("pptx")));
  assert.equal(key("https://notgithub.com/org/repo"), null);
});

test("a multi-skill repository keeps 19 distinct candidates across repeated batches", () => {
  const skills = Array.from({ length: 19 }, (_, i) => row("example-" + i));
  assert.deepEqual(dedupe([...skills, ...skills]), skills);
  assert.deepEqual(dedupe([...skills, { ...skills[0], slug: "alias" }]), skills);
});

test("discovery sources still deduplicate at repository level", () => {
  const a = { ...row("a"), source: "awesome-list" };
  const b = { ...row("b"), source: "skills-sh" };
  assert.deepEqual(dedupe([a, b]), [a]);
  assert.deepEqual(dedupe([row("c"), a, b]), [row("c")]);
});

test("only an alias in the same repository prevents a new double-hyphen slug", () => {
  for (const name of ["academy-guide", "discernment-nudge"]) {
    const slug = adapter.makeSlug(`skills/${name}/SKILL.md`);
    const previous = new Map([[`anthropic-${name}`, new Set(["other/repo"])]]);
    assert.equal(hasLegacySlug(adapter, slug, previous), false);
    previous.get(`anthropic-${name}`).add("anthropics/skills");
    assert.equal(hasLegacySlug(adapter, slug, previous), true);
  }
  assert.deepEqual(adapter.findSkillPaths([{type: "blob", path: "template/SKILL.md"}]), []);
});

test("refresh cannot publish or reset editorial and popularity fields", () => {
  const update = curatedRefresh({
    content: "new text", description: "", last_synced_at: "now",
    stars: 0, downloads: 0, is_hidden: false, status: "published",
    security_score: "unscanned", category: "misc", description_zh: null,
  });
  assert.deepEqual(update, { content: "new text", last_synced_at: "now" });
});

test("full sync never demotes existing discoveries or mixes insert defaults", () => {
  const old = row("old");
  const sources = ["awesome-list", "skills-sh"];
  const all = [old, ...sources.flatMap(source => [
    { source, slug: "old-" + source, status: "draft", stars: 0 },
    { source, slug: "new-" + source, status: "published" },
  ]), row("new")];
  const { refresh, inserts } = planSkillWrites(all,
    new Set([old.slug, "old-awesome-list", "old-skills-sh"]));
  assert.deepEqual(refresh, [old]);
  assert.equal(inserts.size, 3);
  for (const [source, batch] of inserts) {
    assert.equal(batch.length, 1);
    assert.equal(batch[0].source, source);
    assert.equal(batch[0].status, "draft");
    assert.ok(!batch[0].slug.includes("old"));
  }
});

// Fixture dry run: repository tree + existing rows → planned writes.

const path = (name) => `skills/${name}/SKILL.md`;
const tree = [
  "template/SKILL.md",
  ...["pptx", "docx", "xlsx", "academy-guide", "discernment-nudge", "new-skill"].map(path),
].map((p) => ({ type: "blob", path: p }));
const existingRows = [
  { slug: "anthropic--pptx", source: "curated", status: "published", repo_source: "anthropics/skills", github_url: url("pptx"), description: "old", content: "same" },
  { slug: "renamed-docx", source: "clawhub", status: "published", github_url: `https://www.github.com/Anthropics/skills/blob/main/${path("docx")}` },
  { slug: "anthropic-academy-guide", source: "curated", status: "published", repo_source: "anthropics/skills", github_url: repo },
  { slug: "anthropic-discernment-nudge", source: "curated", status: "draft", github_url: repo },
];

function plan(rows, incremental) {
  const index = indexExistingSkills(rows, normalizeGithubUrl);
  const paths = selectCuratedPaths(adapter, adapter.findSkillPaths(tree), index, incremental);
  const parsed = paths.map((p) => ({
    ...row(p.split("/")[1]), description: "new", content: "same", last_synced_at: "now",
  }));
  return { paths, parsed, report: compareWithExisting(dedupe(parsed), rows) };
}

test("repository-root keys collapse the siblings that folder keys keep apart", () => {
  const urls = adapter.findSkillPaths(tree).map((p) => `${repo}/tree/main/${p}`);
  assert.equal(new Set(urls.map(normalizeGithubUrl)).size, 1);
  assert.equal(new Set(urls.map(key)).size, 6);
});

test("URL variants of one folder share a key", () => {
  for (const variant of [
    `${url("pptx")}/`,
    `${url("pptx")}#readme`,
    `${url("pptx")}/SKILL.md`,
    "http://github.com/Anthropics/Skills/tree/main/skills/pptx",
    "https://www.github.com/anthropics/skills/tree/main/skills/pptx",
  ]) {
    assert.equal(key(variant), key(url("pptx")), variant);
  }
});

test("incremental run adds only folders without a row, as drafts", () => {
  assert.deepEqual(plan(existingRows, true).report, {
    inserts: ["xlsx", "new-skill"].map((n) => ({ slug: `anthropic--${n}`, source: "curated", status: "draft" })),
    refresh: [],
    mismatched: [],
  });
});

test("full run refreshes known rows without changing their status", () => {
  const { report } = plan(existingRows, false);
  assert.equal(report.inserts.length, 2);
  assert.deepEqual(report.refresh, [{ slug: "anthropic--pptx", status: "published", fields: ["description"] }]);
});

test("a second run after the first inserts nothing", () => {
  const { parsed } = plan(existingRows, true);
  const after = [...existingRows, ...parsed.map((r) => ({ ...r, status: "draft" }))];
  assert.deepEqual(plan(after, true).paths, []);
  assert.deepEqual(plan(after, false).report.inserts, []);
});

test("a known slug pointing elsewhere is reported, not refreshed", () => {
  const moved = [{ ...existingRows[0], github_url: repo }];
  const { report } = plan(moved, false);
  assert.deepEqual(report.mismatched, [{ slug: "anthropic--pptx", status: "published", github_url: repo }]);
  assert.deepEqual(report.refresh, []);
});
