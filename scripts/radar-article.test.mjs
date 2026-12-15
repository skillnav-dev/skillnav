import test from "node:test";
import assert from "node:assert/strict";
import { readArticle, checkUrl, isPublicAddress } from "./radar-article.mjs";

const never = () => assert.fail("network must not be touched");
const offline = { lookup: never, request: never };
const PUBLIC = [{ address: "93.184.216.34", family: 4 }];

const page = `<!doctype html><html><head><title>Site | Fallback</title>
<meta property="og:title" content="  Agents  in   Practice ">
<meta name="author" content="Ada Lovelace">
<meta property="article:published_time" content="2026-12-01T08:00:00+08:00">
<script>var secret = "should not leak";</script><style>p{}</style></head>
<body><nav><p>Menu item</p></nav><article><h1>Agents in Practice</h1>
<p>First paragraph about tools.</p><aside><p>Ad copy</p></aside><p>Second paragraph.</p></article>
<footer><p>Copyright</p></footer></body></html>`;

function stub(routes, calls = []) {
  return async req => {
    calls.push(req);
    const r = routes[req.url];
    if (!r) assert.fail("unexpected request " + req.url);
    return { status: r.status ?? 200, headers: r.headers ?? { "content-type": "text/html; charset=utf-8" }, body: [Buffer.from(r.body ?? "")] };
  };
}

test("offline html extracts title, byline, date and a clean excerpt", async () => {
  const r = await readArticle("https://blog.example.com/a", { html: page, ...offline });
  assert.equal(r.title, "Agents in Practice");
  assert.equal(r.author, "Ada Lovelace");
  assert.equal(r.date, "2026-12-01T00:00:00.000Z");
  assert.match(r.excerpt, /First paragraph about tools\. Second paragraph\./);
  assert.doesNotMatch(r.excerpt, /Menu|Ad copy|Copyright|secret/);
});

test("empty offline html still stays offline, even for unsafe urls", async () => {
  assert.deepEqual(await readArticle("http://127.0.0.1/", { html: "", ...offline }),
    { title: "", author: null, date: null, excerpt: "" });
});

test("json-ld, itemprop and chinese dates are understood", async () => {
  const html = `<script type="application/ld+json">{"@graph":[{"@type":"Article","headline":"标题",
    "author":[{"name":"张三"},{"name":"李四"}]}]}</script><main><time>2026年3月5日</time><p>正文</p></main>`;
  const r = await readArticle("x", { html, ...offline });
  assert.deepEqual(r, { title: "标题", author: "张三, 李四", date: "2026-03-05T00:00:00.000Z", excerpt: "正文" });
});

test("author urls are skipped and bylines are trimmed", async () => {
  const html = `<meta property="article:author" content="https://x.com/u"><span class="byline">By  Grace Hopper</span><p>x</p>`;
  assert.equal((await readArticle("x", { html, ...offline })).author, "Grace Hopper");
});

test("excerpt is limited by code points without splitting characters", async () => {
  const html = `<article><p>${"智能体🙂".repeat(500)}</p></article>`;
  const { excerpt } = await readArticle("x", { html, maxChars: 50, ...offline });
  assert.equal(Array.from(excerpt).length, 50);
  assert.ok(excerpt.endsWith("…"));
  assert.ok(!/�/.test(excerpt));
});

test("unsafe urls are rejected before any dns or request", async () => {
  for (const url of [
    "http://example.com/", "ftp://example.com/", "https://user:pw@example.com/", "https://example.com:8443/",
    "https://localhost/", "https://intranet/", "https://printer.local/", "https://svc.internal/",
    "https://127.0.0.1/", "https://2130706433/", "https://0x7f.1/", "https://10.1.2.3/", "https://169.254.169.254/",
    "https://[::1]/", "https://[fe80::1]/", "https://[::ffff:127.0.0.1]/", "https://[fd00::1]/",
    "https://example.com/?token=abc", "https://example.com/?api_key=1", "https://example.com/?X-Amz-Signature=1",
    "https://example.com/?code=1", "not a url",
  ]) {
    await assert.rejects(readArticle(url, offline), Error, url);
  }
});

test("public addresses pass, special ranges do not", () => {
  for (const a of ["93.184.216.34", "1.1.1.1", "2606:4700::1111"]) assert.ok(isPublicAddress(a), a);
  for (const a of ["100.64.0.1", "192.168.1.1", "172.31.0.1", "198.18.0.1", "224.0.0.1", "2001:db8::1", "2002::1", "fc00::1", "::", "x"]) {
    assert.ok(!isPublicAddress(a), a);
  }
  assert.equal(checkUrl("https://Example.com./a#frag").url.hash, "");
});

test("dns answers with any private record are refused", async () => {
  const lookup = async () => [PUBLIC[0], { address: "10.0.0.5", family: 4 }];
  await assert.rejects(readArticle("https://news.example.com/", { lookup, request: never }), /private address/);
});

