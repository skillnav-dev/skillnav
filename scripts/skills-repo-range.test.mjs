// Offline regression for #105 S15: repo details used to group the site-wide top
// 500 skills, so a repo ranked below that was missing or incomplete.
// Invariant: a repo detail shows and counts every matching skill of that exact
// owner/repo wherever it ranks site-wide, reading only that repo's rows, in
// bounded batches; past the bound the page says that it is incomplete.
// Runs the real page, toolbar, lists and data query on in-memory rows; only the
// framework, URL state, leaf components and the Supabase client are stubbed.
// Needs installed deps, no network and no env vars.
// Run: node --test scripts/skills-repo-range.test.mjs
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

/** `count` rows of one repo; like real data, they all share the repo's stars. */
function repoRows(repo, count, stars, extra = {}) {
  return Array.from({ length: count }, (_, i) => {
    const slug = `${repo}#${String(i).padStart(4, "0")}`;
    return {
      id: slug,
      slug,
      name: i % 2 ? "csv" : "pdf",
      name_zh: null,
      github_url: `https://github.com/${repo}${i % 2 ? `/tree/main/skills/${i}` : ""}`,
      category: i % 3 ? "搜索" : "数据库",
      stars,
      status: "published",
      ...extra,
    };
  });
}

const slugs = (rows) => rows.map((row) => row.slug);

/**
 * The subset of the Supabase query builder used by the skills list. Rows that
 * tie on every sort key change places between queries, as they may in Postgres.
 */
function queryRows(table, log, { maxRows, failAt } = {}) {
  const index = log.length;
  let rows = index % 2 ? [...table].reverse() : [...table];
  const sorts = [];
  const entry = { range: null, returned: 0 };
  log.push(entry);
  const keep = (match) => {
    rows = rows.filter(match);
    return query;
  };
  const respond = () => {
    if (failAt?.index === index) {
      return { data: null, count: null, error: { code: failAt.code } };
    }
    rows.sort((a, b) => {
      for (const [field, sign] of sorts) {
        if (a[field] !== b[field]) return a[field] < b[field] ? -sign : sign;
      }
      return 0;
    });
    assert.ok(entry.range, "every list read must be bounded");
    const [from, to] = entry.range;
    if (from > 0 && from >= rows.length) {
      return { data: null, count: null, error: { code: "PGRST103" } };
    }
    const data = rows.slice(from, Math.min(to + 1, from + (maxRows ?? Infinity)));
    entry.returned = data.length;
    return { data, count: rows.length, error: null };
  };
  const query = {
    select: () => query,
    order: (field, { ascending }) => {
      sorts.push([field, ascending ? 1 : -1]);
      return query;
    },
    eq: (field, value) => keep((row) => row[field] === value),
    // Postgres "~"; the pattern must stick to syntax that JS reads the same way.
    filter: (field, operator, pattern) => {
      assert.equal(operator, "match");
      return keep((row) => new RegExp(pattern).test(row[field] ?? ""));
    },
    // Only the keyword search, on keywords without LIKE wildcards or escapes.
    or: (filter) => {
      const [, keyword] = filter.match(/^name\.ilike\.%([^%_\\]*)%,name_zh\.ilike\.%\1%$/);
      return keep((row) => row.name.toLowerCase().includes(keyword.toLowerCase()));
    },
    range: (from, to) => {
      entry.range = [from, to];
      return query;
    },
    then: (done, fail) => Promise.resolve().then(respond).then(done, fail),
  };
  return query;
}

/** Open a repo detail on these table rows and render its toolbar and cards. */
async function visit(table, params, options) {
  const log = [];
  const from = () => queryRows(table, log, options);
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
      return { getSkillsWithCount, getSkillCategories: async () => ["数据库", "搜索"] };
    }
    if (id === "@/lib/skills-search-params") return load("lib/skills-search-params.ts", resolve);
    if (/\/skills-(toolbar|grid|repo-grid)$/.test(id)) return load(`${id.slice(2)}.tsx`, resolve);
    return stubComponents();
  };

  const { default: Page } = load("app/skills/page.tsx", resolve);
  const tree = await Page({ searchParams: Promise.resolve({ ...params }) });
  const [toolbar] = named(tree, "SkillsToolbar");
  const [detail] = named(tree, "SkillsRepoDetail");
  const body = detail.type(detail.props);
  return {
    total: toolbar.props.totalCount,
    count: nodes(toolbar.type(toolbar.props)).filter((n) => n.type === "p").map(text).join(""),
    cards: named(body, "SkillCard").map((n) => n.props.skill.slug),
    body: text(body),
    log,
  };
}

/** The detail must show and count exactly `rows`, without a cut-off notice. */
async function assertDetail(table, params, rows, options) {
  const message = JSON.stringify(params);
  const page = await visit(table, params, options);
  assert.deepEqual(page.cards, slugs(rows), message);
  assert.equal(page.total, rows.length, message);
  assert.ok(page.count.endsWith(` ${rows.length} 个 Skills`), message);
  if (rows.length) assert.ok(page.body.includes(`${rows.length} Skills`), message);
  assert.doesNotMatch(page.body, /仅显示前/, message);
  return page;
}

