/**
 * Offline behaviour tests for PR #122 (retired Skill sources + install UI).
 *
 *   node --test scripts/lib/skill-install-pr122.test.mjs
 *
 * Runs the real src/ modules, transpiled in memory. Only data access, the
 * clipboard, analytics and unrelated child components are mocked. If this
 * checkout has no node_modules, point SN_DEPS_ROOT at one that does.
 */
import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

process.env.NODE_ENV = "test";
delete process.env.NEXT_PUBLIC_SUPABASE_URL;
delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const deps = createRequire(
  path.join(path.resolve(process.env.SN_DEPS_ROOT ?? ROOT), "package.json"),
);

// The DOM must exist before react-dom is evaluated.
const { JSDOM } = deps("jsdom");
const { window } = new JSDOM("<!doctype html><body></body>", {
  // Analytics only counts real browsers on the production host (src/lib/internal-traffic.ts)
  url: "https://skillnav.dev/",
});
Object.defineProperty(window.navigator, "userAgent", {
  value: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
});
const setGlobal = (name, value) =>
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
setGlobal("window", window);
setGlobal("document", window.document);
setGlobal("navigator", window.navigator);
setGlobal("location", window.location);
setGlobal("IS_REACT_ACT_ENVIRONMENT", true);

const ts = deps("typescript");
const React = deps("react");
const { createRoot } = deps("react-dom/client");
const { renderToStaticMarkup } = deps("react-dom/server");

