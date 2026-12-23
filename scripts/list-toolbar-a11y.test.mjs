// Offline regression for #105 S11: accessible names and pressed states of the
// /skills and /articles filter toolbars.
// Invariant: search, clear, sort and source controls have a fixed name, while
// the selects still show their current value; a tab or category button is
// pressed exactly when it is highlighted.
// Runs the real list pages with the toolbar they mount; only the framework, URL
// state, leaf components and the data layer are stubbed. How interactions change
// the URL is covered by catalog-pagination.test.mjs.
// Needs installed deps, no network and no env vars.
// Run: node --test scripts/list-toolbar-a11y.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import * as nuqsServer from "nuqs/server";

const nodeRequire = createRequire(import.meta.url);
const srcUrl = new URL("../src/", import.meta.url);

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
const label = (node) => node?.props["aria-label"];

const PAGES = {
  "/skills": {
    toolbar: "SkillsToolbar",
    data: {
      getSkillCategories: ["数据库", "Developer Tools"],
      getSkillsWithCount: { skills: [{ slug: "a" }], total: 99 },
    },
    names: { search: "搜索 Skills", clear: "清空搜索", selects: ["排序方式"] },
    selected: [
      [{ tab: "featured" }, ["Stars 排序"]],
      [{ sort: "latest" }, ["最新优先"]],
    ],
    // Every button in display order, with its variant when not highlighted.
    buttons: [
      ["按仓库", "ghost"],
      ["精选", "ghost"],
      ["最新", "ghost"],
      ["全部", "outline"],
      ["数据库", "outline"],
      ["Developer Tools", "outline"],
    ],
    pressed: [
      [{}, ["按仓库", "全部"]],
      [{ repo: "a/b" }, ["按仓库", "全部"]],
      [{ q: "files", sort: "latest" }, ["按仓库", "全部"]],
      [{ tab: "featured" }, ["精选", "全部"]],
      [{ tab: "latest", sort: "latest" }, ["最新", "全部"]],
      [{ category: "数据库" }, ["按仓库", "数据库"]],
      [{ tab: "featured", category: "Developer Tools" }, ["精选", "Developer Tools"]],
      [{ tab: "unknown", category: "unknown" }, []],
    ],
  },
  "/articles": {
    toolbar: "ArticlesToolbar",
    data: {
      getArticleCategories: ["tutorial", "未收录分类"],
      getArticleSources: ["anthropic", "未收录来源"],
      getArticlesWithCount: { articles: [{ slug: "a" }], total: 99 },
    },
    names: { search: "搜索文章", clear: "清空搜索", selects: ["文章来源", "排序方式"] },
    selected: [
      [{}, ["全部来源", "最新优先"]],
      [{ source: "anthropic" }, ["Anthropic", "最新优先"]],
      [{ source: "未收录来源", sort: "oldest" }, ["未收录来源", "最早优先"]],
    ],
    buttons: [
      ["全部", "outline"],
      ["教程", "outline"],
      ["未收录分类", "outline"],
    ],
    pressed: [
      [{}, ["全部"]],
      [{ q: "files", source: "anthropic", sort: "oldest" }, ["全部"]],
      [{ category: "tutorial" }, ["教程"]],
      [{ category: "未收录分类", source: "anthropic" }, ["未收录分类"]],
      [{ category: "unknown" }, []],
    ],
  },
};

/** Open a list page and render the toolbar it mounts. */
async function openToolbar(path, params = {}, overrides = {}) {
  const { toolbar: name, data } = PAGES[path];
  const state = new URLSearchParams(params);
  const rows = Object.fromEntries(
    Object.entries({ ...data, ...overrides }).map(([key, value]) => [key, async () => value]),
  );
  const useQueryState = (key, parser) => {
    const raw = state.get(key);
    const value = raw === null ? null : parser.parse(raw);
    return [value ?? parser.defaultValue, () => assert.fail("rendering must not write params")];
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
    if (id === "@/lib/data" || id === "@/lib/data/articles") return rows;
    if (id.endsWith("-search-params") || id === "@/lib/article-constants") {
      return load(`${id.slice(2)}.ts`, resolve);
    }
    if (/\/(skills|articles)-toolbar$/.test(id)) return load(`${id.slice(2)}.tsx`, resolve);
    return stubComponents();
  };
  const { default: Page } = load(`app${path}/page.tsx`, resolve);
  const searchParams = Promise.resolve(Object.fromEntries(state));
  const [toolbar] = named(await Page({ searchParams }), name);
  assert.ok(toolbar, `${name} must be on the page`);
  return toolbar.type(toolbar.props);
}

/** Names of the controls without a visible label, selects in display order. */
function readNames(bar) {
  return {
    search: label(named(bar, "Input")[0]),
    clear: label(nodes(bar).find((n) => n.type === "button")),
    selects: named(bar, "SelectTrigger").map(label),
  };
}

/** What each select shows: the text of the option matching its value. */
function readSelected(bar) {
  return named(bar, "Select").map((select) => {
    const [trigger] = named(select, "SelectTrigger");
    assert.equal(named(trigger, "SelectValue").length, 1, "the trigger must show its value");
    return text(named(select, "SelectItem").find((n) => n.props.value === select.props.value));
  });
}

for (const [path, page] of Object.entries(PAGES)) {
  test(`${path}: accessible names of search, clear and selects`, async () => {
    assert.deepEqual(readNames(await openToolbar(path, { q: "files" })), page.names);
    // The clear button only exists while there is a keyword.
    const empty = readNames(await openToolbar(path));
    assert.deepEqual(empty, { ...page.names, clear: undefined });
  });

  test(`${path}: select names stay fixed while the shown value changes`, async () => {
    for (const [params, selected] of page.selected) {
      const bar = await openToolbar(path, params);
      assert.deepEqual(readNames(bar).selects, page.names.selects, JSON.stringify(params));
      assert.deepEqual(readSelected(bar), selected, JSON.stringify(params));
    }
  });

  test(`${path}: filter buttons are pressed exactly when highlighted`, async () => {
    for (const [params, pressed] of page.pressed) {
      const bar = await openToolbar(path, params);
      // Unpressed toggles must say false, not omit the attribute.
      const actual = named(bar, "Button").map((n) => [
        text(n),
        n.props["aria-pressed"],
        n.props.variant,
      ]);
      const expected = page.buttons.map(([name, plain]) => {
        const on = pressed.includes(name);
        return [name, on, on ? "default" : plain];
      });
      assert.deepEqual(actual, expected, JSON.stringify(params));
    }
  });
}

test("/articles: without sources only the sort select remains, still named", async () => {
  const bar = await openToolbar("/articles", {}, { getArticleSources: [] });
  assert.deepEqual(readNames(bar).selects, ["排序方式"]);
});
