// Offline regression for #105 S04: oversized pages of /articles, /skills, /mcp, /en/mcp.
// Invariant: every requested row range is made of exact, non-negative integers.
// A page that cannot satisfy it goes to the filtered first page without a query.
// Runs the real pages, grids and data queries; only the framework, leaf
// components and the Supabase client are stubbed.
// Needs installed deps, no network and no env vars.
// Run: node --test scripts/oversized-pagination.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import * as nuqsServer from "nuqs/server";

const nodeRequire = createRequire(import.meta.url);
const srcUrl = new URL("../src/", import.meta.url);
const ORIGIN = "https://skillnav.dev";
const ENV = {
  NEXT_PUBLIC_SUPABASE_URL: "https://offline.invalid",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "offline",
};

/** Transpile one source file and evaluate it with the given import resolver. */
function load(path, resolve) {
  const compilerOptions = {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX,
  };
  const source = readFileSync(new URL(path, srcUrl), "utf8");
  const { outputText } = ts.transpileModule(source, { fileName: path, compilerOptions });
  const testModule = { exports: {} };
  const run = new Function("require", "module", "exports", "process", outputText);
  run(resolve, testModule, testModule.exports, { env: ENV });
  return testModule.exports;
}

/** Every named export becomes a placeholder component with that name. */
function stubComponents() {
  return new Proxy(
    {},
    { get: (_, name) => Object.defineProperty(() => null, "name", { value: name }) },
  );
}

/** Flatten a React element tree, depth first. */
function nodes(node) {
  if (Array.isArray(node)) return node.flatMap(nodes);
  if (!node || typeof node !== "object" || !node.props) return [];
  return [node, ...nodes(node.props.children)];
}

/** Supabase stand-in with `total` rows; `queries` gets each query's range or null. */
function fakeSupabase(total, queries) {
  const respond = (range) => {
    if (!range) return { data: [], count: total, error: null };
    const [start, end] = range;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0) {
      return { data: null, count: null, error: { code: "BAD_RANGE" } };
    }
    // PostgREST rejects an offset past the last row; offset 0 is always fine.
    if (start > 0 && start >= total) {
      return { data: null, count: null, error: { code: "PGRST103" } };
    }
    const length = Math.max(0, Math.min(end + 1, total) - start);
    const githubUrl = "https://github.com/a/b";
    const data = Array.from({ length }, (_, i) => ({ id: start + i, slug: start + i, githubUrl }));
    return { data, count: total, error: null };
  };
  const from = () => {
    const index = queries.push(null) - 1;
    const query = new Proxy(
      {},
      {
        get: (_, name) => {
          if (name === "then") return (done) => done(respond(queries[index]));
          return (...args) => {
            if (name === "range") queries[index] = args;
            return query;
          };
        },
      },
    );
    return query;
  };
  return { createServerClient: async () => ({ from }) };
}

/** Open a catalog URL against `total` matching rows, including its grid. */
async function open(href, total) {
  const url = new URL(href, ORIGIN);
  const queries = [];
  const supabase = fakeSupabase(total, queries);
  const redirect = (to) => {
    throw Object.assign(new Error("redirect"), { to });
  };
  const same = (row) => row;
  const resolve = (id) => {
    if (id === "nuqs/server") return nuqsServer;
    if (id === "react" || id === "react/jsx-runtime") return nodeRequire(id);
    if (id === "next/navigation") return { redirect };
    if (id === "@/lib/constants") return { siteConfig: { url: ORIGIN } };
    // Plain objects only: a stub proxy would look thenable to dynamic import().
    if (id === "@/lib/supabase/server") return supabase;
    if (id === "@/lib/supabase/mappers") {
      return { mapArticleRow: same, mapSkillRow: same, mapMcpServerRow: same };
    }
    if (id === "@/lib/data") {
      return { ...load("lib/data/skills.ts", resolve), ...load("lib/data/mcp.ts", resolve) };
    }
    if (id === "@/lib/data/articles") return load("lib/data/articles.ts", resolve);
    if (id.endsWith("-search-params")) return load(`${id.slice(2)}.ts`, resolve);
    if (/\/(articles|skills|skills-repo|mcp)-grid$/.test(id)) return load(`${id.slice(2)}.tsx`, resolve);
    return stubComponents();
  };

  const { default: Page } = load(`app${url.pathname}/page.tsx`, resolve);
  const searchParams = Promise.resolve(Object.fromEntries(url.searchParams));
  let tree;
  try {
    tree = await Page({ searchParams });
  } catch (thrown) {
    if (!thrown.to) throw thrown;
    return { redirect: thrown.to, queries, ranges: queries.filter(Boolean) };
  }
  const grid = nodes(tree).find((n) => /^(Skills|MCP|Articles)Grid$/.test(n.type?.name));
  const view = grid && (await grid.type(grid.props));
  const cards = nodes(view).filter((n) => /Card$/.test(n.type?.name));
  return {
    tree,
    queries,
    ranges: queries.filter(Boolean),
    ids: cards.map((n) => Number(n.key)),
  };
}

