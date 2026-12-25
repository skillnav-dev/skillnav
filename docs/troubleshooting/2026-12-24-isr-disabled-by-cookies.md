# Public pages rendered on every request despite `revalidate`

Date: 2026-12-24

## Symptoms

- Intermittent 503 (error 1102) on the homepage and detail pages, with "Exceeded CPU Limit" in the Worker logs.
- `next build` listed `/`, `/articles/[slug]` and `/skills/[slug]` as `ƒ` (dynamic) although they export `revalidate`.

## Root cause

1. `src/lib/data` used `createServerClient()`, which calls `cookies()`. Reading cookies makes a page dynamic, so Next.js ignored `revalidate`. The site does not use Supabase Auth, so public reads never needed cookies. CI builds nothing with a database configured, so it never showed up there.
2. `withRegionalCache()` reads the page from R2 and rewrites it on every cache hit. That doubles the CPU time of a cached page.

## Fix

- Public reads use `createStaticClient()`. ESLint blocks the cookie-bound client in `src/lib/data`.
- `open-next.config.ts` reads R2 directly and turns on `enableCacheInterception`.
- Single-row reads throw on failure instead of returning null. With caching on, null would store a 404 until the next revalidation. A throw keeps the last good copy.
- Only the newest 100 articles are prerendered, to limit database traffic per deploy.

## Local measurements

Fake PostgREST, `opennextjs-cloudflare preview`, workerd CPU per request. The simulator itself costs about 4–5 ms, so compare the columns rather than reading them as production values.

| Page | Before | After |
|------|-------:|------:|
| `/` | 45 ms | 16 ms |
| `/articles/[slug]` | 79–93 ms | 19 ms |
| `/skills/[slug]` | 49 ms | 11 ms |
| `/models/free` (already cached) | 18 ms | 10 ms |

## Still dynamic

- `/articles`, `/skills`, `/mcp`, `/papers`, `/trending`: they read `searchParams`.
- `/daily/[date]`: it has no `generateStaticParams`, so its `revalidate` has no effect.

Update 2026-12-25: article and MCP detail pages are now all prerendered and served as static files. See [the follow-up](2026-12-25-cold-article-1102.md), which replaces the prerender limit and the consequences below for those pages.

## Consequences

- Edits and unpublishing reach article, skill and weekly pages within about an hour, or on the next deploy. `revalidatePath` does not shorten this, because no tag cache is configured.
- The first visit to a page that is not prerendered still renders it, and each deploy starts with an empty cache for those pages.

## Prevention

After changing a data function or a page, run `next build` with the Supabase variables set, and check that cached pages are not marked `ƒ`.
