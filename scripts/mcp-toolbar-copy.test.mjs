// Offline regression for #105 S09 and S10: copy language, accessible names and
// pressed states of the MCP filter toolbar.
// Invariant: fixed toolbar copy follows the page language and is Chinese by
// default; category values are data and stay as is; both languages write the
// same raw filter values, keep the other params and return to page 1. Search,
// clear and sort controls are named in the page language; a filter button is
// pressed exactly when it is highlighted.
// Runs the real list pages with the toolbar they mount; only the framework, URL
// state, leaf components and the data layer are stubbed.
// Needs installed deps, no network and no env vars.
// Run: node --test scripts/mcp-toolbar-copy.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import * as nuqsServer from "nuqs/server";

const nodeRequire = createRequire(import.meta.url);
const srcUrl = new URL("../src/", import.meta.url);
const HAN = /\p{Script=Han}/u;
const CATEGORIES = ["数据库", "Developer Tools"];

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

/** Import resolver whose URL state lives in `state`. */
function resolver(state, total) {
  const data = {
    getMcpCategories: async () => CATEGORIES,
    getMcpServersWithCount: async () => ({ servers: [{ slug: "files" }], total }),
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
    if (id === "@/lib/constants") return { siteConfig: { url: "https://skillnav.dev" } };
    if (id === "@/lib/data") return data;
    if (id.endsWith("-search-params")) return load(`${id.slice(2)}.ts`, resolve);
    if (id.endsWith("/mcp-toolbar")) return load(`${id.slice(2)}.tsx`, resolve);
    return stubComponents();
  };
  return resolve;
}

/** Open a list page and render the toolbar it mounts. */
async function openToolbar(path, params = {}, total = 99) {
  const state = new URLSearchParams(params);
  const { default: Page } = load(`app${path}/page.tsx`, resolver(state, total));
  const searchParams = Promise.resolve(Object.fromEntries(state));
  const [toolbar] = named(await Page({ searchParams }), "MCPToolbar");
  assert.ok(toolbar, "MCPToolbar must be on the page");
  return { bar: toolbar.type(toolbar.props), params: () => Object.fromEntries(state) };
}

/** Everything the toolbar shows, plus the raw values behind the sort options. */
function readBar(bar) {
  return {
    placeholder: named(bar, "Input")[0].props.placeholder,
    sort: named(bar, "SelectItem").map((n) => [n.props.value, text(n)]),
    buttons: named(bar, "Button").map(text),
    count: text(nodes(bar).find((n) => n.type === "p")),
  };
}

/** Accessible names of the controls that have no visible label. */
function readNames(bar) {
  const label = (node) => node?.props["aria-label"];
  return {
    search: label(named(bar, "Input")[0]),
    clear: label(nodes(bar).find((n) => n.type === "button")),
    sort: label(named(bar, "SelectTrigger")[0]),
  };
}

const COUNTS = [0, 1, 99];
const COPY = {
  "/mcp": {
    names: { search: "搜索 MCP Server", clear: "清空搜索", sort: "排序方式" },
    placeholder: "搜索 MCP Server...",
    sort: [["stars", "Stars 排序"], ["latest", "最新优先"]],
    editorsPick: "编辑精选",
    all: "全部",
    total: ["共 0 个 MCP Server", "共 1 个 MCP Server", "共 99 个 MCP Server"],
    found: ["找到 0 个 MCP Server", "找到 1 个 MCP Server", "找到 99 个 MCP Server"],
  },
  "/en/mcp": {
    names: { search: "Search MCP servers", clear: "Clear search", sort: "Sort by" },
    placeholder: "Search MCP servers...",
    sort: [["stars", "Stars"], ["latest", "Latest"]],
    editorsPick: "Editor's Pick",
    all: "All",
    total: ["0 MCP servers in total", "1 MCP server in total", "99 MCP servers in total"],
    found: ["Found 0 MCP servers", "Found 1 MCP server", "Found 99 MCP servers"],
  },
};

const FILTERS = { q: "C++ & 智能体", category: "数据库", sort: "latest", tier: "S" };

const search = (value) => (bar) => named(bar, "Input")[0].props.onChange({ target: { value } });
const clear = (bar) => nodes(bar).find((n) => n.type === "button").props.onClick();
const press = (label) => (bar) =>
  named(bar, "Button").find((n) => text(n) === label).props.onClick();
const sortBy = (label) => (bar) => {
  const option = named(bar, "SelectItem").find((n) => text(n) === label);
  named(bar, "Select")[0].props.onValueChange(option.props.value);
};

