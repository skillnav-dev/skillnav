// Offline regression for #105 S08: copy language of the MCP lists.
// Invariant: fixed copy of cards, empty list and page links follows the page
// language; English cards prefer English data and fall back to Chinese when it
// is missing; without a language everything stays Chinese.
// Runs the real list pages, grid, card and freshness badge; only the framework,
// other leaf components and the data layer are stubbed.
// Needs installed deps, no network and no env vars.
// Run: node --test scripts/mcp-list-copy.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import * as nuqsServer from "nuqs/server";

const nodeRequire = createRequire(import.meta.url);
const srcUrl = new URL("../src/", import.meta.url);
const SIZE = 24;
const HAN = /\p{Script=Han}/u;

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

/** Import resolver; the list query returns `servers` and `total` as given. */
function resolver(servers = [], total = servers.length) {
  const data = {
    getMcpCategories: async () => [],
    getMcpServersWithCount: async () => ({ servers, total }),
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
    if (id === "@/lib/constants") return { siteConfig: { url: "https://skillnav.dev" } };
    if (id === "@/lib/data") return data;
    if (id === "@/lib/utils") return { cn: () => "", formatNumber: String };
    if (id.endsWith("-search-params")) return load(`${id.slice(2)}.ts`, resolve);
    if (/\/(mcp-grid|mcp-card|freshness-badge)$/.test(id)) {
      return load(`${id.slice(2)}.tsx`, resolve);
    }
    return stubComponents();
  };
  return resolve;
}

/** Open a list page and render its grid. */
async function openGrid(path, { servers, total, page = 1 }) {
  const { default: Page } = load(`app${path}/page.tsx`, resolver(servers, total));
  const searchParams = Promise.resolve(page > 1 ? { page: String(page) } : {});
  const [grid] = named(await Page({ searchParams }), "MCPGrid");
  assert.ok(grid, "MCPGrid must be on the page");
  return grid.type(grid.props);
}

/** Visible parts of one card element, with its freshness badge rendered. */
function readCard(card) {
  const view = card.type(card.props);
  const [freshness] = named(view, "FreshnessBadge");
  assert.ok(freshness, "FreshnessBadge must be on the card");
  const paragraphs = nodes(view).filter((n) => n.type === "p");
  return {
    name: text(named(view, "Link")[0]),
    description: text(paragraphs.find((n) => n.props.className.includes("line-clamp-2"))),
    badges: named(view, "Badge").map(text),
    freshness: text(freshness.type(freshness.props)),
    all: text(view),
  };
}

/** Open a list page with a single server and read its card. */
async function openCard(path, server) {
  const [card] = named(await openGrid(path, { servers: [server] }), "MCPCard");
  assert.ok(card, "MCPCard must be in the grid");
  return readCard(card);
}

const SERVER = {
  slug: "files",
  name: "Files",
  nameZh: "文件",
  description: "Read local files",
  descriptionZh: "读取本地文件",
  introZh: "文件简介",
  author: "acme",
  toolsCount: 2,
  stars: 0,
  discoveredAt: "2020-01-01T00:00:00Z",
};

const COPY = {
  "/mcp": {
    empty: ["未找到匹配的 MCP Server", "试试其他关键词或浏览全部 MCP Server"],
    previous: "上一页",
    next: "下一页",
    editorsPick: "编辑精选",
    featured: "精选",
    tools: ["1 个工具", "2 个工具"],
    freshness: { trending: "热门", new: "新", stale: "停更", archived: "归档" },
  },
  "/en/mcp": {
    empty: ["No matching MCP servers found", "Try different keywords or browse all MCP servers"],
    previous: "Previous",
    next: "Next",
    editorsPick: "Editor's Pick",
    featured: "Featured",
    tools: ["1 tool", "2 tools"],
    freshness: { trending: "Trending", new: "New", stale: "Slow Updates", archived: "Archived" },
  },
};

const FRESHNESS_PROPS = {
  trending: { isTrending: true },
  new: { discoveredAt: new Date().toISOString() },
  stale: { freshness: "stale" },
  archived: { freshness: "archived" },
};

