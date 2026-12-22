import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { relatedSkillsQuery, selectRelatedSkills } from "../src/lib/related-skills.mjs";
import { findAdapter } from "./lib/curated-adapters.mjs";

// Synthetic rows only: no database or network access.
const row = (slug) => ({ id: `id-${slug}`, slug, category: "安全与合规" });
const sentry = { slug: "sentry", category: "安全与合规" };
const grafana = { slug: "grafana", category: "安全与合规" };
const debugging = row("superpowers--systematic-debugging");
const recovery = row("addy--debugging-and-error-recovery");
const audit = row("cloudflare--security-audit-skill");
const health = row("example--health-coach");
const wholeRepo = row("obra--superpowers");
const slugs = (server, list) => selectRelatedSkills(server, list).map((s) => s.slug);

test("Sentry shows troubleshooting Skills in curated order", () => {
  assert.deepEqual(slugs(sentry, [recovery, debugging]), [debugging.slug, recovery.slug]);
});

test("Sentry drops unrelated Skills and does not pad", () => {
  assert.deepEqual(slugs(sentry, [audit, health, wholeRepo, recovery]), [recovery.slug]);
  assert.deepEqual(slugs(sentry, [row("other--systematic-debugging"), row(`${debugging.slug}-2`)]), []);
});

test("Sentry shows a repeated Skill once", () => {
  assert.deepEqual(slugs(sentry, [debugging, { ...debugging }, recovery, recovery]),
    [debugging.slug, recovery.slug]);
});

test("empty or fully unrelated candidates give an empty list", () => {
  assert.deepEqual(slugs(sentry, []), []);
  assert.deepEqual(slugs(sentry, [audit, health]), []);
  assert.deepEqual(slugs(grafana, []), []);
});

test("other pages keep the same query and the first three candidates", () => {
  const list = [audit, health, wholeRepo, debugging];
  assert.deepEqual(selectRelatedSkills(grafana, list), list.slice(0, 3));
  assert.deepEqual(slugs(grafana, [audit, audit]), [audit.slug, audit.slug]);
  assert.deepEqual(relatedSkillsQuery(grafana), { category: "安全与合规", limit: 4 });
  assert.deepEqual(relatedSkillsQuery({ slug: "constructor", category: "DevOps" }),
    { category: "DevOps", limit: 4 });
});

test("no category means no request, on Sentry too", () => {
  assert.equal(relatedSkillsQuery({ slug: "grafana" }), null);
  assert.equal(relatedSkillsQuery({ slug: "sentry" }), null);
});

test("Sentry queries exact slugs that the sync adapters generate from approved repos", () => {
  const sources = [
    ["obra/superpowers", "skills/systematic-debugging/SKILL.md"],
    ["addyosmani/agent-skills", "skills/debugging-and-error-recovery/SKILL.md"],
  ];
  assert.deepEqual(relatedSkillsQuery(sentry), {
    slugs: sources.map(([repo, path]) => findAdapter(repo).makeSlug(path)),
    limit: 2,
  });
  const { repos } = JSON.parse(readFileSync(
    new URL("./catalog/skills-whitelist.json", import.meta.url), "utf8"));
  for (const [repo] of sources) assert.ok(repos.includes(repo), `${repo} is not in the whitelist`);
});