function resolveSource(base) {
  const file = [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find(
    (f) => existsSync(f) && statSync(f).isFile(),
  );
  assert.ok(file, `Cannot resolve source module ${base}`);
  return file;
}

/** Load real source modules; `mocks` replaces modules by import specifier. */
function createLoader(mocks = {}) {
  const cache = new Map();
  function loadFile(file) {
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
    const localRequire = (id) => {
      if (Object.hasOwn(mocks, id)) return mocks[id];
      if (id.startsWith("@/")) return loadFile(resolveSource(path.join(ROOT, "src", id.slice(2))));
      if (id.startsWith(".")) return loadFile(resolveSource(path.resolve(path.dirname(file), id)));
      return deps(id);
    };
    new Function("require", "module", "exports", outputText)(localRequire, mod, mod.exports);
    return mod.exports;
  }
  return (id) => loadFile(resolveSource(path.join(ROOT, "src", id)));
}

/** A module whose every export is a component that only renders its children. */
const PassThrough = ({ children }) => children ?? null;
const stub = () =>
  new Proxy({}, { get: (_, key) => (key === "__esModule" ? true : PassThrough) });
const stubs = (...ids) => Object.fromEntries(ids.map((id) => [id, stub()]));

const load = createLoader();
const { isDeadSourceUrl, liveSourceUrl } = load("lib/skill-source");
const { buildSkillInstallTabs, parseSkillSource, primarySkillInstallCommand } =
  load("lib/skill-install");
const { SkillInstallTabs } = load("components/skills/skill-install-tabs");

const CODEX = "https://github.com/openai/codex";
const RETIRED = ["babysit-pr", "test-tui"].flatMap((name) =>
  ["tree", "blob"].flatMap((kind) => {
    const base = `${CODEX}/${kind}/main/.codex/skills/${name}`;
    return [base, `${base}/`, `${base}/SKILL.md`, `${base}?plain=1#usage`];
  }),
);
const PINNED = [
  `${CODEX}/tree/rust-v0.50.0/.codex/skills/babysit-pr`,
  `${CODEX}/blob/0123456789abcdef0123456789abcdef01234567/.codex/skills/test-tui/SKILL.md`,
];
const LIVE = "https://github.com/anthropics/skills/tree/main/skills/pdf";
const CJK = /[　-〿㐀-鿿＀-￯]/;

// ─── Retired sources and exact paths ─────────────────────────────────

test("retired Codex paths lose install commands and links, stored command included", () => {
  for (const url of [...RETIRED, RETIRED[0].replace("openai/codex", "OpenAI/Codex")]) {
    assert.equal(isDeadSourceUrl(url), true, url);
    assert.equal(liveSourceUrl(url), undefined, url);
    assert.equal(parseSkillSource(url), null, url);
    assert.deepEqual(buildSkillInstallTabs(url, "npx some-installer"), [], url);
    assert.equal(primarySkillInstallCommand(url, "npx some-installer"), undefined, url);
  }
});

test("pinned refs, siblings, forks and lookalike hosts stay live", () => {
  for (const url of [
    ...PINNED,
    CODEX,
    `${CODEX}/tree/main/.codex/skills/another-skill`,
    `${CODEX}/tree/main/.codex/skills/babysit-pr-v2`,
    `${CODEX}/tree/main-next/.codex/skills/babysit-pr`,
    `${CODEX}/tree/main/docs/.codex/skills/babysit-pr`,
    "https://github.com/someone/codex/tree/main/.codex/skills/babysit-pr",
    `https://example.com/?next=${RETIRED[0]}`,
    LIVE,
  ]) {
    assert.equal(isDeadSourceUrl(url), false, url);
    assert.equal(liveSourceUrl(url), url);
  }
  for (const value of [undefined, null, "", "not a url"]) {
    assert.equal(isDeadSourceUrl(value), false);
  }
});

test("the stored-command fallback still works when there is no GitHub source", () => {
  assert.equal(primarySkillInstallCommand(undefined, "npx some-installer"), "npx some-installer");
  assert.equal(primarySkillInstallCommand(undefined, "claude skill add foo"), undefined);
});

test("starter packs list a retired skill as manual instead of emitting a command", () => {
  const { buildPackInstall } = load("lib/pack-install");
  const tool = (name, githubUrl) => ({
    type: "skill",
    slug: name,
    item: { name, githubUrl, installCommand: `npx old-installer ${name}` },
  });
  const pack = buildPackInstall([tool("retired", RETIRED[0]), tool("pdf", LIVE)]);
  assert.deepEqual(pack.manual, ["retired"]);
  const commands = (s) => s.split("\n").filter((line) => !line.startsWith("#"));
  assert.deepEqual(commands(pack.claudeCode), [primarySkillInstallCommand(LIVE)]);
  assert.equal(commands(pack.cursorSkills).length, 1);
});

test("a pinned release never gets an install command that drops its ref", () => {
  for (const url of PINNED) {
    const ref = new URL(url).pathname.split("/")[4];
    for (const { id, command } of buildSkillInstallTabs(url)) {
      assert.ok(command.includes(ref), `${id}: "${command}" lost ref ${ref}`);
    }
  }
});

test(
  "the public search API does not return an install command for a retired skill",
  async () => {
    const row = {
      slug: "codex--babysit-pr", name: "babysit-pr", stars: 1,
      github_url: RETIRED[0], install_command: "npx old-installer babysit-pr",
    };
    const query = (data) => {
      const chain = new Proxy({}, {
        get: (_, key) =>
          key === "then" ? (resolve) => resolve({ data, error: null }) : () => chain,
      });
      return chain;
    };
    const { GET } = createLoader({
      ...stubs("@/lib/parse-brief", "@/lib/get-trending-tools"),
      "next/server": { NextResponse: Response },
      "@/data/learn": { LEARN_CONCEPTS: [] },
      "@/lib/supabase/static": {
        createStaticClient: () => ({ from: (t) => query(t === "skills" ? [row] : []) }),
      },
    })("app/api/skill/query/route");
    const response = await GET({
      nextUrl: new URL("https://skillnav.test/api/skill/query?type=search&q=babysit"),
    });
    const { results } = await response.json();
    for (const result of results) assert.equal(result.install_command ?? null, null);
  },
);

// ─── Bilingual install UI ────────────────────────────────────────────

const cleanups = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) await cleanup();
});

async function mount(props) {
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  await React.act(async () => root.render(React.createElement(SkillInstallTabs, props)));
  cleanups.push(async () => {
    await React.act(async () => root.unmount());
    container.remove();
  });
  const tab = (label) => [...container.querySelectorAll("button")].find((b) => b.textContent === label);
  return {
    container,
    text: () => container.textContent,
    status: () => container.querySelector('[role="status"]').textContent,
    click: (el) =>
      React.act(async () => {
        el.click();
        await new Promise((resolve) => setTimeout(resolve, 0)); // settle clipboard promise
      }),
    tab,
    copyButton: () => container.querySelector("button[aria-label]"),
  };
}

function mockBrowser(writeText) {
  const events = [];
  Object.defineProperty(window.navigator, "clipboard", { value: { writeText }, configurable: true });
  window.navigator.sendBeacon = () => true;
  window.umami = { track: (event, data) => events.push({ event, ...data }) };
  return events;
}

test("manual ~/.claude path appears only on the Claude Code tab, in both locales", async () => {
  for (const locale of ["zh", "en"]) {
    const ui = await mount({ githubUrl: LIVE, skillName: "pdf", locale });
    assert.ok(ui.text().includes("~/.claude/skills/pdf/"), locale);
    for (const { label, command } of buildSkillInstallTabs(LIVE).slice(1)) {
      await ui.click(ui.tab(label));
      assert.ok(ui.text().includes(command), `${locale} ${label}`);
      assert.ok(!ui.text().includes("~/.claude"), `${locale} ${label}`);
    }
    await ui.click(ui.tab("Claude Code"));
    assert.ok(ui.text().includes("~/.claude/skills/pdf/"), locale);
  }
});

