// Offline regression for #105 S13: leaving a /skills repo detail through its tabs.
// Invariant: clicking featured or latest always opens that site-wide list with
// the keyword and category kept; the repo tab and every other control stay in
// the repo; a detail deep link shows that repo whatever other params it has.
// Runs the real page, toolbar, lists and data query on in-memory rows; only the
// framework, URL state, leaf components and the Supabase client are stubbed.
// Needs installed deps, no network and no env vars.
// Run: node --test scripts/skills-repo-tabs.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import * as nuqsServer from "nuqs/server";

const nodeRequire = createRequire(import.meta.url);
const srcUrl = new URL("../src/", import.meta.url);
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

// slug, repo, name, category, featured, tier, stars, created_at, status
const ROWS = [
  ["ab-1", "a/b", "pdf files", "数据库", true, "A", 50, "2026-01", "published"],
  ["ab-2", "a/b", "csv files", "数据库", false, "B", 40, "2026-03", "published"],
  ["cd-1", "c/d", "db files", "数据库", true, "B", 90, "2026-02", "published"],
  ["cd-2", "c/d", "web files", "搜索", true, "A", 80, "2026-04", "published"],
  ["cd-3", "c/d", "db notes", "数据库", true, "A", 70, "2026-05", "published"],
  ["cd-4", "c/d", "top files", "数据库", true, "C", 60, "2026-06", "published"],
  ["cd-5", "c/d", "draft files", "数据库", true, "A", 99, "2026-07", "draft"],
].map(([slug, repo, name, category, is_featured, quality_tier, stars, created_at, status]) => ({
  id: slug,
  slug,
  name,
  name_zh: null,
  github_url: `https://github.com/${repo}`,
  category,
  is_featured,
  quality_tier,
  stars,
  created_at,
  status,
}));

/** The subset of the Supabase query builder used by the skills list. */
function queryRows() {
  let rows = [...ROWS];
  let range = [0, Infinity];
  const keep = (match) => {
    rows = rows.filter(match);
    return query;
  };
  const query = {
    select: () => query,
    order: (field, { ascending }) => {
      // Only the tiebreaker of a repo query ascends; no stars tie in these rows.
      assert.equal(ascending, field === "id");
      if (!ascending) rows.sort((a, b) => (a[field] < b[field] ? 1 : -1));
      return query;
    },
    eq: (field, value) => keep((row) => row[field] === value),
    in: (field, values) => keep((row) => values.includes(row[field])),
    filter: (field, operator, pattern) => {
      assert.equal(operator, "match");
      return keep((row) => new RegExp(pattern).test(row[field]));
    },
    or: (filter) => {
      const [, keyword] = filter.match(/^name\.ilike\.%(.*)%,name_zh\.ilike\.%\1%$/);
      return keep((row) => row.name.includes(keyword));
    },
    range: (from, to) => {
      range = [from, to + 1];
      return query;
    },
    then: (done) => done({ data: rows.slice(...range), count: rows.length, error: null }),
  };
  return query;
}

const VIEWS = ["SkillsRepoIndex", "SkillsRepoDetail", "SkillsGrid"];
const TABS = ["按仓库", "精选", "最新"];

