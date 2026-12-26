/**
 * Offline regression tests for PR #121 (MCP detail: missing vs read failure).
 *
 * Run from the repo root, with dependencies already installed:
 *   node --test tests/pr121-mcp-detail.offline.test.mjs
 *
 * Optional env:
 *   PR121_SRC_ROOT   checkout under test (e.g. a worktree at d66ab4e as control)
 *   PR121_DEPS_ROOT  checkout whose node_modules should be used
 *
 * Real: both page modules, src/lib/data, the Supabase factories and mappers,
 * @supabase/ssr and supabase-js / postgrest-js.
 * Mocked: globalThis.fetch (fake PostgREST), next/* and UI components.
 * Not covered: the HTTP status and caching that the Next server produces.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { inspect } from "node:util";
import vm from "node:vm";

const here = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(
  process.env.PR121_SRC_ROOT ?? path.join(here, ".."),
);
const depsRoot = path.resolve(process.env.PR121_DEPS_ROOT ?? srcRoot);
const depsRequire = createRequire(path.join(depsRoot, "package.json"));
const ts = depsRequire("typescript");

// Dummy values only: .invalid never resolves, and fetch is replaced below.
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://supabase.invalid";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "offline-dummy-key";
delete process.env.GITHUB_TOKEN;

// ---------------------------------------------------------------- module loader

const NOT_FOUND_DIGEST = "NEXT_HTTP_ERROR_FALLBACK;404";

/** Any named or default import from the module becomes an inert component. */
function componentModule(overrides = {}) {
  const cache = new Map(Object.entries(overrides));
  return new Proxy(
    {},
    {
      get(_target, key) {
        if (key === "__esModule") return true;
        if (typeof key !== "string" || key === "then") return undefined;
        if (!cache.has(key)) cache.set(key, () => null);
        return cache.get(key);
      },
    },
  );
}

const stubs = new Map([
  [
    "next/headers",
    { cookies: async () => ({ getAll: () => [], set: () => {} }) },
  ],
  [
    "next/navigation",
    {
      notFound() {
        throw Object.assign(new Error(NOT_FOUND_DIGEST), {
          digest: NOT_FOUND_DIGEST,
        });
      },
    },
  ],
  ["next/cache", { unstable_cache: (fn) => fn }],
  ["next/link", componentModule()],
  ["lucide-react", componentModule()],
  [
    "@opennextjs/cloudflare",
    {
      getCloudflareContext() {
        throw new Error("Cloudflare context is not available offline");
      },
    },
  ],
  [
    "@/components/mcp/mcp-content-sections",
    componentModule({ getMcpInstallGuide: () => null }),
  ],
  [
    "@/lib/og-image",
    {
      generateOgImage: (options) => options,
      ogSize: { width: 1200, height: 630 },
      ogContentType: "image/png",
    },
  ],
]);

const moduleCache = new Map();

function resolveSource(base) {
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ];
  const hit = candidates.find(
    (file) => fs.existsSync(file) && fs.statSync(file).isFile(),
  );
  if (!hit) throw new Error(`Cannot resolve source module: ${base}`);
  return hit;
}

function loadSource(file) {
  const cached = moduleCache.get(file);
  if (cached) return cached.exports;

  const loaded = { exports: {} };
  moduleCache.set(file, loaded);
  const source = fs.readFileSync(file, "utf8");
  if (file.endsWith(".json")) {
    loaded.exports = JSON.parse(source);
    return loaded.exports;
  }

  const { outputText } = ts.transpileModule(source, {
    fileName: file,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });

  const localRequire = (specifier) => {
    if (stubs.has(specifier)) return stubs.get(specifier);
    if (specifier.startsWith("@/components/")) return componentModule();
    if (specifier.startsWith("@/")) {
      return loadSource(
        resolveSource(path.join(srcRoot, "src", specifier.slice(2))),
      );
    }
    if (specifier.startsWith(".")) {
      return loadSource(
        resolveSource(path.resolve(path.dirname(file), specifier)),
      );
    }
    return depsRequire(specifier);
  };

  const run = vm.compileFunction(
    outputText,
    ["exports", "require", "module", "__filename", "__dirname"],
    { filename: file },
  );
  run(loaded.exports, localRequire, loaded, file, path.dirname(file));
  return loaded.exports;
}

const loadApp = (relative) =>
  loadSource(path.join(srcRoot, "src/app", relative));

// --------------------------------------------------------------- fake PostgREST

const CANARY = "CANARY-upstream-detail";
const SLUG = "demo-server";
const NAME = "Demo Server";

