// Offline regression for #105 S03: pagination boundaries of /papers.
// Runs the real page, list, pagination and data query together; only the
// framework, leaf components and the Supabase client are stubbed.
// Needs installed deps, no network and no env vars.
// Run: node --test scripts/papers-pagination.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import * as nuqsServer from "nuqs/server";

const nodeRequire = createRequire(import.meta.url);
const srcUrl = new URL("../src/", import.meta.url);
const ORIGIN = "https://skillnav.dev";
const SIZE = 12;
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

function text(node) {
  if (Array.isArray(node)) return node.map(text).join("");
  if (typeof node === "string" || typeof node === "number") return String(node);
  return node?.props ? text(node.props.children) : "";
}

const named = (tree, name) => nodes(tree).filter((n) => n.type?.name === name);

/** Render the element called `name` inside `tree` one level deeper. */
async function expand(tree, name) {
  const [node] = named(tree, name);
  return node && node.type(node.props);
}

/** Supabase stand-in holding `total` papers, or always failing with `error`. */
function fakeSupabase(total, error, ranges) {
  const respond = () => {
    if (error) return { data: null, count: null, error };
    const [start, end] = ranges.at(-1);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0) {
      return { data: null, count: null, error: { code: "BAD_RANGE" } };
    }
    // PostgREST rejects an offset past the last row; offset 0 is always fine.
    if (start > 0 && start >= total) {
      return { data: null, count: null, error: { code: "PGRST103" } };
    }
    const length = Math.max(0, Math.min(end + 1, total) - start);
    const data = Array.from({ length }, (_, i) => ({ id: start + i }));
    return { data, count: total, error: null };
  };
  const query = new Proxy(
    {},
    {
      get: (_, name) => {
        if (name === "then") return (done) => done(respond());
        return (...args) => {
          if (name === "range") ranges.push(args);
          return query;
        };
      },
    },
  );
  return { createServerClient: async () => ({ from: () => query }) };
}

/** Open a /papers URL against `total` papers. */
async function open(href, total, error) {
  const url = new URL(href, ORIGIN);
  assert.equal(url.pathname, "/papers");
  const ranges = [];
  const supabase = fakeSupabase(total, error, ranges);
  const redirect = (to) => {
    throw Object.assign(new Error("redirect"), { to });
  };
  const resolve = (id) => {
    if (id === "nuqs/server") return nuqsServer;
    if (id === "react" || id === "react/jsx-runtime") return nodeRequire(id);
    if (id === "next/navigation") return { redirect };
    if (id === "next/link") return { default: function Link() {} };
    if (id === "@/lib/constants") return { siteConfig: { url: ORIGIN } };
    // Plain objects only: a stub proxy would look thenable to dynamic import().
    if (id === "@/lib/supabase/server") return supabase;
    if (id === "@/lib/supabase/mappers") return { mapArticleRow: (row) => row };
    if (id === "@/lib/data/articles") return load("lib/data/articles.ts", resolve);
    if (id.endsWith("/articles-pagination")) return load(`${id.slice(2)}.tsx`, resolve);
    return stubComponents();
  };

  const { default: Page } = load("app/papers/page.tsx", resolve);
  const params = {};
  for (const key of url.searchParams.keys()) {
    const values = url.searchParams.getAll(key);
    params[key] = values.length > 1 ? values : values[0];
  }
  let tree;
  try {
    tree = await Page({ searchParams: Promise.resolve(params) });
  } catch (thrown) {
    if (!thrown.to) throw thrown;
    return { redirect: thrown.to, ranges };
  }
  const list = await expand(tree, "PapersList");
  const pagination = await expand(list, "ArticlesPagination");
  return {
    ranges,
    ids: named(list, "ArticleCard").map((n) => n.props.article.id),
    links: named(pagination, "Link").map((n) => n.props.href),
    label: text(pagination),
    text: text(list),
  };
}

