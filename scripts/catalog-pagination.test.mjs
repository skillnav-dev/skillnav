// Offline regression for #105 S02: pagination boundaries of /skills, /mcp, /articles.
// Runs the real pages, grids, paginations, toolbars and data queries; only the
// framework, URL state and Supabase boundaries are stubbed.
// Needs installed deps, no network and no env vars.
// Run: node --test scripts/catalog-pagination.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import * as nuqsServer from "nuqs/server";

const nodeRequire = createRequire(import.meta.url);
const { formatUrl } = nodeRequire("next/dist/shared/lib/router/utils/format-url.js");
const srcUrl = new URL("../src/", import.meta.url);
const ORIGIN = "https://skillnav.dev";

/** Transpile one source file and evaluate it with the given import resolver. */
function load(path, resolve, env = {}) {
  const compilerOptions = {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX,
  };
  const source = readFileSync(new URL(path, srcUrl), "utf8");
  const { outputText } = ts.transpileModule(source, { fileName: path, compilerOptions });
  const testModule = { exports: {} };
  const run = new Function("require", "module", "exports", "process", outputText);
  run(resolve, testModule, testModule.exports, { env });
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

const CATALOGS = {
  skills: {
    size: 24,
    fetcher: "getSkillsWithCount",
    rows: "skills",
    filters: { q: "C++ & 智能体", category: "x", tab: "featured", sort: "latest" },
  },
  mcp: {
    size: 24,
    fetcher: "getMcpServersWithCount",
    rows: "servers",
    filters: { q: "C++ & 智能体", category: "x", sort: "latest", tier: "S" },
  },
  articles: {
    size: 18,
    fetcher: "getArticlesWithCount",
    rows: "articles",
    filters: { q: "C++ & 智能体", category: "x", source: "s", sort: "oldest" },
  },
};

const hrefOf = (scope, params) => `/${scope}?${new URLSearchParams(params)}`;

/** Render a catalog URL against `total` matching rows, including its grid. */
async function open(scope, href, total) {
  const { fetcher, rows } = CATALOGS[scope];
  const url = new URL(href, ORIGIN);
  assert.equal(url.pathname, `/${scope}`);
  const queries = [];
  const fetchRows = async (options) => {
    queries.push(options);
    const length = Math.max(0, Math.min(options.limit, total - options.offset));
    const githubUrl = "https://github.com/a/b";
    return { [rows]: Array.from({ length }, (_, id) => ({ id, slug: id, githubUrl })), total };
  };
  const data = new Proxy(
    {},
    { get: (_, name) => (name === fetcher ? fetchRows : async () => []) },
  );
  const redirect = (to) => {
    throw Object.assign(new Error("redirect"), { to });
  };
  const resolve = (id) => {
    if (id === "nuqs/server") return nuqsServer;
    if (id === "react" || id === "react/jsx-runtime") return nodeRequire(id);
    if (id === "next/navigation") return { redirect };
    if (id === "next/link") return { default: function Link() {} };
    if (id === "@/lib/constants") return { siteConfig: { url: ORIGIN } };
    if (id === "@/lib/data" || id.startsWith("@/lib/data/")) return data;
    if (id.endsWith("-search-params")) return load(`${id.slice(2)}.ts`, resolve);
    const real = id.match(/\/(skills|mcp|articles)-(grid|repo-grid|pagination)$/);
    if (real) return load(`components/${real[1]}${real[0]}.tsx`, resolve);
    return stubComponents();
  };

  const { default: Page } = load(`app/${scope}/page.tsx`, resolve);
  const searchParams = Promise.resolve(Object.fromEntries(url.searchParams));
  let tree;
  try {
    tree = await Page({ searchParams });
  } catch (error) {
    if (!error.to) throw error;
    return { redirect: error.to };
  }

  const grid = nodes(tree).find((n) => /^(Skills|MCP|Articles)Grid$/.test(n.type?.name));
  if (!grid) return { tree, query: queries[0] };
  let view = await grid.type(grid.props);
  const pagination = nodes(view).find((n) => /Pagination$/.test(n.type?.name));
  if (pagination) view = pagination.type(pagination.props);
  // ArticlesGrid fetches again; it must ask for the same rows as the page.
  for (const query of queries) assert.deepEqual(query, queries[0]);
  const links = named(view, "Link").map(({ props: { href: to } }) =>
    new URL(typeof to === "string" ? to : formatUrl(to), url).href,
  );
  return { tree, query: queries[0], links, label: text(view) };
}

/** Run one toolbar interaction on a URL and return the resulting params. */
function interact(scope, params, action) {
  const state = new URLSearchParams(params);
  // Same contract as nuqs: null or the default value removes the key.
  const useQueryState = (key, parser) => {
    const raw = state.get(key);
    const value = raw === null ? null : parser.parse(raw);
    const set = (next) => {
      if (next === null || parser.eq(next, parser.defaultValue)) state.delete(key);
      else state.set(key, parser.serialize(next));
    };
    return [value ?? parser.defaultValue, set];
  };
  const resolve = (id) => {
    if (id === "nuqs") return { useQueryState };
    if (id === "nuqs/server") return nuqsServer;
    if (id === "react") return { useTransition: () => [false, (run) => run()] };
    if (id === "react/jsx-runtime") return nodeRequire(id);
    if (id.endsWith("-search-params")) return load(`${id.slice(2)}.ts`, resolve);
    return stubComponents();
  };
  const [Toolbar] = Object.values(load(`components/${scope}/${scope}-toolbar.tsx`, resolve));
  action(Toolbar({ categories: ["x", "y"], sources: ["s", "t"], totalCount: 99 }));
  return Object.fromEntries(state);
}

const search = (value) => (tree) =>
  named(tree, "Input")[0].props.onChange({ target: { value } });
const clear = (tree) => nodes(tree).find((n) => n.type === "button").props.onClick();
const press = (label) => (tree) =>
  named(tree, "Button").find((n) => text(n) === label).props.onClick();
const choose = (index, value) => (tree) =>
  named(tree, "Select")[index].props.onValueChange(value);

// [label, action, changed params]; undefined means the param is removed.
const COMMON = [
  ["new keyword", search("新 词&page=9"), { q: "新 词&page=9" }],
  ["emptied keyword", search(""), { q: undefined }],
  ["clear button", clear, { q: undefined }],
  ["another category", press("y"), { category: "y" }],
  ["same category toggled off", press("x"), { category: undefined }],
  ["all categories", press("全部"), { category: undefined }],
];
const CHANGES = {
  skills: [
    ...COMMON,
    ["latest tab", press("最新"), { tab: "latest" }],
    ["repo tab", press("按仓库"), { tab: undefined, sort: undefined }],
    ["default sort", choose(0, "stars"), { sort: undefined }],
  ],
  mcp: [
    ...COMMON,
    ["editor picks off", press("编辑精选"), { tier: undefined }],
    ["default sort", choose(0, "stars"), { sort: undefined }],
  ],
  articles: [
    ...COMMON,
    ["another source", choose(0, "t"), { source: "t" }],
    ["all sources", choose(0, "all"), { source: undefined }],
    ["default sort", choose(1, "latest"), { sort: undefined }],
  ],
};

/** Call the real data query with Supabase answering with an error code. */
function queryWithError(scope, code, offset) {
  const { fetcher, size } = CATALOGS[scope];
  const response = { data: null, count: null, error: { code } };
  const query = new Proxy(
    {},
    { get: (_, name) => (name === "then" ? (done) => done(response) : () => query) },
  );
  const server = { createServerClient: async () => ({ from: () => query }) };
  // Plain objects only: a stub proxy would look thenable to dynamic import().
  const resolve = (id) => (id === "@/lib/supabase/server" ? server : {});
  const data = load(`lib/data/${scope}.ts`, resolve, {
    NEXT_PUBLIC_SUPABASE_URL: "https://offline.invalid",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "offline",
  });
  return data[fetcher]({ limit: size, offset });
}

for (const [scope, { size, filters, rows }] of Object.entries(CATALOGS)) {
  const at = (page) => hrefOf(scope, { ...filters, page });

  for (const page of ["0", "-1", "-999", "abc", "", " ", "NaN", "1.9"]) {
    test(`${scope}: page=${JSON.stringify(page)} shows the first page`, async () => {
      const expected = await open(scope, hrefOf(scope, filters), size * 3);
      const actual = await open(scope, at(page), size * 3);
      assert.equal(actual.redirect, undefined);
      assert.equal(actual.query.offset, 0);
      assert.deepEqual(actual.query, expected.query);
      assert.deepEqual(actual.links, expected.links);
      assert.match(actual.label, /1 \/ 3/);
    });
  }

  test(`${scope}: the last full page is valid and has no next page`, async () => {
    const { redirect, query, links, label } = await open(scope, at(3), size * 3);
    assert.equal(redirect, undefined);
    assert.equal(query.limit, size);
    assert.equal(query.offset, size * 2);
    assert.match(label, /3 \/ 3/);
    const pages = links.map((l) => Number(new URL(l).searchParams.get("page")) || 1);
    assert.ok(pages.length > 0 && pages.every((p) => p < 3), String(pages));
  });

  test(`${scope}: one full page has no pagination`, async () => {
    const { links } = await open(scope, hrefOf(scope, filters), size);
    assert.deepEqual(links, []);
  });

  for (const [label, page, total] of [
    ["one past the end", 4, size * 3],
    ["far past the end", 999, size * 3],
    ["no matches at all", 2, 0],
  ]) {
    test(`${scope}: ${label} redirects to the filtered first page`, async () => {
      const { redirect } = await open(scope, at(page), total);
      assert.ok(redirect, "must redirect instead of showing an empty page");
      const params = new URL(redirect, ORIGIN).searchParams;
      assert.deepEqual(Object.fromEntries(params), filters);
      const first = await open(scope, redirect, total);
      assert.equal(first.redirect, undefined, "must not loop");
      assert.equal(first.query.offset, 0);
    });
  }

  test(`${scope}: page links keep keyword and filters`, async () => {
    const current = await open(scope, at(2), size * 3);
    const offsets = new Set();
    for (const link of current.links) {
      const { redirect, query } = await open(scope, link, size * 3);
      assert.equal(redirect, undefined);
      assert.deepEqual({ ...query, offset: size }, current.query);
      offsets.add(query.offset);
    }
    assert.deepEqual([...offsets].sort((a, b) => a - b), [0, size * 2]);
  });

  for (const [label, action, changed] of CHANGES[scope]) {
    test(`${scope}: ${label} returns to page 1 and keeps other filters`, () => {
      const merged = Object.entries({ ...filters, ...changed });
      const expected = Object.fromEntries(merged.filter(([, v]) => v !== undefined));
      assert.deepEqual(interact(scope, { ...filters, page: "3" }, action), expected);
    });
  }

  test(`${scope}: only a stale offset is recovered from query errors`, async () => {
    const stale = await queryWithError(scope, "PGRST103", size);
    assert.deepEqual(stale, { [rows]: [], total: 0 });
    await assert.rejects(queryWithError(scope, "PGRST103", 0), { code: "PGRST103" });
    await assert.rejects(queryWithError(scope, "OTHER", size), { code: "OTHER" });
  });
}

test("skills: repo views ignore page instead of redirecting", async () => {
  const detail = await open("skills", "/skills?repo=a%2Fb&page=9", 1);
  assert.equal(detail.redirect, undefined);
  assert.equal(detail.query.offset, 0);
  assert.equal(named(detail.tree, "SkillsRepoDetail")[0].props.group.repo, "a/b");
  const index = await open("skills", "/skills?page=9", 1);
  assert.equal(index.redirect, undefined);
  assert.equal(named(index.tree, "SkillsRepoIndex").length, 1);
});