for (const [path, copy] of Object.entries(COPY)) {
  test(`${path}: empty list copy`, async () => {
    const view = await openGrid(path, { servers: [] });
    const lines = nodes(view).filter((n) => n.type === "h3" || n.type === "p");
    assert.deepEqual(lines.map(text), copy.empty);
  });

  test(`${path}: page link copy on the first, middle and last page`, async () => {
    const expected = [[copy.next], [copy.previous, copy.next], [copy.previous]];
    for (const [i, labels] of expected.entries()) {
      const view = await openGrid(path, { servers: [SERVER], total: SIZE * 3, page: i + 1 });
      assert.deepEqual(named(view, "Link").map(text), labels);
    }
  });

  test(`${path}: editor's pick and featured badges`, async () => {
    const pick = await openCard(path, { ...SERVER, qualityTier: "S", isFeatured: true });
    assert.deepEqual(pick.badges, [copy.editorsPick]);
    const featured = await openCard(path, { ...SERVER, qualityTier: "A", isFeatured: true });
    assert.deepEqual(featured.badges, [copy.featured]);
  });

  test(`${path}: tool count, singular and plural`, async () => {
    for (const [i, label] of copy.tools.entries()) {
      const { all } = await openCard(path, { ...SERVER, toolsCount: i + 1 });
      assert.ok(all.endsWith(label), all);
    }
  });

  for (const [state, props] of Object.entries(FRESHNESS_PROPS)) {
    test(`${path}: ${state} badge`, async () => {
      const { freshness } = await openCard(path, { ...SERVER, ...props });
      assert.equal(freshness, copy.freshness[state]);
    });
  }
}

test("/en/mcp: a card with English data shows no Chinese", async () => {
  const card = await openCard("/en/mcp", { ...SERVER, qualityTier: "S", isTrending: true });
  assert.equal(card.name, "Files");
  assert.equal(card.description, "Read local files");
  assert.doesNotMatch(card.all + card.freshness, HAN);
});

test("/en/mcp: editor comment without an English version is kept", async () => {
  const { all } = await openCard("/en/mcp", { ...SERVER, editorCommentZh: "值得一试" });
  assert.ok(all.includes("值得一试"), all);
});

// [path, label, overrides, expected name, expected description]
const FALLBACKS = [
  ["/en/mcp", "no name", { name: undefined }, "文件", "Read local files"],
  ["/en/mcp", "empty name", { name: "" }, "文件", "Read local files"],
  ["/en/mcp", "no description", { description: undefined }, "Files", "文件简介"],
  ["/en/mcp", "empty description", { description: "" }, "Files", "文件简介"],
  ["/en/mcp", "no description or intro", { description: "", introZh: "" }, "Files", "读取本地文件"],
  [
    "/en/mcp",
    "no description in any language",
    { description: undefined, introZh: undefined, descriptionZh: undefined },
    "Files",
    "",
  ],
  ["/mcp", "full data", {}, "文件", "文件简介"],
  ["/mcp", "no intro", { introZh: undefined }, "文件", "读取本地文件"],
  [
    "/mcp",
    "English data only",
    { nameZh: undefined, introZh: undefined, descriptionZh: undefined },
    "Files",
    "Read local files",
  ],
];

for (const [path, label, overrides, name, description] of FALLBACKS) {
  test(`${path}: card name and description with ${label}`, async () => {
    const card = await openCard(path, { ...SERVER, ...overrides });
    assert.deepEqual([card.name, card.description], [name, description]);
  });
}

// The home page, packs and detail pages mount the card without a language, and
// skill cards mount the badge without one.
test("MCPCard and FreshnessBadge: Chinese by default", () => {
  const { MCPCard } = load("components/mcp/mcp-card.tsx", resolver());
  const card = readCard({ type: MCPCard, props: { server: { ...SERVER, qualityTier: "S" } } });
  assert.deepEqual([card.name, card.description], ["文件", "文件简介"]);
  assert.deepEqual(card.badges, ["编辑精选"]);
  assert.ok(card.all.endsWith("2 个工具"), card.all);

  const { FreshnessBadge } = load("components/shared/freshness-badge.tsx", resolver());
  assert.equal(text(FreshnessBadge({ isTrending: true })), "热门");
});