const publishedRow = {
  id: "row-1",
  slug: SLUG,
  name: NAME,
  description: "Demo description",
  category: "devtools",
  tags: [],
  tools_count: 0,
  stars: 5,
  forks_count: 0,
  weekly_downloads: 0,
  quality_tier: "A",
  status: "published",
  is_verified: false,
  is_featured: false,
  is_trending: false,
  is_archived: false,
  weekly_stars_delta: 0,
  freshness: "active",
  discovered_at: "2026-01-01T00:00:00Z",
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const upstreamError = () =>
  json(500, {
    code: "57014",
    message: `${CANARY}-message`,
    details: `${CANARY}-details`,
    hint: `${CANARY}-hint`,
  });

/** Mutable world so a test can fail, then recover, without reloading modules. */
const world = { rows: [], intercept: null, detailReads: 0 };

globalThis.fetch = async (input, init = {}) => {
  const url = new URL(
    typeof input === "string" ? input : (input.url ?? String(input)),
  );
  // Fail loudly rather than ever touching the network.
  assert.equal(url.hostname, "supabase.invalid", `Unexpected fetch: ${url}`);

  const table = url.pathname.split("/").pop();
  const kind =
    table === "mcp_servers"
      ? url.searchParams.has("slug")
        ? "detail"
        : "related-mcp"
      : table;
  if (kind === "detail") world.detailReads += 1;

  const intercepted = world.intercept?.(kind);
  if (intercepted) return intercepted;
  if (table !== "mcp_servers") return json(200, []);

  // Honour equality filters, so dropping the status filter breaks a test.
  let rows = world.rows;
  for (const [column, filter] of url.searchParams) {
    if (filter.startsWith("eq.")) {
      rows = rows.filter((row) => String(row[column]) === filter.slice(3));
    }
  }

  // Same contract as PostgREST for .single(): 406 unless exactly one row.
  const accept = new Headers(init.headers).get("accept") ?? "";
  if (accept.includes("vnd.pgrst.object")) {
    if (rows.length === 1) return json(200, rows[0]);
    return json(406, {
      code: "PGRST116",
      message: "Cannot coerce the result to a single JSON object",
      details: `The result contains ${rows.length} rows`,
      hint: null,
    });
  }
  return json(200, rows);
};

function resetWorld(overrides = {}) {
  Object.assign(
    world,
    { rows: [publishedRow], intercept: null, detailReads: 0 },
    overrides,
  );
}

const failOn = (target, respond = upstreamError) => (kind) =>
  kind === target ? respond() : null;

// --------------------------------------------------------------------- helpers

async function captureConsole(fn) {
  const methods = ["log", "info", "warn", "error", "debug"];
  const originals = methods.map((method) => console[method]);
  const calls = [];
  for (const method of methods) {
    console[method] = (...args) => calls.push({ method, args });
  }
  try {
    let error;
    let value;
    try {
      value = await fn();
    } catch (caught) {
      error = caught;
    }
    return { value, error, calls };
  } finally {
    methods.forEach((method, i) => {
      console[method] = originals[i];
    });
  }
}

const dump = (value) => inspect(value, { depth: null, showHidden: true });

function assertRedacted(result) {
  assert.ok(!dump(result.error).includes(CANARY), "thrown error leaks details");
  assert.ok(!dump(result.calls).includes(CANARY), "console output leaks details");
}

function assertReadFailure(result) {
  assert.ok(result.error, "a read failure must reject");
  assert.notEqual(result.error.digest, NOT_FOUND_DIGEST, "false 404");
  assert.equal(result.error.message, "Failed to load MCP server");
  assertRedacted(result);
}

function textOf(node) {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  return node?.props ? textOf(node.props.children) : "";
}

const props = (slug = SLUG) => ({ params: Promise.resolve({ slug }) });

// ----------------------------------------------------------------------- tests

const locales = [
  { locale: "zh", file: "mcp/[slug]/page.tsx" },
  { locale: "en", file: "en/mcp/[slug]/page.tsx" },
];

for (const { locale, file } of locales) {
  const page = loadApp(file);
  const render = () => captureConsole(() => page.default(props()));
  const metadata = () => captureConsole(() => page.generateMetadata(props()));

  test(`[${locale}] published row renders`, async () => {
    resetWorld();
    const result = await render();
    assert.ifError(result.error);
    assert.ok(textOf(result.value).includes(NAME));
    const meta = await metadata();
    assert.ifError(meta.error);
    assert.ok(meta.value.title.includes(NAME));
  });

  const missingCases = [
    ["absent", []],
    ["draft", [{ ...publishedRow, status: "draft" }]],
    ["hidden", [{ ...publishedRow, status: "hidden" }]],
  ];
  for (const [label, rows] of missingCases) {
    test(`[${locale}] ${label} row is a 404 and is not logged`, async () => {
      resetWorld({ rows });
      const result = await render();
      assert.equal(result.error?.digest, NOT_FOUND_DIGEST);
      assert.deepEqual(
        result.calls.filter(({ method }) => method === "error"),
        [],
      );
      const meta = await metadata();
      assert.ifError(meta.error);
      assert.deepEqual(meta.value, {});
    });
  }

  test(`[${locale}] database error rejects, logging only the code`, async () => {
    resetWorld({ intercept: failOn("detail") });
    for (const run of [render, metadata]) {
      const result = await run();
      assertReadFailure(result);
      const logs = result.calls.filter(({ method }) => method === "error");
      assert.equal(logs.length, 1);
      assert.deepEqual(logs[0].args, [
        "getMcpServerBySlug: read failed",
        { code: "57014" },
      ]);
    }
  });

  test(`[${locale}] network and gateway failures reject, redacted`, async (t) => {
    const failures = {
      network: () => {
        throw new TypeError(`${CANARY}-network`);
      },
      gateway: () =>
        new Response(`<html>${CANARY}-gateway</html>`, { status: 503 }),
    };
    for (const [label, respond] of Object.entries(failures)) {
      resetWorld({ intercept: failOn("detail", respond) });
      const result = await render();
      assertReadFailure(result);
      // Shows how much an operator can learn from the log line.
      t.diagnostic(`${label} log: ${inspect(result.calls.map((c) => c.args))}`);
    }
  });

  test(`[${locale}] recovers after a failure and after a 404`, async () => {
    resetWorld({ intercept: failOn("detail") });
    assertReadFailure(await render());

    world.intercept = null;
    const recovered = await render();
    assert.ifError(recovered.error);
    assert.ok(textOf(recovered.value).includes(NAME));

    world.rows = [];
    assert.equal((await render()).error?.digest, NOT_FOUND_DIGEST);

    world.rows = [publishedRow];
    const republished = await render();
    assert.ifError(republished.error);
    assert.ok(textOf(republished.value).includes(NAME));
    assert.ok(world.detailReads >= 4, "every render must read again");
  });

  test(`[${locale}] every published server is prerendered`, async () => {
    resetWorld({
      rows: [publishedRow, { ...publishedRow, slug: "draft", status: "draft" }],
    });
    assert.equal(page.dynamic, undefined);
    assert.equal(page.revalidate, 3600);
    assert.deepEqual(await page.generateStaticParams(), [{ slug: SLUG }]);
  });

  const secondary = locale === "zh" ? ["related-mcp", "skills"] : ["related-mcp"];
  for (const kind of secondary) {
    test(`[${locale}] ${kind} read failure does not leak upstream details`, async () => {
      resetWorld({ intercept: failOn(kind) });
      assertRedacted(await render());
    });
  }

  test(`[${locale}] upstream 404 with an empty body is not a missing row`, async () => {
    resetWorld({
      intercept: failOn("detail", () => new Response("", { status: 404 })),
    });
    assertReadFailure(await render());
  });
}

test("[zh] OG image separates missing from read failure", async () => {
  const image = loadApp("mcp/[slug]/opengraph-image.tsx");
  const run = () => captureConsole(() => image.default(props()));

  resetWorld({ rows: [] });
  const missing = await run();
  assert.ifError(missing.error);
  assert.equal(missing.value.title, "MCP Server Not Found");

  resetWorld({ intercept: failOn("detail") });
  assertReadFailure(await run());

  resetWorld();
  const recovered = await run();
  assert.ifError(recovered.error);
  assert.equal(recovered.value.title, NAME);
});

test("[zh] file guide needs a published server but no recommendation reads", async () => {
  const page = loadApp("mcp/[slug]/page.tsx");
  const sideReads = [];
  const rows = [{ ...publishedRow, slug: "filesystem" }];
  resetWorld({
    rows,
    intercept(kind) {
      if (kind === "related-mcp" || kind === "skills") {
        sideReads.push(kind);
        return upstreamError();
      }
    },
  });
  const render = () => captureConsole(() => page.default(props("filesystem")));
  const result = await render();
  assert.ifError(result.error);
  assert.deepEqual(sideReads, []);
  world.rows = [];
  assert.equal((await render()).error?.digest, NOT_FOUND_DIGEST);
  resetWorld({ rows, intercept: failOn("detail") });
  assertReadFailure(await render());
});