const at = (page) => `/papers?${new URLSearchParams({ page })}`;
const idsFrom = (start, length) => Array.from({ length }, (_, i) => start + i);

const FIRST_PAGE_INPUTS = [
  "0",
  "-1",
  "-999",
  "-1.5",
  "abc",
  "",
  " ",
  "NaN",
  "Infinity",
  "-Infinity",
  "0.5",
  "1.9",
  "-99999999999999999999999",
];
for (const page of FIRST_PAGE_INPUTS) {
  test(`page=${JSON.stringify(page)} shows the first page`, async () => {
    const actual = await open(at(page), SIZE * 3);
    assert.equal(actual.redirect, undefined);
    assert.deepEqual(actual, await open("/papers", SIZE * 3));
    assert.deepEqual(actual.ranges, [[0, SIZE - 1]]);
    assert.match(actual.label, /1 \/ 3/);
  });
}

test("a decimal page is truncated like the other catalogs", async () => {
  assert.deepEqual(await open(at("2.9"), SIZE * 3), await open(at("2"), SIZE * 3));
});

test("a repeated page param uses the first value", async () => {
  const actual = await open("/papers?page=2&page=3", SIZE * 3);
  assert.deepEqual(actual, await open(at("2"), SIZE * 3));
});

for (const [label, page] of [
  ["MAX_SAFE_INTEGER", String(Number.MAX_SAFE_INTEGER)],
  ["30 digits", "9".repeat(30)],
  ["400 digits, parsed as Infinity", "9".repeat(400)],
]) {
  test(`oversized page (${label}) redirects without a query`, async () => {
    const { redirect, ranges } = await open(at(page), SIZE * 3);
    assert.equal(redirect, "/papers");
    assert.deepEqual(ranges, []);
  });
}

for (const [label, page, total] of [
  ["one past the end", 4, SIZE * 3],
  ["far past the end", 999, SIZE * 3],
  ["large but exact", 1e12, SIZE * 3],
  ["no papers at all", 2, 0],
]) {
  test(`${label} redirects to a first page that does not loop`, async () => {
    const { redirect, ranges } = await open(at(page), total);
    assert.equal(redirect, "/papers");
    assert.deepEqual(ranges, [[(page - 1) * SIZE, page * SIZE - 1]]);
    const first = await open(redirect, total);
    assert.equal(first.redirect, undefined);
    assert.deepEqual(first.ids, idsFrom(0, Math.min(SIZE, total)));
  });
}

test("no papers shows the empty state on the first page", async () => {
  const { redirect, text: body } = await open("/papers", 0);
  assert.equal(redirect, undefined);
  assert.match(body, /暂无论文/);
});

test("a valid deep link shows its own rows and page links", async () => {
  const { redirect, ids, links, label } = await open(at(2), SIZE * 3);
  assert.equal(redirect, undefined);
  assert.deepEqual(ids, idsFrom(SIZE, SIZE));
  assert.match(label, /2 \/ 3/);
  assert.deepEqual([...new Set(links)].sort(), ["/papers", "/papers?page=3"]);
});

test("a partial last page is valid and has no next page", async () => {
  const { redirect, ids, links, label } = await open(at(3), SIZE * 2 + 1);
  assert.equal(redirect, undefined);
  assert.deepEqual(ids, [SIZE * 2]);
  assert.match(label, /3 \/ 3/);
  assert.deepEqual([...new Set(links)].sort(), ["/papers", "/papers?page=2"]);
});

test("only a stale offset is recovered from query errors", async () => {
  const stale = { code: "PGRST103" };
  assert.equal((await open(at(2), 0, stale)).redirect, "/papers");
  await assert.rejects(open("/papers", 0, stale), (thrown) => thrown === stale);
  for (const page of [1, 2]) {
    for (const code of ["57014", "PGRST301", undefined]) {
      const error = { code, message: "offline failure" };
      await assert.rejects(open(at(page), 0, error), (thrown) => thrown === error);
    }
  }
});
