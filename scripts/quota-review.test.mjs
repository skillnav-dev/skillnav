import { test } from "node:test";
import assert from "node:assert/strict";
import { applyQuotaReview, beijingDayStart } from "../src/lib/quota-review.ts";

const item = {
  lastVerified: "2026-12-27", needsReview: false, isAffiliate: true,
  url: "https://example.org/ref", officialUrl: "https://example.org/terms",
};
const midnight = Date.parse("2027-01-25T16:00:00Z");

test("SSR and cached pages change eligibility at Beijing midnight on day 30", () => {
  for (const clock of [Number, beijingDayStart]) {
    assert.equal(applyQuotaReview(item, clock(midnight - 1)), item);
    const expired = applyQuotaReview(item, clock(midnight));
    assert.equal(expired.needsReview, true);
    assert.equal(expired.isAffiliate, false);
    assert.equal(expired.url, item.officialUrl);
    assert.match(expired.dataSource, /待复核/);
    assert.equal(applyQuotaReview(expired, clock(midnight - 1)), expired);
  }
});

test("ordinary links stay usable when a review is due", () => {
  const regular = { ...item, isAffiliate: false, url: "https://example.org/console" };
  const expired = applyQuotaReview(regular, midnight);
  assert.equal(expired.needsReview, true);
  assert.equal(expired.url, regular.url);
});