/** [label, action, changed params, starting filters]; undefined removes the param. */
const changes = ({ sort: [[, stars], [, latest]], editorsPick, all }) => [
  ["new keyword", search("新 词&page=9"), { q: "新 词&page=9" }],
  ["clear button", clear, { q: undefined }],
  ["another category", press("Developer Tools"), { category: "Developer Tools" }],
  ["Chinese category", press("数据库"), { category: "数据库" }, { ...FILTERS, category: undefined }],
  ["same category toggled off", press("数据库"), { category: undefined }],
  ["all categories", press(all), { category: undefined }],
  ["editor picks on", press(editorsPick), { tier: "S" }, { ...FILTERS, tier: undefined }],
  ["editor picks off", press(editorsPick), { tier: undefined }],
  ["latest sort", sortBy(latest), { sort: "latest" }, { ...FILTERS, sort: undefined }],
  ["default sort", sortBy(stars), { sort: undefined }],
];

const defined = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined));

for (const [path, copy] of Object.entries(COPY)) {
  test(`${path}: toolbar copy, with categories shown as is`, async () => {
    const { bar } = await openToolbar(path);
    assert.deepEqual(readBar(bar), {
      placeholder: copy.placeholder,
      sort: copy.sort,
      buttons: [copy.editorsPick, copy.all, ...CATEGORIES],
      count: copy.total[2],
    });
  });

  test(`${path}: result count, unfiltered and filtered`, async () => {
    // Sort and editor picks alone keep the "total" wording.
    const cases = [
      [{}, copy.total],
      [{ sort: "latest", tier: "S" }, copy.total],
      [{ q: "files" }, copy.found],
      [{ category: "数据库" }, copy.found],
    ];
    for (const [params, expected] of cases) {
      for (const [i, count] of COUNTS.entries()) {
        const { bar } = await openToolbar(path, params, count);
        assert.equal(readBar(bar).count, expected[i]);
      }
    }
  });

  test(`${path}: accessible names of search, clear and sort`, async () => {
    const { bar } = await openToolbar(path, { q: "files" });
    assert.deepEqual(readNames(bar), copy.names);
    // The clear button only exists while there is a keyword.
    const { bar: empty } = await openToolbar(path);
    assert.deepEqual(readNames(empty), { ...copy.names, clear: undefined });
  });

  test(`${path}: filter buttons are pressed exactly when highlighted`, async () => {
    const cases = [
      [{}, [copy.all]],
      [{ q: "files", sort: "latest" }, [copy.all]],
      [{ category: "数据库" }, ["数据库"]],
      [{ category: "Developer Tools" }, ["Developer Tools"]],
      [{ tier: "S" }, [copy.editorsPick]],
      [{ tier: "S", category: "数据库" }, [copy.editorsPick, "数据库"]],
      [{ tier: "A" }, [copy.all]],
      [{ category: "unknown" }, []],
    ];
    for (const [params, pressed] of cases) {
      const { bar } = await openToolbar(path, params);
      // Unpressed toggles must say false, not omit the attribute.
      const actual = named(bar, "Button").map((n) => [
        text(n),
        n.props["aria-pressed"],
        n.props.variant,
      ]);
      const expected = [copy.editorsPick, copy.all, ...CATEGORIES].map((label) => {
        const on = pressed.includes(label);
        return [label, on, on ? "default" : "outline"];
      });
      assert.deepEqual(actual, expected, JSON.stringify(params));
    }
  });

  for (const [label, action, changed, start = FILTERS] of changes(copy)) {
    test(`${path}: ${label} writes raw values and returns to page 1`, async () => {
      const { bar, params } = await openToolbar(path, { ...defined(start), page: "3" });
      action(bar);
      assert.deepEqual(params(), defined({ ...start, ...changed }));
    });
  }
}

test("/en/mcp: no Chinese besides category data", async () => {
  for (const params of [{}, { q: "files" }]) {
    const { bar } = await openToolbar("/en/mcp", params);
    const { placeholder, sort, buttons, count } = readBar(bar);
    const fixed = buttons.filter((label) => !CATEGORIES.includes(label));
    const names = Object.values(readNames(bar));
    assert.doesNotMatch([placeholder, ...sort.flat(), ...fixed, count, ...names].join(" "), HAN);
  }
});

test("MCPToolbar: Chinese by default", () => {
  const resolve = resolver(new URLSearchParams(), 1);
  const { MCPToolbar } = load("components/mcp/mcp-toolbar.tsx", resolve);
  const bar = MCPToolbar({ categories: [], totalCount: 1 });
  const { placeholder, sort, buttons, count } = readBar(bar);
  const zh = COPY["/mcp"];
  assert.deepEqual(readNames(bar), { ...zh.names, clear: undefined });
  assert.deepEqual(
    [placeholder, sort, buttons, count],
    [zh.placeholder, zh.sort, [zh.editorsPick, zh.all], zh.total[1]],
  );
});
