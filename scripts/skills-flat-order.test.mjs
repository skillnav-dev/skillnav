// Offline regression for #105 S17: page order of the flat /skills lists.
// Invariant: with rows that tie on stars or created_at across page boundaries,
// walking every page shows each matching skill exactly once, sorted by the
// chosen field first and by the unique id only within a tie.
// Runs the real page, grid and data query on in-memory rows; only the
// framework, leaf components and the Supabase client are stubbed.
// Needs installed deps, no network and no env vars.
// Run: node --test scripts/skills-flat-order.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import * as nuqsServer from "nuqs/server";

const nodeRequire = createRequire(import.meta.url);
const srcUrl = new URL("../src/", import.meta.url);
const PAGE_SIZE = 24;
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

const named = (tree, name) => nodes(tree).filter((n) => n.type?.name === name);

// 60 rows match every filter; each group of 11 after them fails exactly one.
const DECOYS = [
  { status: "draft" },
  { category: "搜索" },
  { name: "csv files" },
  { is_featured: false },
  { quality_tier: "C" },
];
const COUNT = 60 + DECOYS.length * 11;
const ROWS = Array.from({ length: COUNT }, (_, i) => {
  // Unique, and in a different order than the rows are stored in.
  const id = `id-${String((i * 37) % COUNT).padStart(3, "0")}`;
  return {
    id,
    slug: id,
    name: "PDF files",
    name_zh: null,
    github_url: "https://github.com/a/b",
    category: "数据库",
    is_featured: true,
    quality_tier: i % 2 ? "A" : "B",
    // Most rows tie, a few rank above and below them.
    stars: [50, 50, 50, 50, 50, 90, 10][i % 7],
    created_at: `2026-01-0${[2, 2, 2, 2, 3, 1][i % 6]}T00:00:00Z`,
    status: "published",
    ...(i < 60 ? {} : DECOYS[Math.floor((i - 60) / 11)]),
  };
});

/**
 * The subset of the Supabase query builder used by the flat list. Rows that tie
 * on every sort key change places between queries, as they may in Postgres.
 */
