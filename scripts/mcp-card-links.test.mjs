// Offline regression for #105 S07: MCP list card -> detail page language.
// Invariant: a card on /mcp opens /mcp/<slug> and a card on /en/mcp opens
// /en/mcp/<slug>, on every page and with filters; GitHub links stay external.
// Runs the real list pages, grid, card and detail metadata; only the framework,
// leaf components and the data layer are stubbed.
// Needs installed deps, no network and no env vars.
// Run: node --test scripts/mcp-card-links.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import * as nuqsServer from "nuqs/server";

const nodeRequire = createRequire(import.meta.url);
const { formatUrl } = nodeRequire("next/dist/shared/lib/router/utils/format-url.js");
const srcUrl = new URL("../src/", import.meta.url);
const ORIGIN = "https://skillnav.dev";
const SIZE = 24;
const TOTAL = SIZE * 2 + 1;

const SERVERS = Array.from({ length: TOTAL }, (_, i) => ({
  id: `id-${i}`,
  slug: `server-${i}`,
  name: `Server ${i}`,
  nameZh: `服务 ${i}`,
  githubUrl: `https://github.com/acme/server-${i}`,
  stars: 0,
  toolsCount: 0,
}));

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

const named = (tree, name) => nodes(tree).filter((n) => n.type?.name === name);

/** Import resolver shared by lists and details; `lookups` records slug queries. */
function resolver(lookups = []) {
  const data = {
    getMcpCategories: async () => ["x"],
    getMcpServersWithCount: async ({ limit, offset }) => ({
      servers: SERVERS.slice(offset, offset + limit),
      total: TOTAL,
    }),
    getMcpServerBySlug: async (slug) => {
      lookups.push(slug);
      return SERVERS.find((s) => s.slug === slug) ?? null;
    },
  };
  const redirect = (to) => assert.fail(`unexpected redirect to ${to}`);
  const resolve = (id) => {
    if (id === "nuqs/server") return nuqsServer;
    if (id === "react") {
      return { ...nodeRequire(id), useState: (initial) => [initial, () => {}] };
    }
    if (id === "react/jsx-runtime") return nodeRequire(id);
    if (id === "next/navigation") return { redirect };
    if (id === "next/link") return { default: function Link() {} };
    if (id === "@/lib/constants") return { siteConfig: { url: ORIGIN, name: "SkillNav" } };
    if (id === "@/lib/data") return data;
    if (id.endsWith("-search-params")) return load(`${id.slice(2)}.ts`, resolve);
    if (/\/mcp-(grid|card)$/.test(id)) return load(`${id.slice(2)}.tsx`, resolve);
    return stubComponents();
  };
  return resolve;
}

/** Title link and external links of one rendered card. */
function cardLinks(card) {
  const view = card.type(card.props);
  const titles = named(view, "Link").map((n) => n.props.href);
  assert.equal(titles.length, 1, "a card has exactly one internal link");
  const external = nodes(view)
    .filter((n) => n.type === "a")
    .map(({ props: { href, target, rel } }) => ({ href, target, rel }));
  return { detail: titles[0], external };
}

/** Open a list URL and render its grid with every card. */
async function openList(href) {
  const url = new URL(href, ORIGIN);
  const { default: Page } = load(`app${url.pathname}/page.tsx`, resolver());
  const searchParams = Promise.resolve(Object.fromEntries(url.searchParams));
  const [grid] = named(await Page({ searchParams }), "MCPGrid");
  assert.ok(grid, "MCPGrid must be on the page");
  const view = grid.type(grid.props);
  return {
    cards: named(view, "MCPCard").map(cardLinks),
    // Query-only links resolve against the current URL, as in the browser.
    pages: named(view, "Link").map(({ props: { href: to } }) =>
      new URL(typeof to === "string" ? to : formatUrl(to), url).href,
    ),
  };
}

/** Follow a detail link to its route file and return the page's canonical URL. */
async function openDetail(href) {
  const [, base, slug] = href.match(/^(.+)\/([^/]+)$/);
  const route = `app${base}/[slug]/page.tsx`;
  assert.ok(existsSync(new URL(route, srcUrl)), `${route} must exist`);
  const lookups = [];
  const { generateMetadata } = load(route, resolver(lookups));
  const metadata = await generateMetadata({ params: Promise.resolve({ slug }) });
  assert.deepEqual(lookups, [slug]);
  return metadata.alternates?.canonical;
}

const FILTERS = { q: "C++ & 智能体", category: "x", sort: "latest", tier: "S" };

for (const path of ["/mcp", "/en/mcp"]) {
  for (const [kind, filters] of [["no filters", {}], ["all filters", FILTERS]]) {
    for (const page of [1, 2, 3]) {
      test(`${path}: page ${page}, ${kind}: cards open details in the same language`, async () => {
        const params = new URLSearchParams(page > 1 ? { ...filters, page } : filters);
        const { cards } = await openList(`${path}?${params}`);
        const rows = SERVERS.slice((page - 1) * SIZE, page * SIZE);
        assert.deepEqual(
          cards,
          rows.map((s) => ({
            detail: `${path}/${s.slug}`,
            external: [{ href: s.githubUrl, target: "_blank", rel: "noopener noreferrer" }],
          })),
        );
        assert.equal(await openDetail(cards[0].detail), `${ORIGIN}${path}/${rows[0].slug}`);
      });
    }
  }

  test(`${path}: cards keep the language after following page links`, async () => {
    const { pages } = await openList(`${path}?${new URLSearchParams({ ...FILTERS, page: 2 })}`);
    assert.equal(pages.length, 2);
    for (const link of pages) {
      assert.equal(new URL(link).pathname, path);
      const { cards } = await openList(link);
      assert.ok(cards.length > 0);
      for (const { detail } of cards) assert.ok(detail.startsWith(`${path}/server-`), detail);
    }
  });
}

// The home page, packs and detail pages mount the card without a language.
test("MCPCard: links to the Chinese detail page by default", () => {
  const { MCPCard } = load("components/mcp/mcp-card.tsx", resolver());
  const { detail } = cardLinks({ type: MCPCard, props: { server: SERVERS[0] } });
  assert.equal(detail, "/mcp/server-0");
});
