import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { slugsToFetch } from "./fetch-article-bodies.mjs";
import { prerenderedPage } from "../src/lib/prerendered-page.mjs";

const files = {
  "/cdn-cgi/_pages/articles/a.html.txt": "<html>",
  "/cdn-cgi/_pages/articles/a.rsc.txt": "rsc",
  "/cdn-cgi/_pages/articles/a.segments.json": '{"/_tree":"tree"}',
  "/cdn-cgi/_pages/en/mcp/b.html.txt": "<html>",
};
const assets = {
  fetch: async (url) => {
    const body = files[new URL(url).pathname];
    return new Response(body ?? null, { status: body ? 200 : 404 });
  },
};
const get = (url, headers = {}, method = "GET") =>
  prerenderedPage(
    new Request(`https://skillnav.dev${url}`, { method, headers }),
    assets,
  );

test("serves the page, its RSC payload and its segments", async () => {
  const html = await get("/articles/a?utm_source=x");
  assert.equal(await html.text(), "<html>");
  assert.match(html.headers.get("content-type"), /^text\/html/);

  const rsc = await get("/articles/a", { rsc: "1" });
  assert.equal(await rsc.text(), "rsc");
  assert.equal(rsc.headers.get("content-type"), "text/x-component");

  const headers = { rsc: "1", "next-router-segment-prefetch": "/_tree" };
  const segment = await get("/articles/a", headers);
  assert.equal(await segment.text(), "tree");
  assert.equal(segment.headers.get("x-nextjs-postponed"), "2");

  assert.equal((await get("/en/mcp/b")).status, 200);
  const head = await get("/articles/a", {}, "HEAD");
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
});

test("leaves everything else to Next.js", async () => {
  const paths = ["/", "/articles", "/articles/new", "/articles/a/x", "/skills/a"];
  for (const url of paths) assert.equal(await get(url), undefined, url);
  assert.equal(await get("/articles/a", {}, "POST"), undefined);
  for (const segment of ["/nope", "constructor"]) {
    const headers = { rsc: "1", "next-router-segment-prefetch": segment };
    assert.equal(await get("/articles/a", headers), undefined, segment);
  }
});

function project(routes, entries) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "stage-"));
  const write = (file, content) => {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), content);
  };
  write(".next/BUILD_ID", "build");
  write(
    ".next/prerender-manifest.json",
    JSON.stringify({ routes: Object.fromEntries(routes.map((r) => [r, {}])) }),
  );
  write(".open-next/assets/x.txt", "x");
  for (const [route, meta] of Object.entries(entries)) {
    write(
      `.open-next/cache/build/route-cache/APP_PAGE/hash/$${route}.cache`,
      JSON.stringify({ type: "app", meta, html: route, rsc: "r", segmentData: {} }),
    );
  }
  const run = () =>
    execFileSync(
      process.execPath,
      ["scripts/stage-prerendered-pages.mjs", root],
      { stdio: "pipe" },
    );
  return { root, run };
}

test("staging moves pages out of the cache, except 404s and other routes", () => {
  const { root, run } = project(["/articles/a", "/articles/gone", "/models"], {
    "/articles/a": {},
    "/articles/gone": { status: 404 },
    "/models": {},
  });
  run();
  const pages = path.join(root, ".open-next/assets/cdn-cgi/_pages/articles");
  assert.deepEqual(fs.readdirSync(pages).sort(), [
    "a.html.txt",
    "a.rsc.txt",
    "a.segments.json",
  ]);
  const cache = path.join(
    root,
    ".open-next/cache/build/route-cache/APP_PAGE/hash/$",
  );
  assert.deepEqual(fs.readdirSync(path.join(cache, "articles")), ["gone.cache"]);
  assert.ok(fs.existsSync(path.join(cache, "models.cache")));
});

test("staging fails when a page is missing or none was prerendered", () => {
  assert.throws(
    project(["/articles/a", "/articles/b"], { "/articles/a": {} }).run,
  );
  assert.throws(project(["/models"], { "/models": {} }).run);
});

test("only new, recent and editorial bodies are downloaded again", () => {
  const old = "2026-01-01T00:00:00Z";
  const now = Date.parse("2026-12-25T00:00:00Z");
  const row = (slug, extra) => ({
    slug,
    published_at: old,
    created_at: old,
    ...extra,
  });
  const articles = [
    row("cached"),
    row("new"),
    row("recent", { published_at: "2026-12-20T00:00:00Z" }),
    row("just-added", { created_at: "2026-12-20T00:00:00Z" }),
    row("editorial", { content_tier: "editorial" }),
  ];
  const cached = new Set(["cached", "recent", "just-added", "editorial"]);
  assert.deepEqual(slugsToFetch(articles, cached, now), [
    "new",
    "recent",
    "just-added",
    "editorial",
  ]);
});