const Q = "C++ & 智能体";
// `filters` holds every filter; `minimal` is the smallest URL with a paged grid.
const CATALOGS = {
  "/articles": {
    size: 18,
    filters: { q: Q, category: "x", source: "s", sort: "oldest" },
    minimal: {},
  },
  "/skills": {
    size: 24,
    filters: { q: Q, category: "x", tab: "featured", sort: "latest" },
    minimal: { sort: "latest" },
  },
  "/mcp": {
    size: 24,
    filters: { q: Q, category: "x", sort: "latest", tier: "S" },
    minimal: {},
  },
  "/en/mcp": {
    size: 24,
    filters: { q: Q, category: "x", sort: "latest", tier: "S" },
    minimal: {},
  },
};

const hrefOf = (path, params) => `${path}?${new URLSearchParams(params)}`;
const OVERSIZED = [
  ["MAX_SAFE_INTEGER", String(Number.MAX_SAFE_INTEGER)],
  ["30 digits", "9".repeat(30)],
  ["400 digits, parsed as Infinity", "9".repeat(400)],
];

for (const [path, { size, filters, minimal }] of Object.entries(CATALOGS)) {
  const lastExact = Math.floor(Number.MAX_SAFE_INTEGER / size);
  const firstRange = [0, size - 1];

  /** The target must be the first page with exactly `params`, and must render. */
  async function assertFirstPage(redirect, params) {
    assert.ok(redirect, "must redirect");
    const target = new URL(redirect, ORIGIN);
    assert.equal(target.origin, ORIGIN);
    assert.equal(target.pathname, path);
    assert.deepEqual(Object.fromEntries(target.searchParams), params);
    for (const total of [0, size * 3]) {
      const first = await open(redirect, total);
      assert.equal(first.redirect, undefined, "must not loop");
      assert.ok(first.ranges.length > 0);
      for (const range of first.ranges) assert.deepEqual(range, firstRange);
      assert.equal(first.ids.length, Math.min(size, total));
    }
  }

  for (const [label, page] of [
    ["first inexact page", String(lastExact + 1)],
    ...OVERSIZED,
  ]) {
    for (const [kind, params] of [["all filters", filters], ["minimal URL", minimal]]) {
      test(`${path}: ${label}, ${kind}: redirects without any query`, async () => {
        const { redirect, queries } = await open(hrefOf(path, { ...params, page }), size * 3);
        assert.deepEqual(queries, []);
        await assertFirstPage(redirect, params);
      });
    }
  }

  for (const [label, page, total] of [
    ["second page", 2, size * 3],
    ["last exact page", lastExact, Number.MAX_SAFE_INTEGER],
  ]) {
    test(`${path}: a valid deep link still works (${label})`, async () => {
      const start = (page - 1) * size;
      const { redirect, ranges, ids } = await open(hrefOf(path, { ...filters, page }), total);
      assert.equal(redirect, undefined);
      assert.ok(ranges.length > 0);
      for (const range of ranges) assert.deepEqual(range, [start, start + size - 1]);
      assert.deepEqual(ids, Array.from({ length: size }, (_, i) => start + i));
    });
  }

  for (const page of [4, 1e12, lastExact]) {
    test(`${path}: exact but stale page ${page} is queried, then redirects`, async () => {
      const { redirect, ranges } = await open(hrefOf(path, { ...filters, page }), size * 3);
      assert.deepEqual(ranges, [[(page - 1) * size, page * size - 1]]);
      await assertFirstPage(redirect, filters);
    });
  }

  test(`${path}: a huge negative page shows the first page`, async () => {
    const page = `-${"9".repeat(30)}`;
    const { redirect, ranges } = await open(hrefOf(path, { ...filters, page }), size * 3);
    assert.equal(redirect, undefined);
    assert.ok(ranges.length > 0);
    for (const range of ranges) assert.deepEqual(range, firstRange);
  });
}

test("/articles: the default sort is left out of the redirect", async () => {
  const page = "9".repeat(30);
  const { redirect } = await open(hrefOf("/articles", { sort: "latest", page }), 54);
  assert.equal(redirect, "/articles");
});

for (const [label, page] of OVERSIZED) {
  test(`/skills: repo views ignore an oversized page (${label})`, async () => {
    for (const params of [{ repo: "a/b" }, { repo: "a/b", q: Q, sort: "latest" }]) {
      const detail = await open(hrefOf("/skills", { ...params, page }), 1);
      assert.equal(detail.redirect, undefined);
      assert.deepEqual(detail.ranges, [[0, 499]]);
      const [view] = nodes(detail.tree).filter((n) => n.type?.name === "SkillsRepoDetail");
      assert.equal(view.props.group.repo, "a/b");
    }
    const index = await open(hrefOf("/skills", { page }), 1);
    assert.equal(index.redirect, undefined);
    assert.deepEqual(index.ranges, []);
    assert.ok(nodes(index.tree).some((n) => n.type?.name === "SkillsRepoIndex"));
  });
}
