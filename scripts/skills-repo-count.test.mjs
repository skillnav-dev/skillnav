// Offline regression for #105 S14: the count above a /skills repo detail.
// Invariant: the count equals the cards shown for that exact owner/repo after
// the keyword and category filters, read with a single skills list query; flat
// lists keep their site-wide total and the repo index shows no count.
// Runs the real page, toolbar, lists and data query on in-memory rows; only the
// framework, URL state, leaf components and the Supabase client are stubbed.
// Needs installed deps, no network and no env vars.
// Run: node --test scripts/skills-repo-count.test.mjs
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

// slug, repo, name, category, featured, status
const ROWS = [
  // More rows than one flat page, all with more stars than the repos below.
  ...Array.from({ length: 30 }, (_, i) => [`big-${i}`, "big/repo", "big files", "搜索", true]),
  ["ab-1", "a/b", "pdf files", "数据库", true],
  ["ab-2", "a/b", "csv files", "数据库", false],
  ["ab-3", "a/b", "pdf notes", "测试", false],
  ["ab-draft", "a/b", "pdf draft files", "数据库", true, "draft"],
  // Same repo name under another owner, with a skill of the same name.
  ["cb-1", "c/b", "pdf files", "数据库", true],
  ["cb-2", "c/b", "web files", "搜索", true],
  // Starts with "a/b" but is another repo.
  ["abb-1", "a/bb", "pdf files", "数据库", true],
].map(([slug, repo, name, category, is_featured, status = "published"], i) => ({
  id: slug,
  slug,
  name,
  name_zh: null,
  github_url: `https://github.com/${repo}`,
  category,
  is_featured,
  quality_tier: "A",
  stars: 1000 - i,
  created_at: `2026-01-01T00:00:${String(i).padStart(2, "0")}Z`,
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

/** Open /skills with these params and render its toolbar and its list. */
async function visit(params) {
  let queries = 0;
  const from = (table) => {
    assert.equal(table, "skills");
    queries += 1;
    return queryRows();
  };
  const useQueryState = (key, parser) => {
    const value = key in params ? parser.parse(params[key]) : null;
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
    if (id === "@/lib/supabase/server") return { createServerClient: async () => ({ from }) };
    if (id === "@/lib/supabase/mappers") return load("lib/supabase/mappers.ts", resolve);
    if (id === "@/lib/data") {
      const { getSkillsWithCount } = load("lib/data/skills.ts", resolve);
      return { getSkillsWithCount, getSkillCategories: async () => ["数据库", "搜索", "测试"] };
    }
    if (id === "@/lib/skills-search-params") return load("lib/skills-search-params.ts", resolve);
    if (/\/skills-(toolbar|grid|repo-grid)$/.test(id)) return load(`${id.slice(2)}.tsx`, resolve);
    return stubComponents();
  };

  const { default: Page } = load("app/skills/page.tsx", resolve);
  const tree = await Page({ searchParams: Promise.resolve({ ...params }) });
  const [toolbar] = named(tree, "SkillsToolbar");
  const bar = toolbar.type(toolbar.props);
  const lists = nodes(tree).filter((n) =>
    /^Skills(RepoIndex|RepoDetail|Grid)$/.test(n.type?.name),
  );
  assert.equal(lists.length, 1, "the page must show exactly one list");
  const [list] = lists;
  const body = await list.type(list.props);
  return {
    view: list.type.name,
    count: nodes(bar).filter((n) => n.type === "p").map(text).join(""),
    cards: named(body, "SkillCard").map((n) => n.props.skill.slug),
    body: text(body),
    queries,
  };
}

/** The repo detail must show exactly `cards`, and count exactly those. */
async function assertDetail(params, cards, queries = 1) {
  const message = JSON.stringify(params);
  const page = await visit(params);
  assert.equal(page.view, "SkillsRepoDetail", message);
  assert.deepEqual(page.cards, cards, message);
  const prefix = params.q || params.category || params.tab ? "找到" : "共";
  assert.equal(page.count, `${prefix} ${cards.length} 个 Skills`, message);
  assert.equal(page.queries, queries, `skills list queries: ${message}`);
  return page;
}

test("repo detail: the count matches the filtered cards of that repo", async () => {
  for (const [filters, cards] of [
    [{}, ["ab-1", "ab-2", "ab-3"]],
    [{ q: "files" }, ["ab-1", "ab-2"]],
    [{ category: "数据库" }, ["ab-1", "ab-2"]],
    [{ q: "pdf", category: "数据库" }, ["ab-1"]],
  ]) {
    // None of these narrows or reorders a repo detail, so none changes its count.
    for (const extra of [{}, { page: "3" }, { sort: "latest" }, { tab: "featured" }]) {
      const { body } = await assertDetail({ repo: "a/b", ...filters, ...extra }, cards);
      assert.ok(body.includes(`${cards.length} Skills`), "the repo header must agree");
    }
  }
});

test("repo detail: a repo larger than one flat page is counted in full", async () => {
  const cards = Array.from({ length: 30 }, (_, i) => `big-${i}`);
  await assertDetail({ repo: "big/repo" }, cards);
});

test("repo detail: repos and skills sharing a name are counted apart", async () => {
  await assertDetail({ repo: "c/b" }, ["cb-1", "cb-2"]);
  for (const [repo, card] of [["a/b", "ab-1"], ["c/b", "cb-1"], ["a/bb", "abb-1"]]) {
    await assertDetail({ repo, q: "pdf files" }, [card]);
  }
});

test("repo detail: no matching row counts 0 and shows the empty state", async () => {
  for (const params of [
    { repo: "a/b", q: "nothing" },
    // Other repos match these filters, this one does not.
    { repo: "a/b", q: "web" },
    { repo: "a/b", category: "搜索" },
    { repo: "a/b", q: "web", page: "3" },
    // Unknown repos, one of them sharing its name with real ones.
    { repo: "x/b" },
    { repo: "b" },
  ]) {
    // A name without an owner is not a repo, so there is nothing to query.
    const queries = params.repo.includes("/") ? 1 : 0;
    const { body } = await assertDetail(params, [], queries);
    assert.match(body, /未找到该仓库/, JSON.stringify(params));
  }
});

test("flat lists keep their site-wide total, the repo index has no count", async () => {
  for (const [params, count, shown] of [
    [{ q: "files" }, "找到 35 个 Skills", 24],
    [{ q: "files", page: "2" }, "找到 35 个 Skills", 11],
    [{ category: "数据库" }, "找到 4 个 Skills", 4],
    [{ tab: "featured" }, "找到 34 个 Skills", 24],
    [{ sort: "latest" }, "共 36 个 Skills", 24],
  ]) {
    const page = await visit(params);
    const message = JSON.stringify(params);
    assert.equal(page.view, "SkillsGrid", message);
    assert.equal(page.count, count, message);
    assert.equal(page.cards.length, shown, message);
    assert.equal(page.queries, 1, message);
  }
  assert.equal((await visit({ sort: "latest" })).cards[0], "abb-1");

  const index = await visit({});
  assert.equal(index.view, "SkillsRepoIndex");
  assert.equal(index.count, "");
  assert.equal(index.queries, 1);
});
