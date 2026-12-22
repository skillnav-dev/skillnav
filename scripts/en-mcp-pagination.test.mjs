// Offline regression for #105 S06: paging and filtering inside /en/mcp.
// Invariant: page links and filter changes stay on /en/mcp and keep the other
// filters; every filter change lands on page 1; a valid deep link is served as is.
// Runs the real page with the toolbar and grid it mounts; only the framework,
// URL state, leaf components and the data layer are stubbed.
// Needs installed deps, no network and no env vars.
// Run: node --test scripts/en-mcp-pagination.test.mjs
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
const PATH = "/en/mcp";
const SIZE = 24;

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
  new Function("require", "module", "exports", outputText)(resolve, testModule, testModule.exports);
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
function expand(tree, name) {
  const [node] = named(tree, name);
  assert.ok(node, `${name} must be on the page`);
  return node.type(node.props);
}

const hrefOf = (params) => `${PATH}?${new URLSearchParams(params)}`;

/** Path and non-empty params of a URL; an empty param means "not set". */
function parts(href) {
  const { origin, pathname, searchParams } = new URL(href, ORIGIN);
  assert.equal(origin, ORIGIN);
  return { pathname, params: Object.fromEntries([...searchParams].filter(([, v]) => v)) };
}

/** Open an /en/mcp URL against `total` matching rows. */
async function open(href, total) {
  const url = new URL(href, ORIGIN);
  assert.equal(url.pathname, PATH, "must stay on the English page");
  const state = new URLSearchParams(url.searchParams);
  const queries = [];
  const data = {
    getMcpCategories: async () => ["x", "y"],
    getMcpServersWithCount: async (options) => {
      queries.push(options);
      const { limit, offset } = options;
      const length = Math.max(0, Math.min(limit, total - offset));
      return { servers: Array.from({ length }, (_, i) => ({ slug: offset + i })), total };
    },
  };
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
  const redirect = (to) => assert.fail(`unexpected redirect to ${to}`);
  const resolve = (id) => {
    if (id === "nuqs") return { useQueryState };
    if (id === "nuqs/server") return nuqsServer;
    if (id === "react") {
      return { ...nodeRequire(id), useTransition: () => [false, (run) => run()] };
    }
    if (id === "react/jsx-runtime") return nodeRequire(id);
    if (id === "next/navigation") return { redirect };
    if (id === "next/link") return { default: function Link() {} };
    if (id === "@/lib/constants") return { siteConfig: { url: ORIGIN } };
    if (id === "@/lib/data") return data;
    if (id.endsWith("-search-params")) return load(`${id.slice(2)}.ts`, resolve);
    if (/\/mcp-(grid|toolbar)$/.test(id)) return load(`${id.slice(2)}.tsx`, resolve);
    return stubComponents();
  };

  const { default: Page } = load("app/en/mcp/page.tsx", resolve);
  const tree = await Page({ searchParams: Promise.resolve(Object.fromEntries(state)) });
  const grid = expand(tree, "MCPGrid");
  return {
    queries,
    toolbar: expand(tree, "MCPToolbar"),
    ids: named(grid, "MCPCard").map((n) => n.props.server.slug),
    // Query-only links resolve against the current URL, as in the browser.
    links: named(grid, "Link").map(({ props: { href: to } }) =>
      new URL(typeof to === "string" ? to : formatUrl(to), url).href,
    ),
    label: text(grid),
    // The toolbar only writes params; the path is the one it is mounted on.
    current: () => `${url.pathname}?${state}`,
  };
}

/** The query and rows of `page` must match `filters` exactly. */
function assertRows({ queries, ids }, filters, page, total) {
  const { q = "", category = "", sort = "", tier = "" } = filters;
  const offset = (page - 1) * SIZE;
  assert.deepEqual(queries, [{ limit: SIZE, offset, category, search: q, sort, tier }]);
  const length = Math.min(SIZE, total - offset);
  assert.deepEqual(ids, Array.from({ length }, (_, i) => offset + i));
}

const FILTERS = { q: "C++ & 100% #智能体", category: "x", sort: "latest", tier: "S" };
const FILTER_SETS = [
  ["no filters", {}],
  ...Object.entries(FILTERS).map(([key, value]) => [`only ${key}`, { [key]: value }]),
  ["all filters", FILTERS],
];

// [page in the URL, page shown, total rows, pages linked to]
const DEEP_LINKS = [
  [undefined, 1, SIZE * 3, [2]],
  [1, 1, SIZE * 3, [2]],
  [2, 2, SIZE * 3, [1, 3]],
  [3, 3, SIZE * 3, [2]],
  [3, 3, SIZE * 2 + 1, [2]],
];

for (const [kind, filters] of FILTER_SETS) {
  for (const [page, shown, total, linked] of DEEP_LINKS) {
    const name = `page=${page ?? "(none)"} of ${total} rows, ${kind}`;
    test(`${PATH}: ${name}: shows its rows and links to English pages`, async () => {
      const view = await open(hrefOf(page ? { ...filters, page } : filters), total);
      assertRows(view, filters, shown, total);
      assert.match(view.label, new RegExp(`${shown} / 3`));
      assert.deepEqual(
        view.links.map(parts),
        linked.map((to) => ({
          pathname: PATH,
          params: to > 1 ? { ...filters, page: String(to) } : filters,
        })),
      );
      for (const [i, link] of view.links.entries()) {
        assertRows(await open(link, total), filters, linked[i], total);
      }
    });
  }
}

const search = (value) => (bar) => named(bar, "Input")[0].props.onChange({ target: { value } });
const clear = (bar) => nodes(bar).find((n) => n.type === "button").props.onClick();
const press = (label) => (bar) =>
  named(bar, "Button").find((n) => text(n) === label).props.onClick();
const sortBy = (value) => (bar) => named(bar, "Select")[0].props.onValueChange(value);

// [label, action, changed params, starting filters]; undefined removes the param.
const CHANGES = [
  ["new keyword", search("新 词&page=9"), { q: "新 词&page=9" }],
  ["emptied keyword", search(""), { q: undefined }],
  ["clear button", clear, { q: undefined }],
  ["another category", press("y"), { category: "y" }],
  ["same category toggled off", press("x"), { category: undefined }],
  ["all categories", press("All"), { category: undefined }],
  ["editor picks off", press("Editor's Pick"), { tier: undefined }],
  ["editor picks on", press("Editor's Pick"), { tier: "S" }, { ...FILTERS, tier: undefined }],
  ["default sort", sortBy("stars"), { sort: undefined }],
  ["latest sort", sortBy("latest"), { sort: "latest" }, { ...FILTERS, sort: undefined }],
];

const defined = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined));

for (const [label, action, changed, start = FILTERS] of CHANGES) {
  for (const page of [2, 3]) {
    test(`${PATH}: ${label} on page ${page} returns to page 1`, async () => {
      const view = await open(hrefOf({ ...defined(start), page }), SIZE * 3);
      action(view.toolbar);
      const expected = defined({ ...start, ...changed });
      const target = view.current();
      assert.equal(new URL(target, ORIGIN).searchParams.has("page"), false);
      assert.deepEqual(parts(target), { pathname: PATH, params: expected });
      assertRows(await open(target, SIZE * 3), expected, 1, SIZE * 3);
    });
  }
}
