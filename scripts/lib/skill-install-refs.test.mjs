/**
 * Offline tests: pinned sources and API install commands.
 *
 *   node --test scripts/lib/skill-install-refs.test.mjs
 *
 * Invariants:
 *   1. A source pinned to a ref never yields a command that drops the ref.
 *   2. The search API never returns a stored command for a retired or pinned
 *      skill, and leaves every other row untouched.
 *
 * If this checkout has no node_modules, point SN_DEPS_ROOT at one that does.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const deps = createRequire(
  path.join(path.resolve(process.env.SN_DEPS_ROOT ?? ROOT), "package.json"),
);
const ts = deps("typescript");
const React = deps("react");
const { renderToStaticMarkup } = deps("react-dom/server");

/** Load a real src/ module, transpiled in memory; `mocks` replaces imports. */
function load(id, mocks = {}) {
  const cache = new Map();
  const loadFile = (base) => {
    const file = [base, `${base}.ts`, `${base}.tsx`].find(
      (f) => existsSync(f) && statSync(f).isFile(),
    );
    assert.ok(file, `Cannot resolve ${base}`);
    if (cache.has(file)) return cache.get(file).exports;
    const mod = { exports: {} };
    cache.set(file, mod);
    const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
      // TypeScript leaves .mjs files as ES modules, so present them as .js
      fileName: file.replace(/\.mjs$/, ".js"),
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
      },
    });
    const localRequire = (spec) => {
      if (Object.hasOwn(mocks, spec)) return mocks[spec];
      if (spec.startsWith("@/")) return loadFile(path.join(ROOT, "src", spec.slice(2)));
      if (spec.startsWith(".")) return loadFile(path.resolve(path.dirname(file), spec));
      return deps(spec);
    };
    new Function("require", "module", "exports", outputText)(localRequire, mod, mod.exports);
    return mod.exports;
  };
  return loadFile(path.join(ROOT, "src", id));
}

const { buildSkillInstallTabs, parseSkillSource, primarySkillInstallCommand } =
  load("lib/skill-install");
const { isDeadSourceUrl, isPinnedSourceUrl, liveSourceUrl } = load("lib/skill-source");

const REPO = "https://github.com/acme/kit";
const RETIRED = "https://github.com/openai/codex/tree/main/.codex/skills/babysit-pr";
const PINNED = [
  `${REPO}/tree/v1.2.0/skills/pdf`,
  `${REPO}/blob/0123456789abcdef0123456789abcdef01234567/skills/pdf/SKILL.md`,
  `${REPO}/tree/release/v1/skills/pdf`,
  `${REPO}/tree/main-next/skills/pdf`,
  `${REPO}/tree/v1.2.0`,
  `${REPO}/blob/v1.2.0/SKILL.md`,
  `${REPO}/commit/0123456789abcdef`,
  `${REPO}/releases/tag/v1.2.0`,
];
const STORED = "npx some-installer pdf";

test("pinned sources give no command, stored one included, but stay live", () => {
  for (const url of PINNED) {
    assert.equal(isPinnedSourceUrl(url), true, url);
    assert.deepEqual(buildSkillInstallTabs(url, STORED), [], url);
    assert.equal(primarySkillInstallCommand(url, STORED), undefined, url);
    assert.equal(liveSourceUrl(url), url);
    assert.equal(parseSkillSource(url).repo, "acme/kit", url);
  }
});

test("default-branch and bare sources keep their exact commands", () => {
  for (const [url, flag] of [
    [REPO, ""],
    [`${REPO}.git`, ""],
    [`${REPO}/tree/main`, ""],
    [`${REPO}/tree/main/skills/pdf`, " --skill pdf"],
    [`${REPO}/tree/master/skills/pdf`, " --skill pdf"],
    [`${REPO}/blob/main/skills/pdf/SKILL.md`, " --skill pdf"],
  ]) {
    assert.equal(isPinnedSourceUrl(url), false, url);
    assert.deepEqual(
      buildSkillInstallTabs(url).map((t) => t.command),
      ["claude-code", "codex", "cursor", "gemini-cli", "trae"].map(
        (agent) => `npx skills add acme/kit${flag} -a ${agent}`,
      ),
      url,
    );
  }
  for (const url of [undefined, null, "", "not a url"]) {
    assert.equal(isPinnedSourceUrl(url), false);
  }
});