function queryRows(log) {
  let rows = log.length % 2 ? [...ROWS].reverse() : [...ROWS];
  const entry = { sorts: [], range: null };
  log.push(entry);
  const keep = (match) => {
    rows = rows.filter(match);
    return query;
  };
  const respond = () => {
    rows.sort((a, b) => {
      for (const [field, sign] of entry.sorts) {
        if (a[field] !== b[field]) return a[field] < b[field] ? -sign : sign;
      }
      return 0;
    });
    assert.ok(entry.range, "every list read must be bounded");
    const [from, to] = entry.range;
    return { data: rows.slice(from, to + 1), count: rows.length, error: null };
  };
  const query = {
    select: () => query,
    order: (field, { ascending }) => {
      entry.sorts.push([field, ascending ? 1 : -1]);
      return query;
    },
    eq: (field, value) => keep((row) => row[field] === value),
    in: (field, values) => keep((row) => values.includes(row[field])),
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

/** Open one flat page and return its cards and the site-wide total. */
async function visit(params, log) {
  const from = (table) => {
    assert.equal(table, "skills");
    return queryRows(log);
  };
  const redirect = (to) => assert.fail(`unexpected redirect to ${to}`);
  const resolve = (id) => {
    if (id === "nuqs/server") return nuqsServer;
    if (id === "react" || id === "react/jsx-runtime") return nodeRequire(id);
    if (id === "next/navigation") return { redirect };
    if (id === "@/lib/constants") return { siteConfig: { url: "https://skillnav.dev" } };
    if (id === "@/lib/supabase/server") return { createServerClient: async () => ({ from }) };
    if (id === "@/lib/supabase/mappers") return load("lib/supabase/mappers.ts", resolve);
    if (id === "@/lib/data") {
      const { getSkillsWithCount } = load("lib/data/skills.ts", resolve);
      return { getSkillsWithCount, getSkillCategories: async () => ["数据库", "搜索"] };
    }
    if (id === "@/lib/skills-search-params") return load("lib/skills-search-params.ts", resolve);
    if (/\/skills-(grid|repo-grid)$/.test(id)) return load(`${id.slice(2)}.tsx`, resolve);
    return stubComponents();
  };

  const { default: Page } = load("app/skills/page.tsx", resolve);
  const tree = await Page({ searchParams: Promise.resolve({ ...params }) });
  const [grid] = named(tree, "SkillsGrid");
  assert.ok(grid, "the page must show the flat list");
  return {
    cards: named(grid.type(grid.props), "SkillCard").map((n) => n.props.skill.id),
    total: named(tree, "SkillsToolbar")[0].props.totalCount,
  };
}

/** The matching rows in the only order the pages may show them. */
function expectedRows(matches, field) {
  return ROWS.filter((row) => row.status === "published" && matches(row)).sort((a, b) => {
    if (a[field] !== b[field]) return a[field] < b[field] ? 1 : -1;
    return a.id < b.id ? -1 : 1;
  });
}

const isPdf = (row) => row.name === "PDF files";
const isDatabase = (row) => row.category === "数据库";
const isFeatured = (row) => row.is_featured && ["A", "B"].includes(row.quality_tier);
const FILTERS = [
  [{}, () => true],
  [{ q: "pdf" }, isPdf],
  [{ category: "数据库" }, isDatabase],
  [{ tab: "featured" }, isFeatured],
  [
    { q: "pdf", category: "数据库", tab: "featured" },
    (row) => isPdf(row) && isDatabase(row) && isFeatured(row),
  ],
];

test("the stand-in repeats and skips tied rows when only the main field sorts", async () => {
  for (const field of ["stars", "created_at"]) {
    const log = [];
    const seen = [];
    for (let from = 0; from < COUNT; from += PAGE_SIZE) {
      const query = queryRows(log).order(field, { ascending: false });
      const { data } = await query.range(from, from + PAGE_SIZE - 1);
      seen.push(...data.map((row) => row.id));
    }
    assert.equal(seen.length, COUNT);
    assert.ok(new Set(seen).size < COUNT, `${field}: ties must move between queries`);
  }
});

for (const [sort, field] of [["stars", "stars"], ["latest", "created_at"]]) {
  for (const [filters, matches] of FILTERS) {
    const params = { ...filters, sort };
    test(`every page shows its own rows: ${JSON.stringify(params)}`, async () => {
      const rows = expectedRows(matches, field);
      const ids = rows.map((row) => row.id);
      const pages = Math.ceil(rows.length / PAGE_SIZE);
      assert.ok(pages >= 3);

      const log = [];
      const seen = [];
      for (let page = 1; page <= pages; page += 1) {
        const start = (page - 1) * PAGE_SIZE;
        if (page > 1) {
          assert.equal(rows[start - 1][field], rows[start][field], "pages must split a tie");
        }
        const { cards, total } = await visit({ ...params, page: String(page) }, log);
        assert.equal(total, rows.length);
        seen.push(...cards);
      }
      assert.equal(new Set(seen).size, seen.length, "no skill may repeat on another page");
      assert.deepEqual([...seen].sort(), [...ids].sort(), "no skill may be missing");
      assert.deepEqual(seen, ids, "the main field sorts first, the id only breaks ties");
      assert.equal(log.length, pages, "one list query per page");

      // Going back answers from a query with the opposite tie order.
      if (log.length % 2 === 0) await visit({ ...params, page: "1" }, log);
      const back = await visit({ ...params, page: "1" }, log);
      assert.deepEqual(back.cards, ids.slice(0, PAGE_SIZE));
    });
  }
}

test("without a sort param the flat list pages by stars", async () => {
  const ids = expectedRows(isPdf, "stars").map((row) => row.id);
  const log = [];
  const seen = [];
  for (let page = 1; page <= Math.ceil(ids.length / PAGE_SIZE); page += 1) {
    seen.push(...(await visit({ q: "pdf", page: String(page) }, log)).cards);
  }
  assert.deepEqual(seen, ids);
});
