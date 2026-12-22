// Offline regression for #107: hero search URL -> target page params -> data query.
// Runs the real component, param definitions and pages; only the framework and
// data boundaries are stubbed. Needs installed deps, no network and no env vars.
// Run: node --test scripts/hero-search.test.mjs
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
  const { outputText } = ts.transpileModule(
    readFileSync(new URL(path, srcUrl), "utf8"),
    {
      fileName: path,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
    },
  );
  const module = { exports: {} };
  new Function("require", "module", "exports", outputText)(
    resolve,
    module,
    module.exports,
  );
  return module.exports;
}

/** Every named export becomes a placeholder component with that name. */
function stubComponents() {
  return new Proxy(
    {},
    { get: (_, name) => Object.defineProperty(() => null, "name", { value: name }) },
  );
}

/** Depth-first search through a React element tree. */
function find(node, match) {
  if (Array.isArray(node)) {
    for (const child of node) {
      const hit = find(child, match);
      if (hit) return hit;
    }
    return undefined;
  }
  if (!node || typeof node !== "object" || !node.props) return undefined;
  return match(node) ? node : find(node.props.children, match);
}

/** Select a scope, type a query and submit; returns the pushed URLs. */
function submitHeroSearch(scope, text) {
  const pushed = [];
  const state = [];
  let cursor = 0;
  const useState = (initial) => {
    const i = cursor++;
    if (!(i in state)) state[i] = initial;
    return [state[i], (next) => (state[i] = next)];
  };
  const { HeroSearch } = load("components/home/hero-search.tsx", (id) => {
    if (id === "react") return { useState };
    if (id === "react/jsx-runtime") return nodeRequire(id);
    if (id === "next/navigation") {
      return { useRouter: () => ({ push: (url) => pushed.push(url) }) };
    }
    return stubComponents();
  });
  const render = () => {
    cursor = 0;
    return HeroSearch();
  };

  // Skills is the default scope, so leave the select untouched for it.
  if (scope !== "skills") {
    find(render(), (n) => n.type === "select").props.onChange({
      target: { value: scope },
    });
  }
  find(render(), (n) => n.props.type === "search").props.onChange({
    target: { value: text },
  });
  let prevented = false;
  find(render(), (n) => n.type === "form").props.onSubmit({
    preventDefault: () => (prevented = true),
  });
  assert.ok(prevented, "submit must not trigger a native form navigation");
  return pushed;
}

const TARGETS = {
  skills: {
    page: "app/skills/page.tsx",
    grid: "SkillsGrid",
    fetcher: "getSkillsWithCount",
    result: { skills: [{}], total: 1 },
  },
  mcp: {
    page: "app/mcp/page.tsx",
    grid: "MCPGrid",
    fetcher: "getMcpServersWithCount",
    result: { servers: [{}], total: 1 },
  },
  articles: {
    page: "app/articles/page.tsx",
    grid: "ArticlesGrid",
    fetcher: "getArticlesWithCount",
    result: { articles: [{}], total: 1 },
  },
};

/** Render the target page for a URL; returns its query options and grid props. */
async function openTarget(scope, href) {
  const target = TARGETS[scope];
  const url = new URL(href, "https://skillnav.dev");
  assert.equal(url.pathname, `/${scope}`);
  assert.equal(url.hash, "", "query text must not leak into the hash");

  const queries = [];
  const data = new Proxy(
    {},
    {
      get: (_, name) => async (options) => {
        if (name !== target.fetcher) return [];
        queries.push(options);
        return target.result;
      },
    },
  );
  const resolve = (id) => {
    if (id === "nuqs/server") return nuqsServer;
    if (id === "react" || id === "react/jsx-runtime") return nodeRequire(id);
    if (id === "next/navigation") {
      return {
        redirect: (to) => {
          throw new Error(`Unexpected redirect to ${to}`);
        },
      };
    }
    if (id === "@/lib/constants") {
      return { siteConfig: { url: "https://skillnav.dev" } };
    }
    if (id === "@/lib/data" || id.startsWith("@/lib/data/")) return data;
    if (id.endsWith("-search-params")) {
      return load(`${id.slice(2)}.ts`, resolve);
    }
    return stubComponents();
  };

  const { default: Page } = load(target.page, resolve);
  const searchParams = Promise.resolve(Object.fromEntries(url.searchParams));
  const tree = await Page({ searchParams });
  const grid = find(tree, (n) => n.type?.name === target.grid);
  assert.ok(grid, `${scope} must render ${target.grid}`);
  assert.equal(queries.length, 1);
  return { params: [...url.searchParams.keys()], query: queries[0], grid: grid.props };
}

const QUERIES = [
  ["Chinese", "智能体", "智能体"],
  ["surrounding spaces", "  智能体 \t", "智能体"],
  ["full-width spaces", "　智能体　", "智能体"],
  ["inner spaces", "Claude  代码 审查", "Claude  代码 审查"],
  ["URL delimiters", "C++ & C# = a/b?page=9", "C++ & C# = a/b?page=9"],
  ["percent signs", "100% %E4%B8%AD %2B", "100% %E4%B8%AD %2B"],
  ["punctuation", `"a,b" (c) 'd' <e> \\ ;:@`, `"a,b" (c) 'd' <e> \\ ;:@`],
  ["emoji", "🤖 机器人", "🤖 机器人"],
];

for (const scope of Object.keys(TARGETS)) {
  for (const [label, typed, expected] of QUERIES) {
    test(`${scope}: ${label} reaches the target page unchanged`, async () => {
      const pushed = submitHeroSearch(scope, typed);
      assert.equal(pushed.length, 1);
      const { params, query, grid } = await openTarget(scope, pushed[0]);
      assert.deepEqual(params, ["q"]);
      assert.equal(query.search, expected);
      assert.equal(query.offset, 0);
      assert.equal(grid.q, expected);
      assert.equal(grid.page, 1);
    });
  }

  test(`${scope}: blank input does not navigate`, () => {
    for (const blank of ["", "   ", "\t", "　"]) {
      assert.deepEqual(submitHeroSearch(scope, blank), []);
    }
  });

  test(`${scope}: existing deep links keep their filters`, async () => {
    const { query, grid } = await openTarget(
      scope,
      `/${scope}?q=a+b%2Bc&category=x&sort=latest&page=2`,
    );
    assert.equal(query.search, "a b+c");
    assert.equal(query.category, "x");
    assert.equal(query.sort, "latest");
    assert.equal(query.offset, query.limit);
    assert.equal(grid.page, 2);
  });
}
