# Search Console 5xx investigation, 2026-12-16 Pacific

Production Worker b2fce007, source baseline 2fd2f5a. Search Console all-known URLs export dated Dec 13, 311 unique addresses. Live GETs found 110 HTTP 500, 69 HTTP 503 (1102), 77 HTTP 404, 54 HTTP 200 and one HTTP 308. This sample is historical and does not measure the site-wide error rate.

- 63 paginated requests returned 500. Worker logs showed PostgREST PGRST103 on stale offsets. Only recover from that error on positive offsets. Reuse the same result for counts and cards. Redirect empty later pages to the filtered first page. The separate nuqs double-parse warning prompted switching to a stateless loader.
- 46 metadata images returned 500 with undefined default export errors. Serve the shared brand PNG in the Worker on the affected routes. Per-item artwork is unavailable in this fallback.
- One nested Markdown path returned 500 with a cross-request promise error. Nested README file links have no matching app route. Reject them before SSR. This does not address the general runtime promise issue.
- A 503 for /skills?q=openclaw&page=2 coincided with Exceeded CPU Limit in tail. Removing duplicate work and image rendering reduces load. Local preview does not enforce the production CPU budget. Recheck cold requests and tail before resolving.

Local OpenNext build, Wrangler preview with public Supabase config, node --test scripts/*.test.mjs, node scripts/pagination-smoke.mjs, admin guard, TypeScript and lint passed (22 lint warnings). All 311 paths checked, 134 direct 200, 71 temporary redirects, one permanent redirect and 105 direct 404. Checked 23 distinct destinations. All 70 stale pagination paths preserved filters and ended at 200. Final 205 HTTP 200 and 106 HTTP 404. No direct 200 regressed to 404. None of the final 404s was in the sampled live sitemap. This is local evidence only.
