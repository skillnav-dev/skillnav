// Run: node --test scripts/legacy-skill-slugs.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { LEGACY_SKILL_SLUGS, LEGACY_SKILL_SLUG_LIST } from "../src/data/legacy-skill-slugs.ts";

const sources = LEGACY_SKILL_SLUGS.map((s) => s.from);

test("each old slug maps to the same name under anthropic--, with no loops", () => {
  assert.equal(new Set(sources).size, 17);
  for (const { from, to } of LEGACY_SKILL_SLUGS) {
    assert.match(from, /^anthropic-[a-z]/);
    assert.equal(to, from.replace("anthropic-", "anthropic--"));
    assert.ok(!sources.includes(to), to);
  }
});

test("old rows without a new page keep their own URL", () => {
  for (const slug of ["academy-guide", "discernment-nudge", "template"]) {
    assert.ok(!sources.includes(`anthropic-${slug}`), slug);
  }
});

test("the exclusion list holds exactly the old slugs", () => {
  assert.equal(LEGACY_SKILL_SLUG_LIST, `(${sources.join(",")})`);
});