/** Open /skills with these params: the list shown, its toolbar and a clicker. */
async function visit(params) {
  const state = new URLSearchParams(params);
  // Same contract as nuqs: null or the default value removes the key.
  const useQueryState = (key, parser) => {
    const raw = state.get(key);
    const value = raw === null ? null : parser.parse(raw);
    const set = (next) => {
      assert.equal(parser.shallow, false, `${key} must reload the server list`);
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
    if (id === "@/lib/supabase/server") {
      return { createServerClient: async () => ({ from: queryRows }) };
    }
    if (id === "@/lib/supabase/mappers") return load("lib/supabase/mappers.ts", resolve);
    if (id === "@/lib/data") {
      const { getSkillsWithCount } = load("lib/data/skills.ts", resolve);
      return { getSkillsWithCount, getSkillCategories: async () => ["数据库", "搜索"] };
    }
    if (id === "@/lib/skills-search-params") return load("lib/skills-search-params.ts", resolve);
    if (/\/skills-(toolbar|grid|repo-grid)$/.test(id)) return load(`${id.slice(2)}.tsx`, resolve);
    return stubComponents();
  };

  const { default: Page } = load("app/skills/page.tsx", resolve);
  const tree = await Page({ searchParams: Promise.resolve({ ...params }) });
  const lists = nodes(tree).filter((n) => VIEWS.includes(n.type?.name));
  assert.equal(lists.length, 1, "the page must show exactly one list");
  const [list] = lists;
  const [toolbar] = named(tree, "SkillsToolbar");
  const bar = toolbar.type(toolbar.props);
  const buttons = named(bar, "Button");
  return {
    view: list.type.name,
    cards: named(await list.type(list.props), "SkillCard").map((n) => n.props.skill.slug),
    total: toolbar.props.totalCount,
    pressed: buttons
      .filter((n) => n.props["aria-pressed"])
      .map(text)
      .filter((label) => TABS.includes(label)),
    click(label) {
      buttons.find((n) => text(n) === label).props.onClick();
      return Object.fromEntries(state);
    },
    search(value) {
      named(bar, "Input")[0].props.onChange({ target: { value } });
      return Object.fromEntries(state);
    },
    sortBy(value) {
      named(bar, "Select")[0].props.onValueChange(value);
      return Object.fromEntries(state);
    },
  };
}

const REPO = { repo: "a/b" };
const REPO_CARDS = ["ab-1", "ab-2"];

// Filters kept while switching, and the site-wide rows each tab must then show.
const SWITCHES = [
  {
    filters: {},
    featured: ["cd-1", "cd-2", "cd-3", "ab-1"],
    latest: ["cd-4", "cd-3", "cd-2", "ab-2", "cd-1", "ab-1"],
  },
  {
    filters: { q: "files" },
    featured: ["cd-1", "cd-2", "ab-1"],
    latest: ["cd-4", "cd-2", "ab-2", "cd-1", "ab-1"],
  },
  {
    filters: { category: "数据库" },
    featured: ["cd-1", "cd-3", "ab-1"],
    latest: ["cd-4", "cd-3", "ab-2", "cd-1", "ab-1"],
  },
  {
    filters: { q: "files", category: "数据库" },
    featured: ["cd-1", "ab-1"],
    latest: ["cd-4", "ab-2", "cd-1", "ab-1"],
  },
];
const TARGETS = [
  ["精选", "featured", { tab: "featured" }],
  ["最新", "latest", { tab: "latest", sort: "latest" }],
];
// What a detail link may already carry; none of it changes which repo it shows.
const DETAIL_EXTRAS = [
  {},
  { page: "3" },
  { sort: "latest" },
  { tab: "featured" },
  { tab: "latest", sort: "latest" },
];

for (const [label, key, written] of TARGETS) {
  test(`repo detail: ${label} opens the site-wide list and keeps the filters`, async () => {
    for (const { filters, [key]: cards } of SWITCHES) {
      for (const extra of DETAIL_EXTRAS) {
        const start = { ...REPO, ...filters, ...extra };
        const message = JSON.stringify(start);
        const params = (await visit(start)).click(label);
        assert.deepEqual(params, { ...filters, ...written }, message);
        const next = await visit(params);
        assert.equal(next.view, "SkillsGrid", message);
        assert.deepEqual(next.cards, cards, message);
        assert.equal(next.total, cards.length, message);
        assert.deepEqual(next.pressed, [label], message);
      }
    }
  });
}

test("repo detail: deep links show the repo before any click", async () => {
  for (const { filters } of SWITCHES) {
    for (const extra of DETAIL_EXTRAS) {
      const params = { ...REPO, ...filters, ...extra };
      const { view, cards } = await visit(params);
      assert.equal(view, "SkillsRepoDetail", JSON.stringify(params));
      assert.deepEqual(cards, REPO_CARDS, JSON.stringify(params));
    }
  }
});

test("repo detail: the repo tab stays in the repo and keeps the filters", async () => {
  for (const { filters } of SWITCHES) {
    for (const extra of DETAIL_EXTRAS) {
      const start = { ...REPO, ...filters, ...extra };
      const message = JSON.stringify(start);
      const params = (await visit(start)).click("按仓库");
      assert.deepEqual(params, { ...REPO, ...filters }, message);
      const next = await visit(params);
      assert.equal(next.view, "SkillsRepoDetail", message);
      assert.deepEqual(next.cards, REPO_CARDS, message);
      assert.deepEqual(next.pressed, ["按仓库"], message);
    }
  }
});

test("repo detail: search, category and sort stay in the repo", async () => {
  for (const [act, changed, cards] of [
    [(page) => page.search("pdf"), { q: "pdf" }, ["ab-1"]],
    [(page) => page.click("数据库"), { category: "数据库" }, REPO_CARDS],
    [(page) => page.sortBy("latest"), { sort: "latest" }, REPO_CARDS],
  ]) {
    const params = act(await visit({ ...REPO, page: "3" }));
    assert.deepEqual(params, { ...REPO, ...changed });
    const next = await visit(params);
    assert.equal(next.view, "SkillsRepoDetail");
    assert.deepEqual(next.cards, cards);
  }
});

test("after leaving a repo, the repo tab returns to the repo index", async () => {
  for (const [label] of TARGETS) {
    const list = await visit((await visit(REPO)).click(label));
    const params = list.click("按仓库");
    assert.deepEqual(params, {});
    assert.equal((await visit(params)).view, "SkillsRepoIndex");
  }
});
