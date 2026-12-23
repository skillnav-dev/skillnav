// Offline regression for #105 S16: the /skills repo index used to group only the
// site-wide top 500 skills, so repos ranked below that were missing or short.
// Invariant: the index lists every repo once with its full skill count, in a
// stable order, from bounded batches; past the bound the page says so.
// Runs the real page, repo index and data query on in-memory rows; only the
// framework, leaf components and the Supabase client are stubbed.
// Needs installed deps, no network and no env vars.
// Run: node --test scripts/skills-repo-index.test.mjs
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

/** Rows number `from` to `to - 1`; ids follow the numbers, so ties do too. */
function rowsOf(repoOf, from, to, stars, status = "published") {
  return Array.from({ length: to - from }, (_, i) => {
    const id = String(from + i).padStart(5, "0");
    const github_url = `https://github.com/${repoOf(from + i)}/tree/main/skills/${id}`;
    return { id, slug: id, name: id, github_url, stars, status };
  });
}

/**
 * The subset of the Supabase query builder used by the repo index. Rows that
 * tie on every sort key change places between queries, as they may in Postgres.
 */
function queryRows(table, log, { maxRows = Infinity, failAt } = {}) {
  const index = log.length;
  let rows = index % 2 ? [...table].reverse() : [...table];
  const sorts = [];
  const entry = { range: null, returned: 0 };
  log.push(entry);
  const respond = () => {
    if (failAt === index) return { data: null, count: null, error: { code: "OTHER" } };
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
    const data = rows.slice(from, Math.min(to + 1, from + maxRows));
    entry.returned = data.length;
    return { data, count: rows.length, error: null };
  };
  const query = {
    select: () => query,
    order: (field, { ascending }) => {
      sorts.push([field, ascending ? 1 : -1]);
      return query;
    },
    eq: (field, value) => {
      rows = rows.filter((row) => row[field] === value);
      return query;
    },
    range: (from, to) => {
      entry.range = [from, to];
      return query;
    },
    then: (done, fail) => Promise.resolve().then(respond).then(done, fail),
  };
  return query;
}

/**
 * Open /skills on these table rows and render its repo index. `edit` returns the
 * table as it is from the second batch on.
 */
async function visit(table, { edit, ...options } = {}) {
  const log = [];
  const from = () => queryRows(log.length && edit ? edit(table) : table, log, options);
  const redirect = (to) => assert.fail(`unexpected redirect to ${to}`);
  const resolve = (id) => {
    if (id === "nuqs/server") return nuqsServer;
    if (id === "react" || id === "react/jsx-runtime") return nodeRequire(id);
    if (id === "next/navigation") return { redirect };
    if (id === "next/link") return { default: function Link() {} };
    if (id === "@/lib/constants") return { siteConfig: { url: "https://skillnav.dev" } };
    if (id === "@/lib/supabase/server") return { createServerClient: async () => ({ from }) };
    if (id === "@/lib/supabase/mappers") return load("lib/supabase/mappers.ts", resolve);
    if (id === "@/lib/data") {
      const { getSkillsWithCount } = load("lib/data/skills.ts", resolve);
      return { getSkillsWithCount, getSkillCategories: async () => [] };
    }
    if (id === "@/lib/skills-search-params") return load("lib/skills-search-params.ts", resolve);
    if (id.endsWith("/skills-repo-grid")) return load(`${id.slice(2)}.tsx`, resolve);
    return stubComponents();
  };

  const { default: Page } = load("app/skills/page.tsx", resolve);
  const tree = await Page({ searchParams: Promise.resolve({}) });
  const [index] = named(tree, "SkillsRepoIndex");
  const body = await index.type(index.props);
  return {
    // [repo, skill count] of every card, in display order.
    repos: named(body, "Link").map((link) => {
      const { searchParams } = new URL(link.props.href, "https://skillnav.dev");
      const count = named(link, "Badge").map(text).find((label) => label.endsWith(" Skills"));
      return [searchParams.get("repo"), parseInt(count, 10)];
    }),
    // The number in the cut-off notice; undefined without a notice.
    notice: text(body).match(/仅按前 (\d+) 个汇总/)?.[1],
    ranges: log.map((entry) => entry.range),
    returned: log.map((entry) => entry.returned),
  };
}