test("request is pinned to the validated address", async () => {
  const calls = [];
  const lookup = async (host, o) => { assert.equal(host, "news.example.com"); assert.equal(o.all, true); return PUBLIC; };
  const r = await readArticle("https://news.example.com/a#x", {
    lookup, request: stub({ "https://news.example.com/a": { body: page } }, calls),
  });
  assert.equal(r.title, "Agents in Practice");
  assert.equal(calls[0].address, "93.184.216.34");
  assert.equal(calls[0].host, "news.example.com");
  assert.equal(calls[0].headers["accept-encoding"], "identity");
});

test("every redirect hop is validated again", async () => {
  const hosts = [];
  const lookup = async host => (hosts.push(host), host === "evil.example.org" ? [{ address: "127.0.0.1", family: 4 }] : PUBLIC);
  const request = stub({
    "https://a.example.com/": { status: 301, headers: { location: "/b" } },
    "https://a.example.com/b": { status: 302, headers: { location: "https://evil.example.org/" } },
  });
  await assert.rejects(readArticle("https://a.example.com/", { lookup, request }), /private address/);
  assert.deepEqual(hosts, ["a.example.com", "a.example.com", "evil.example.org"]);

  const downgrade = stub({ "https://a.example.com/": { status: 307, headers: { location: "http://a.example.com/" } } });
  await assert.rejects(readArticle("https://a.example.com/", { lookup: async () => PUBLIC, request: downgrade }), /only https/);
});

test("redirect loops stop at the limit", async () => {
  const request = async () => ({ status: 302, headers: { location: "https://a.example.com/" }, body: [] });
  await assert.rejects(readArticle("https://a.example.com/", { lookup: async () => PUBLIC, request, maxRedirects: 3 }), /too many redirects/);
});

test("oversized, non-html, encoded and failing responses are refused", async () => {
  const lookup = async () => PUBLIC;
  const one = r => stub({ "https://a.example.com/": r });
  const url = "https://a.example.com/";
  await assert.rejects(readArticle(url, { lookup, request: one({ body: "x".repeat(100) }), maxBytes: 50 }), /too large/);
  await assert.rejects(readArticle(url, { lookup, request: one({ headers: { "content-type": "text/html", "content-length": "999999999" } }) }), /too large/);
  await assert.rejects(readArticle(url, { lookup, request: one({ headers: { "content-type": "application/pdf" } }) }), /not html/);
  await assert.rejects(readArticle(url, { lookup, request: one({ headers: { "content-type": "text/html", "content-encoding": "gzip" } }) }), /encoding/);
  await assert.rejects(readArticle(url, { lookup, request: one({ status: 404 }) }), /http 404/);
});

test("non-utf8 charsets are decoded", async () => {
  const body = Buffer.from([0x3c, 0x70, 0x3e, 0xd6, 0xd0, 0xce, 0xc4, 0x3c, 0x2f, 0x70, 0x3e]); // <p>中文</p> in GBK
  const request = async () => ({ status: 200, headers: { "content-type": "text/html; charset=gbk" }, body: [body] });
  assert.equal((await readArticle("https://a.example.com/", { lookup: async () => PUBLIC, request })).excerpt, "中文");
});

test("slow responses time out", async () => {
  const request = ({ signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)));
  await assert.rejects(readArticle("https://a.example.com/", { lookup: async () => PUBLIC, request, timeoutMs: 30 }), /timeout|aborted/i);
});

test("a stalled DNS lookup and oversize offline data fail closed", async () => {
  await assert.rejects(readArticle("https://a.example.com/", {
    lookup: () => new Promise(() => {}), request: never, timeoutMs: 25,
  }), /timeout/);
  await assert.rejects(readArticle("x", { html: "中文", maxBytes: 3, ...offline }), /oversized/);
  await assert.rejects(readArticle("x", { html: null, ...offline }), /invalid/);
});

test("byline names beginning in By are preserved; sidebar is excluded", async () => {
  const r = await readArticle("x", { ...offline, html:
    '<meta name="author" content="Byron"><div class="entryPage"><p>Text</p></div><p>Related</p>' });
  assert.equal(r.author, "Byron");
  assert.equal(r.excerpt, "Text");
});

test("legacy div layout excludes navigation, timestamps and nested duplicates", async () => {
  const html = '<div class="navigation"><li>archive</li></div><div class="body">' +
    '<p class="date" data-date="2026-12-12">written on December 12</p>' +
    '<blockquote><p>Evidence</p></blockquote><p hidden>Hidden</p></div><div class="footer">Footer</div>';
  const r = await readArticle("x", { ...offline, html });
  assert.equal(r.excerpt, "Evidence");
  assert.equal(r.date, "2026-12-12T00:00:00.000Z");
});
