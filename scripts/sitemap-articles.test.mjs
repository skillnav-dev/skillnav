// Run: node --experimental-strip-types --test scripts/sitemap-articles.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { isListedInSitemap } from "../src/lib/sitemap-articles.ts";

const NOW = Date.parse("2026-12-31T00:00:00Z");
const article = (contentTier, daysAgo) => ({
  contentTier,
  updatedAt: new Date(NOW - daysAgo * 86_400_000).toISOString(),
});

test("drops translated articles once they are 90 days old", () => {
  assert.equal(isListedInSitemap(article("translated", 1), NOW), true);
  assert.equal(isListedInSitemap(article("translated", 89), NOW), true);
  assert.equal(isListedInSitemap(article("translated", 90), NOW), false);
  assert.equal(isListedInSitemap(article("translated", 300), NOW), false);
});

test("keeps our own articles whatever their age", () => {
  assert.equal(isListedInSitemap(article("editorial", 300), NOW), true);
});