test("a repo that starts at row 501 is listed", async () => {
  const table = [
    ...rowsOf(() => "big/repo", 0, 500, 99),
    ...rowsOf(() => "a/b", 500, 501, 10),
    ...rowsOf(() => "draft/repo", 501, 502, 99, "draft"),
  ];
  const page = await visit(table);
  assert.deepEqual(page.repos, [["big/repo", 500], ["a/b", 1]]);
  assert.deepEqual(page.ranges, [[0, 499], [500, 999]]);
  assert.equal(page.notice, undefined);
});

test("a repo split across batches is one card with its full count", async () => {
  const table = [
    ...rowsOf(() => "big/repo", 0, 497, 99),
    ...rowsOf(() => "a/b", 497, 504, 10),
    // The same repo name under another owner stays apart.
    ...rowsOf(() => "c/b", 504, 510, 5),
  ];
  const page = await visit(table);
  assert.deepEqual(page.repos, [["big/repo", 497], ["a/b", 7], ["c/b", 6]]);
  assert.equal(page.notice, undefined);
});

test("skills with equal stars are read once each, in a stable order", async () => {
  const repos = ["z/z", "a/b", "m/n"];
  const table = rowsOf((i) => repos[i % 3], 0, 900, 10);
  for (const rows of [table, [...table].reverse()]) {
    const page = await visit(rows);
    assert.deepEqual(page.repos, repos.map((repo) => [repo, 300]));
    assert.deepEqual(page.returned, [500, 400]);
    assert.equal(page.notice, undefined);
  }
});

test("a lower row cap on the server hides no repo and keeps the bound", async () => {
  const repoOf = (i) => (i < 700 ? "big/repo" : "a/b");
  const page = await visit(rowsOf(repoOf, 0, 701, 10), { maxRows: 300 });
  assert.deepEqual(page.repos, [["big/repo", 700], ["a/b", 1]]);
  assert.deepEqual(page.returned, [300, 300, 101]);
  assert.equal(page.notice, undefined);

  const over = await visit(rowsOf(repoOf, 0, 1200, 10), { maxRows: 300 });
  assert.deepEqual(over.repos, [["big/repo", 700], ["a/b", 300]]);
  assert.deepEqual(over.returned, [300, 300, 300, 100]);
  assert.equal(over.notice, "1000");
});

test("reads stop at 1000 rows, and only past that the page says so", async () => {
  for (const [size, batches, notice] of [[0, 1], [500, 1], [1000, 2], [1001, 2, "1000"]]) {
    const page = await visit(rowsOf(() => "a/b", 0, size, 10));
    const message = `${size} rows`;
    assert.deepEqual(page.repos, size ? [["a/b", Math.min(size, 1000)]] : [], message);
    assert.equal(page.ranges.length, batches, message);
    assert.equal(page.notice, notice, message);
  }
});

test("rows added or removed between batches are never counted twice", async () => {
  const table = rowsOf(() => "a/b", 0, 600, 10);
  // The new top row is missed, and pushes a row already read into batch two.
  const added = rowsOf(() => "new/repo", 600, 601, 99);
  const grown = await visit(table, { edit: (rows) => [...added, ...rows] });
  assert.deepEqual(grown.repos, [["a/b", 600]]);
  assert.deepEqual(grown.returned, [500, 101]);
  assert.equal(grown.notice, "600");

  const shrunk = await visit(table, { edit: (rows) => rows.slice(0, 500) });
  assert.deepEqual(shrunk.repos, [["a/b", 500]]);
  assert.equal(shrunk.notice, undefined);
});

test("a failed batch is thrown, not shown as a shorter list", async () => {
  const table = rowsOf(() => "a/b", 0, 600, 10);
  for (const failAt of [0, 1]) {
    await assert.rejects(visit(table, { failAt }), { code: "OTHER" });
  }
});
