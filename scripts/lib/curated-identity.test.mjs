import test from "node:test";
import assert from "node:assert/strict";
import { normalizeCuratedSkillUrl as key, hasLegacySlug, dedupeSkills, curatedRefresh, planSkillWrites } from "./curated-identity.mjs";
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
