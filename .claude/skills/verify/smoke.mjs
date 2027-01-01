#!/usr/bin/env node
// Browser smoke test for the main visitor paths. Runs on built-in sample data.
// Usage: node .claude/skills/verify/smoke.mjs   (see SKILL.md for setup)
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.VERIFY_BASE ?? "http://localhost:4199";
const OUT = process.env.VERIFY_OUT ?? "/tmp/skillnav-verify/shots";
const PW = process.env.VERIFY_PW ?? "/tmp/skillnav-verify";

const { hostname } = new URL(BASE);
if (!["localhost", "127.0.0.1"].includes(hostname)) {
  console.error(`Refusing to run against ${hostname}: local servers only.`);
  process.exit(2);
}

const { chromium } = createRequire(join(PW, "package.json"))("playwright-core");
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const results = [];

async function check(name, options, fn) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    ...options,
  });
  // Only the local server may be reached: no analytics, no third parties.
  await context.route(
    (url) => url.protocol.startsWith("http") && url.origin !== BASE,
    (route) => route.abort(),
  );
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let error = null;
  try {
    await fn(page);
    if (errors.length) throw new Error(`page error: ${errors[0]}`);
  } catch (e) {
    error = e.message.split("\n")[0];
  }
  const file = join(OUT, `${String(results.length + 1).padStart(2, "0")}-${name}.png`);
  await page.screenshot({ path: file }).catch(() => {});
  results.push({ name, error });
  console.log(`${error ? "FAIL" : "PASS"}  ${name}${error ? `  -> ${error}` : ""}`);
  await context.close();
}

function expect(ok, message) {
  if (!ok) throw new Error(message);
}

// Client handlers attach after hydration, so wait for the page to settle.
async function open(page, path) {
  const response = await page.goto(BASE + path, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
  return response;
}

async function search(page, scope, text) {
  await open(page, "/");
  await page.locator("#hero-search-scope").selectOption(scope);
  await page.locator('form[role="search"] input[type="search"]').fill(text);
  await page.locator('form[role="search"] button[type="submit"]').click();
}

for (const [scope, text, link] of [
  ["skills", "pdf", 'a[href="/skills/pdf-reader"]'],
  ["mcp", "github", 'main a[href^="/mcp/"]'],
  ["articles", "MCP", 'main a[href^="/articles/"]'],
]) {
  await check(`search-${scope}`, {}, async (page) => {
    await search(page, scope, text);
    await page.waitForURL((u) => u.pathname === `/${scope}` && u.searchParams.get("q") === text, {
      timeout: 15_000,
    });
    await page.locator(link).first().waitFor({ timeout: 15_000 });
  });
}

await check("search-empty-stays-home", {}, async (page) => {
  await search(page, "skills", "   ");
  await page.waitForTimeout(500);
  expect(new URL(page.url()).pathname === "/", `left home for ${page.url()}`);
});

await check("search-odd-input", {}, async (page) => {
  const text = `<b>&"'%测试` + "长".repeat(200);
  await search(page, "skills", text);
  await page.waitForURL((u) => u.pathname === "/skills" && u.searchParams.get("q") === text, {
    timeout: 15_000,
  });
  await page.locator("main").waitFor();
});

// First listed MCP server whose detail page offers something to copy.
async function openCopyable(page) {
  await open(page, "/mcp");
  const hrefs = await page
    .locator('main a[href^="/mcp/"]')
    .evaluateAll((links) => [...new Set(links.map((a) => a.getAttribute("href")))]);
  for (const href of hrefs.slice(0, 5)) {
    await open(page, href);
    const button = page.locator('main button[aria-label^="复制"]:visible').first();
    if (await button.count()) return button;
  }
  throw new Error("no copy button on the first five MCP pages");
}

await check(
  "copy-success",
  { permissions: ["clipboard-read", "clipboard-write"] },
  async (page) => {
    const button = await openCopyable(page);
    await button.click();
    await page.getByText("已复制到剪贴板").first().waitFor({ state: "attached", timeout: 5_000 });
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text.trim().length > 0, "clipboard is empty");
    expect((await page.locator("main").innerText()).replace(/\s/g, "").includes(text.replace(/\s/g, "")),
      "clipboard text is not the text shown on the page");
  },
);