const FILTERS = [
  [{}, () => true],
  [{ q: "PDF" }, (row) => row.name === "pdf"],
  [{ category: "数据库" }, (row) => row.category === "数据库"],
  [{ q: "pdf", category: "数据库" }, (row) => row.name === "pdf" && row.category === "数据库"],
  [{ q: "nothing" }, () => false],
];

for (const [label, ahead] of [
  ["only from row 501 on", 500],
  ["across row 500", 497],
]) {
  test(`a repo ranked ${label} is shown and counted in full`, async () => {
    const target = repoRows("a/b", 7, 10);
    const drafts = repoRows("a/b", 1, 10, { id: "draft", slug: "draft", status: "draft" });
    const table = [...repoRows("big/repo", ahead, 99), ...target, ...drafts];
    for (const [filters, matches] of FILTERS) {
      const rows = target.filter(matches);
      const { log } = await assertDetail(table, { repo: "a/b", ...filters }, rows);
      assert.equal(log.length, 1);
      assert.equal(log[0].returned, rows.length, "other repos' rows must not be read");
    }
  });
}

test("repos that only share a prefix, owner or name stay apart", async () => {
  const repos = ["a/bb", "a/b-c", "a/b.c", "aa/b", "c/b", "A/B"];
  const target = repoRows("a/b", 3, 10);
  // Each lookalike alone fills a whole batch ahead of the target.
  const table = [...repos.flatMap((repo) => repoRows(repo, 500, 99)), ...target];
  for (const [filters, matches] of FILTERS) {
    const { log } = await assertDetail(table, { repo: "a/b", ...filters }, target.filter(matches));
    assert.equal(log.length, 1);
  }
  await assertDetail(table, { repo: "a/b.c" }, repoRows("a/b.c", 500, 99));
});

test("lookalikes ahead of a repo never use up its batches or row limit", async () => {
  const nested = { github_url: "https://github.com/x/y/tree/main/github.com/a/b_c/d" };
  for (const [repo, other, extra] of [
    ["a/b_c", "a/b-c"], ["a_b/c", "a-b/c"], ["a/b.c", "a/bxc"], ["a/b_c", "x/y", nested],
    ["a/b_c", "x/y", { github_url: "https://notgithub.com/a/b_c" }],
  ]) {
    const target = repoRows(repo, 7, 10);
    const table = [...repoRows(other, 1000, 99, extra), ...target];
    for (const [filters, matches] of FILTERS) {
      const rows = target.filter(matches);
      const params = { repo, ...filters };
      const { log } = await assertDetail(table, params, rows);
      assert.deepEqual(log.map((entry) => entry.returned), [rows.length]);
      // A server that returns only 2 rows per request.
      const capped = await assertDetail(table, params, rows, { maxRows: 2 });
      assert.equal(capped.log.length, Math.max(1, Math.ceil(rows.length / 2)));
    }
  }
});

test("a repo larger than one batch is read without gaps or repeats", async () => {
  for (const [size, batches] of [[500, 1], [501, 2], [1000, 2]]) {
    const target = repoRows("a/b", size, 10);
    const table = [...repoRows("big/repo", 600, 99), ...target];
    const { log } = await assertDetail(table, { repo: "a/b" }, target);
    assert.equal(log.length, batches, `${size} rows`);
  }
});

test("a lower row cap on the server does not hide rows", async () => {
  const target = repoRows("a/b", 501, 10);
  const { log } = await assertDetail(target, { repo: "a/b" }, target, { maxRows: 300 });
  assert.deepEqual(log.map((entry) => entry.returned), [300, 201]);
});

test("reads stop at 1000 rows, and the page says so", async () => {
  const target = repoRows("a/b_c", 1200, 10);
  const table = [...repoRows("a/b-c", 1000, 99), ...target];
  const page = await visit(table, { repo: "a/b_c" });
  assert.deepEqual(page.log.map((entry) => entry.range), [[0, 499], [500, 999]]);
  assert.deepEqual(page.cards, slugs(target.slice(0, 1000)));
  assert.equal(page.total, 1000);
  assert.match(page.body, /仅显示前 1000 个/);
  // Narrowing by filter reaches the rest.
  for (const [filters, matches] of FILTERS.slice(1)) {
    await assertDetail(table, { repo: "a/b_c", ...filters }, target.filter(matches));
  }
});

test("a malformed repo reads nothing and shows the empty state", async () => {
  const table = repoRows("a/b", 3, 10);
  for (const repo of ["%/%", "a/*", "a/b%", "a/b,status.eq.draft", "a/b/c", "a/", "/b", "b"]) {
    const { log, body } = await assertDetail(table, { repo }, []);
    assert.equal(log.length, 0, repo);
    assert.match(body, /未找到该仓库/, repo);
  }
});

test("only a range that ran out between batches is recovered from errors", async () => {
  const target = repoRows("a/b", 600, 10);
  const open = (index, code) => visit(target, { repo: "a/b" }, { failAt: { index, code } });
  const shrunk = await open(1, "PGRST103");
  assert.equal(shrunk.total, 500);
  assert.equal(shrunk.cards.length, 500);
  for (const [index, code] of [[0, "PGRST103"], [0, "OTHER"], [1, "OTHER"]]) {
    await assert.rejects(open(index, code), { code });
  }
});
