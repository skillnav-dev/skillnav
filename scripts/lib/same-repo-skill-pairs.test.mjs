// Offline test for the #108 pair audit rules. Reads synthetic fixtures only:
// no database, no network, no environment variables.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeCuratedSkillUrl as key, hasLegacySlug } from "./curated-identity.mjs";
import { findAdapter } from "./curated-adapters.mjs";

const { cases } = JSON.parse(
  readFileSync(new URL("./__fixtures__/same-repo-skill-pairs.synthetic.json", import.meta.url), "utf8"),
);
const adapter = findAdapter("anthropics/skills");

const REPO_KEY_PARTS = 5; // "https://github.com/<owner>/<repo>".split("/")
const repoKey = (url) => key(url)?.split("/").slice(0, REPO_KEY_PARTS).join("/") ?? null;
const refOf = (url) => url?.match(/\/(?:tree|blob)\/([^/]+)/)?.[1] ?? null;

/** Folder evidence of one row, or null when it is missing or contradictory. */
function folderEvidence(row) {
  const found = [row.github_url, row.source_url]
    .filter((url) => (key(url)?.split("/").length ?? 0) > REPO_KEY_PARTS)
    .map((url) => ({ folder: key(url), ref: refOf(url) }));
  return new Set(found.map((f) => f.folder)).size === 1 ? found[0] : null;
}

/** Only "same-folder" is evidence of a duplicate; every other verdict needs a person. */
function classify(legacy, canonical) {
  if (!canonical) return "legacy-only";
  if (repoKey(legacy.github_url) !== repoKey(canonical.github_url)) return "not-same-repo";
  const a = folderEvidence(legacy);
  const b = folderEvidence(canonical);
  if (!a || !b) return "unknown-path";
  if (a.folder !== b.folder) return "different-folder";
  return a.ref === b.ref ? "same-folder" : "same-folder-ref-differs";
}

for (const c of cases) {
  test(`${c.id}: ${c.why}`, () => {
    assert.equal(classify(c.legacy, c.canonical), c.verdict);

    const urlMatch = Boolean(c.canonical) && key(c.legacy.github_url) === key(c.canonical.github_url);
    assert.equal(urlMatch, c.githubUrlAloneMatches);

    // The sync guard compares repo + slug only, so it also fires for pairs whose
    // folders differ. It prevents inserts; it does not prove duplication.
    const slug = c.legacy.slug.replace(/^anthropic-/, "anthropic--");
    const repos = new Map([
      [c.legacy.slug, new Set([repoKey(c.legacy.github_url).replace("https://github.com/", "")])],
    ]);
    assert.equal(hasLegacySlug(adapter, slug, repos), c.legacyGuard);
  });
}

test("fixtures stay synthetic", () => {
  for (const c of cases) {
    for (const row of [c.legacy, c.canonical].filter(Boolean)) {
      assert.match(row.slug, /^anthropic--?demo-[a-z]+$/);
    }
  }
});