await check("copy-failure-is-shown", {}, async (page) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: () => Promise.reject(new Error("denied")) },
    });
  });
  const button = await openCopyable(page);
  await button.click();
  await page.getByText("复制失败，请手动复制").first().waitFor({ state: "visible", timeout: 5_000 });
  expect((await page.getByText("已复制到剪贴板").count()) === 0, "failure reported as success");
});

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

for (const path of ["/", "/skills", "/mcp", "/models/free", "/models/coding-plans", "/models/providers/zhipu", "/articles", "/topics", "/topics/glm", "/showcase"]) {
  await check(`phone${path === "/" ? "-home" : path.replaceAll("/", "-")}`, PHONE, async (page) => {
    const response = await open(page, path);
    expect(response.status() === 200, `status ${response.status()}`);
    const [scroll, client] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    expect(scroll <= client, `page is ${scroll - client}px wider than the screen`);
    // A clipping parent hides overflow from the check above, so also look for
    // controls cut off by the screen edge. Sideways-scrolling rows are fine.
    const cut = await page.evaluate(() => {
      const scrolls = (el) => {
        for (let p = el.parentElement; p; p = p.parentElement) {
          if (/auto|scroll/.test(getComputedStyle(p).overflowX)) return true;
        }
        return false;
      };
      return [...document.querySelectorAll("a, button, input, select")]
        .filter((el) => {
          const box = el.getBoundingClientRect();
          return box.width > 1 && box.height > 1 && el.checkVisibility() &&
            (box.right > innerWidth + 1 || box.left < -1) && !scrolls(el);
        })
        .map((el) => el.getAttribute("aria-label") || el.textContent.trim().slice(0, 30) || el.tagName);
    });
    expect(cut.length === 0, `cut off at the screen edge: ${cut.slice(0, 3).join(", ")}`);
  });
}

await check("phone-menu", PHONE, async (page) => {
  await open(page, "/");
  await page.getByRole("button", { name: "打开菜单" }).click();
  await page.getByRole("dialog").locator('a[href="/mcp"]').click();
  await page.waitForURL("**/mcp", { timeout: 15_000 });
  await page.getByRole("dialog").waitFor({ state: "hidden", timeout: 5_000 });
});

await check("unknown-skill-is-404", {}, async (page) => {
  const response = await open(page, "/skills/no-such-skill-xyz");
  expect(response.status() === 404, `status ${response.status()}`);
});

// Default task search works without any database or third-party model.
for (const [device, options] of [["desktop", {}], ["mobile", PHONE]]) {
  await check("task-search-" + device, options, async page => {
    await open(page, "/");
    const form = page.getByRole("search");
    const input = form.getByRole("searchbox");
    await input.fill("我想免费做一份可编辑的周报PPT");
    await input.press("Enter");
    const result = page.locator("main [aria-live]");
    await result.getByText("怎样算完成").waitFor();
    await result.locator('a[href="/skills/anthropic--pptx"]').waitFor();
    await input.fill("整理文件");
    await input.press("Enter");
    await result.getByText(/不移动或删除/).waitFor();
    await page.locator('header a[href="/search"]').click();
    await page.waitForURL("**/search");
    await page.getByRole("button", { name: "免费 API", exact: true }).click();
    await result.locator('a[href="/models/free"]').waitFor();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "task overflow");
  });
}