test("install hints read as complete sentences for folder and root skills", async () => {
  const hint = async (githubUrl, locale) =>
    (await mount({ githubUrl, skillName: "demo", locale })).container.querySelector("p").textContent;
  const root = "https://github.com/acme/demo";
  assert.equal(
    await hint(LIVE, "en"),
    "Installs to the current project by default; add -g to install globally. You can also install manually: copy the skills/pdf folder from the repository to ~/.claude/skills/pdf/.",
  );
  assert.equal(
    await hint(root, "en"),
    "Installs to the current project by default; add -g to install globally. You can also install manually: copy the repository root (containing SKILL.md) to ~/.claude/skills/demo/.",
  );
  assert.equal(
    await hint(LIVE, undefined),
    "默认装到当前项目，加 -g 装到全局。也可以手动安装：把仓库里的 skills/pdf 文件夹复制到 ~/.claude/skills/pdf/。",
  );
});

test("English UI has no Chinese in any state; default UI stays Chinese", async () => {
  const requirements = { requiresEnv: ["API_KEY"], requiresBins: ["gh"] };
  for (const githubUrl of [LIVE, RETIRED[0], undefined]) {
    const en = await mount({ githubUrl, locale: "en", ...requirements });
    assert.doesNotMatch(en.container.innerHTML, CJK);
    const zh = await mount({ githubUrl, ...requirements });
    assert.match(zh.container.querySelector("h2").textContent, CJK);
    for (const p of zh.container.querySelectorAll("p")) assert.match(p.textContent, CJK);
  }
});

test("a retired source explains itself differently from a missing command", async () => {
  for (const locale of ["zh", "en"]) {
    const dead = await mount({ githubUrl: RETIRED[0], installCommand: "npx old", locale });
    const none = await mount({ locale });
    for (const ui of [dead, none]) assert.equal(ui.container.querySelector("button"), null);
    assert.notEqual(dead.text(), none.text());
  }
});

test("copy success and failure feedback follow the locale; only success is tracked", async () => {
  for (const locale of ["zh", "en"]) {
    for (const ok of [true, false]) {
      const written = [];
      const events = mockBrowser(async (text) => {
        if (!ok) throw new Error("denied");
        written.push(text);
      });
      const ui = await mount({ githubUrl: LIVE, skillName: "pdf", locale });
      await ui.click(ui.tab("Codex"));
      await ui.click(ui.copyButton());
      assert.notEqual(ui.status(), "");
      assert.equal(CJK.test(ui.status()), locale === "zh");
      assert.equal(CJK.test(ui.copyButton().getAttribute("aria-label")), locale === "zh");
      if (!ok) assert.equal(CJK.test(ui.copyButton().textContent), locale === "zh");
      const codex = buildSkillInstallTabs(LIVE).find((t) => t.id === "codex").command;
      assert.deepEqual(written, ok ? [codex] : []);
      assert.deepEqual(
        events,
        ok ? [{ event: "install-copy", type: "skill", slug: "pdf", client: "codex" }] : [],
      );
    }
  }
});

test("a slow copy does not announce success after switching tabs", async () => {
  let finish;
  const events = mockBrowser(() => new Promise((resolve) => (finish = resolve)));
  const ui = await mount({ githubUrl: LIVE, skillName: "pdf", locale: "en" });
  await ui.click(ui.copyButton());
  await ui.click(ui.tab("Cursor"));
  await React.act(async () => finish());
  assert.equal(ui.status(), "");
  assert.deepEqual(events, []);
});

// ─── Detail pages ────────────────────────────────────────────────────