test("the panel sends pinned skills to their exact source, in both locales", () => {
  const { SkillInstallTabs } = load("components/skills/skill-install-tabs");
  const render = (props) => renderToStaticMarkup(React.createElement(SkillInstallTabs, props));
  for (const locale of ["zh", "en"]) {
    const html = render({ githubUrl: PINNED[0], installCommand: STORED, locale });
    assert.ok(html.includes(`href="${PINNED[0]}"`), locale);
    assert.ok(!html.includes("npx "), locale);
    assert.ok(!html.includes("<button"), locale);
    assert.equal(/[㐀-鿿]/.test(html), locale === "zh");
    // Retired sources must not gain a link.
    assert.ok(!render({ githubUrl: RETIRED, locale }).includes("href="), locale);
  }
});

test("the emptied next-skills repo is retired, but only its default branch", () => {
  const repo = "https://github.com/vercel-labs/next-skills";
  for (const url of [
    repo,
    `${repo}/`,
    `${repo}.git`,
    "https://github.com/Vercel-Labs/Next-Skills",
    `${repo}/tree/main`,
    `${repo}/tree/main/skills/next-best-practices`,
    `${repo}/blob/main/skills/next-best-practices/SKILL.md`,
  ]) {
    assert.equal(isDeadSourceUrl(url), true, url);
    assert.equal(liveSourceUrl(url), undefined, url);
    assert.deepEqual(buildSkillInstallTabs(url, STORED), [], url);
  }
  for (const url of [
    "https://github.com/vercel/next.js/tree/canary/skills/next-performance",
    "https://github.com/vercel-labs/agent-skills",
    `${repo}-extra`,
    `${repo}/tree/v1.0.0/skills/next-best-practices`,
    `${repo}/tree/main-old/skills/next-best-practices`,
    "https://example.com/vercel-labs/next-skills",
  ]) {
    assert.equal(isDeadSourceUrl(url), false, url);
  }
});

test("packs and role picks no longer recommend the retired next-skills entry", () => {
  const { PACKS } = load("data/packs");
  const { ROLES } = load("data/roles");
  const slugs = [...PACKS.flatMap((p) => p.items), ...ROLES.flatMap((r) => r.picks)]
    .map((ref) => ref.slug);
  assert.ok(slugs.length > 0);
  assert.ok(!slugs.includes("vercel-labs--next-skills"));
  // packs.ts promises 4-6 tools per pack.
  for (const pack of PACKS) {
    assert.ok(pack.items.length >= 4 && pack.items.length <= 6, pack.slug);
  }
});

/** Call the real route; rows contain only the columns the query selected. */
async function search(tables) {
  const query = (rows) => {
    let columns = [];
    const chain = new Proxy({}, {
      get: (_, key) => {
        if (key === "then") {
          const data = rows.map((r) => Object.fromEntries(columns.map((c) => [c, r[c]])));
          return (resolve) => resolve({ data, error: null });
        }
        return (arg) => {
          if (key === "select") columns = arg.split(",").map((c) => c.trim());
          return chain;
        };
      },
    });
    return chain;
  };
  const { GET } = load("app/api/skill/query/route", {
    "next/server": { NextResponse: Response },
    "@/lib/parse-brief": {},
    "@/lib/get-trending-tools": {},
    "@/data/learn": { LEARN_CONCEPTS: [] },
    "@/lib/supabase/static": {
      createStaticClient: () => ({ from: (table) => query(tables[table] ?? []) }),
    },
  });
  const response = await GET({
    nextUrl: new URL("https://skillnav.test/api/skill/query?type=search&q=x&limit=20"),
  });
  assert.equal(response.status, 200);
  return (await response.json()).results;
}

test("search nulls only commands ruled out by the source and drops no rows", async () => {
  const row = (slug, github_url, install_command = `npx tool ${slug}`) => ({
    slug, name: slug, stars: 1, github_url, install_command,
  });
  const results = await search({
    skills: [
      row("retired", RETIRED),
      row("registry", "https://github.com/openclaw/skills/tree/main/skills/a/b"),
      row("pinned", PINNED[0]),
      row("live", `${REPO}/tree/main/skills/pdf`),
      row("no-source", null),
      row("no-command", REPO, null),
    ],
    mcp_servers: [row("mcp", PINNED[0])],
  });
  assert.deepEqual(
    results.map((r) => [r.result_type, r.name, r.install_command]),
    [
      ["mcp", "mcp", "npx tool mcp"],
      ["skill", "retired", null],
      ["skill", "registry", null],
      ["skill", "pinned", null],
      ["skill", "live", "npx tool live"],
      ["skill", "no-source", "npx tool no-source"],
      ["skill", "no-command", null],
    ],
  );
  // Response shape is unchanged: the source URL is read but not exposed.
  for (const r of results) assert.ok(!("github_url" in r));
});