await check("search-before-hydration", { ...PHONE, javaScriptEnabled: false }, async page => {
  await open(page, "/");
  for (const selector of ["#hero-search-scope", "form[role=search] input", "form[role=search] button[type=submit]"]) {
    expect(await page.locator(selector).isDisabled(), "search must not reload before hydration");
  }
  expect(await page.getByRole("button", { name: "免费 API", exact: true }).isDisabled(), "samples need hydration");
  expect(await page.locator('nav[aria-label="常用任务"] a').count() === 4, "direct links stay available");
});

await check("narrow-task-search", { ...PHONE, viewport: { width: 320, height: 640 } }, async page => {
  await open(page, "/");
  const link = page.getByRole("link", { name: "任务搜索", exact: true }).first();
  expect(await link.evaluate(el => el.offsetHeight <= 44 && document.documentElement.scrollWidth <= innerWidth &&
    el.innerText.trim() === "搜索"), "narrow header must keep the search label on one line");
  await link.click();
  await page.waitForURL("**/search");
  const input = page.getByRole("searchbox");
  for (const [q, expected] of [["token是什么意思", "了解上下文窗口"], ["API key是什么", "看免密钥调用示例"],
    ["检查网站SEO", "查看 SEO 审查工具"], ["检查网页文案", "学习写校对提示词"],
    ["我的Claude还能用多少次", "看 Claude 使用资料"], ["帮我清理一下桌面文件", "先列整理清单"]]) {
    await input.fill(q);
    await input.press("Enter");
    await page.locator("main [aria-live]").getByText(expected, { exact: false }).waitFor();
  }
});

// Simulate an unavailable RSC segment. The quota page must load a full
// document, then return to search.
for (const [device, options] of [["desktop", {}], ["mobile", PHONE]]) {
  await check("quota-document-" + device, options, async page => {
    await page.route("**/models/free*", route => {
      if (route.request().headers().rsc) return route.abort();
      return route.continue();
    });
    await open(page, "/search");
    await page.getByRole("button", { name: "免费 API", exact: true }).click();
    const response = page.waitForResponse(r => r.request().isNavigationRequest() &&
      new URL(r.url()).pathname === "/models/free", { timeout: 15000 });
    await page.locator('main [aria-live] a[href="/models/free"]').click();
    expect((await response).ok(), "missing quota document");
    await page.locator("[data-quota-id]").first().waitFor();
    await page.locator('header a[href="/search"]').click();
    await page.getByRole("searchbox").waitFor();
  });
}

// No external scripts: verify next-themes applies the saved choice before
// React can mask an error in the inline bootstrap. Also run on a local Worker.
await check("theme-bootstrap", { colorScheme: "light" }, async (page) => {
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.route("**/*", (route) => route.request().resourceType() === "script"
    ? route.abort() : route.fallback());
  await page.goto(BASE + "/models/free", { waitUntil: "domcontentloaded" });
  expect(await page.locator("html.dark").count(), "missing dark theme before hydration");
});

await check("theme-and-free-route", { colorScheme: "dark" }, async (page) => {
  const prefetch = [];
  page.on("request", (request) => {
    if (request.headers()["next-router-prefetch"]) prefetch.push(request.url());
  });
  await open(page, "/models/best/free");
  expect(!prefetch.length, "unexpected prefetch " + prefetch[0]);
  await page.locator("html.dark").waitFor();
  await page.getByRole("button", { name: "切换主题" }).click();
  await page.locator("html.light").waitFor({ timeout: 3000 });
  const [response] = await Promise.all([
    page.waitForResponse(r => r.request().resourceType() === "document" &&
      new URL(r.url()).pathname === "/models/free", { timeout: 10000 }),
    page.locator('main a[href="/models/free"]').click(),
  ]);
  expect(response.ok(), "missing quota document");
  await page.locator("html.light [data-quota-id]").first().waitFor();
});

await browser.close();
const failed = results.filter((r) => r.error).length;
console.log(`\n${results.length - failed}/${results.length} passed. Screenshots: ${OUT}`);
process.exit(failed ? 1 : 0);