async function renderDetailPage(locale, overrides) {
  const skill = {
    id: "1", slug: "demo", name: "demo", description: "Demo skill", author: "acme",
    category: "dev", platform: ["codex"], stars: 5, ...overrides,
  };
  const structured = {};
  const { default: Page } = createLoader({
    ...stubs(
      "next/link", "next/navigation", "@/components/ui/badge", "@/components/skills/skill-content",
      "@/components/skills/platform-badge", "@/components/shared/page-breadcrumb",
      "@/components/skills/skill-card", "@/components/shared/permissions-card",
      "@/components/skills/skill-sidebar", "@/components/skills/skill-mobile-meta",
      "@/components/shared/giscus-comments", "@/components/articles/article-card",
      "@/components/mcp/mcp-card",
    ),
    "@/components/shared/json-ld": {
      BreadcrumbJsonLd: PassThrough,
      SoftwareApplicationJsonLd: (props) => ((structured.app = props), null),
      FAQJsonLd: (props) => ((structured.faq = props.questions), null),
    },
    "@/lib/data": {
      getSkillBySlug: async () => skill, getSkills: async () => [],
      getMcpServers: async () => [], getAllSkillSlugs: async () => [],
    },
    "@/lib/data/articles": { getArticlesWithCount: async () => ({ articles: [] }) },
    "@/lib/data/permissions": { getReviewedPermissions: async () => null },
  })(locale === "en" ? "app/en/skills/[slug]/page" : "app/skills/[slug]/page");
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(await Page({ params: Promise.resolve({ slug: "demo" }) }));
  return { container, structured };
}

test("detail pages localize the panel and drop retired sources everywhere", async () => {
  for (const locale of ["zh", "en"]) {
    const live = await renderDetailPage(locale, { githubUrl: LIVE });
    const command = primarySkillInstallCommand(LIVE);
    assert.ok(live.container.textContent.includes(command));
    assert.equal(live.structured.app.installCommand, command);
    assert.ok(live.structured.faq.some((q) => q.answer.includes(command)));

    const dead = await renderDetailPage(locale, {
      githubUrl: RETIRED[0], installCommand: "npx old-installer demo",
    });
    assert.equal(dead.structured.app.installCommand, undefined);
    assert.equal(dead.structured.faq.length, live.structured.faq.length - 1);
    assert.equal(dead.container.querySelector("a[href], button"), null);
    assert.ok(!dead.container.textContent.includes("npx "));
    if (locale === "en") {
      for (const page of [live, dead]) assert.doesNotMatch(page.container.innerHTML, CJK);
    }
  }
});

// ─── Homepage selection and fallback ─────────────────────────────────

async function homeSkills(getFeaturedSkills) {
  const FeaturedTools = () => null;
  const { default: Home } = createLoader({
    ...stubs(
      "@/components/home/hero-section", "@/components/home/stats-bar",
      "@/components/home/scenario-shortcuts", "@/components/home/role-picks",
      "@/components/home/editorial-highlights", "@/components/home/latest-articles",
      "@/components/home/models-hub", "@/components/home/newsletter-cta",
      "@/components/shared/json-ld",
    ),
    "@/components/home/featured-tools": { FeaturedTools },
    "@/lib/data": { getFeaturedSkills, getFeaturedMcpServers: async () => [] },
  })("app/page");
  const find = (node) => {
    if (Array.isArray(node)) return node.map(find).find(Boolean);
    if (!node?.props) return undefined;
    return node.type === FeaturedTools ? node : find(node.props.children);
  };
  const element = find(await Home());
  assert.ok(element, "homepage renders FeaturedTools");
  return element.props.skills.map((s) => s.id);
}

test("homepage drops retired skills, keeps pinned and source-less ones, mixes repos", async () => {
  const candidates = [
    ["retired", RETIRED[0]],
    ["a1", "https://github.com/acme/a/tree/main/one"],
    ["a2", "https://github.com/ACME/A/tree/main/two"],
    ["pinned", PINNED[0]],
    ["codex-live", `${CODEX}/tree/main/.codex/skills/another-skill`],
    ["no-url", undefined],
    ["b1", "https://github.com/acme/b"],
  ].map(([id, githubUrl]) => ({ id, githubUrl }));
  assert.deepEqual(await homeSkills(async () => candidates), [
    "a1", "pinned", "no-url", "b1", "a2", "codex-live",
  ]);
});

test("homepage refills ten slots from the candidate window past retired rows", async () => {
  const pool = [
    ...RETIRED.map((githubUrl, i) => ({ id: `dead${i}`, githubUrl })),
    ...Array.from({ length: 14 }, (_, i) => ({ id: `ok${i}`, githubUrl: `https://github.com/acme/r${i}` })),
  ];
  assert.deepEqual(
    await homeSkills(async (limit) => pool.slice(0, limit)),
    Array.from({ length: 10 }, (_, i) => `ok${i}`),
  );
  assert.deepEqual(await homeSkills(async () => pool.slice(0, RETIRED.length)), []);
});

test("without Supabase the homepage still shows the bundled fallback skills", async () => {
  const { getFeaturedSkills } = load("lib/data/skills");
  const { mockSkills } = load("data/mock-skills");
  assert.ok(mockSkills.length > 0);
  assert.deepEqual(await homeSkills(getFeaturedSkills), mockSkills.slice(0, 10).map((s) => s.id));
});
