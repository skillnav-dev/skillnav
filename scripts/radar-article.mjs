// Fetch one public article and extract a short excerpt, byline and date.
// options.html (any string, even "") switches to offline parsing and never touches the network.
import https from "node:https";
import { lookup as dnsLookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

import { load } from "cheerio";

const LIMITS = { maxChars: 1200, maxBytes: 2_000_000, timeoutMs: 15_000, maxRedirects: 5 };
const SENSITIVE = /token|secret|passw|pwd|api_?key|apikey|signature|credential|session|jwt|bearer|^(auth|authorization|key|sig|sid|code|x-amz-.*|x-goog-.*)$/i;
const BAD_HOST = /(^|\.)(localhost|local|internal|intranet|lan|home\.arpa|corp|test|invalid|example)$/i;

const blocked = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
]) blocked.addSubnet(net, bits, "ipv4");
for (const [net, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]]) {
  blocked.addSubnet(net, bits, "ipv6");
}
const globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");

export function isPublicAddress(address) {
  const family = isIP(address);
  if (family === 4) return !blocked.check(address, "ipv4");
  if (family === 6) return globalV6.check(address, "ipv6") && !blocked.check(address, "ipv6");
  return false;
}

// Throws unless the URL is a plain public HTTPS address without credentials or secrets.
export function checkUrl(input) {
  let url;
  try { url = new URL(String(input)); } catch { throw Error("invalid url"); }
  if (url.protocol !== "https:") throw Error("only https is allowed");
  if (url.username || url.password) throw Error("credentials in url");
  if (url.port && url.port !== "443") throw Error("non-default port");
  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
  if (isIP(host)) {
    if (!isPublicAddress(host)) throw Error("private address");
  } else if (!host.includes(".") || BAD_HOST.test(host)) {
    throw Error("non-public host");
  }
  for (const name of url.searchParams.keys()) {
    if (SENSITIVE.test(name)) throw Error("sensitive query parameter");
  }
  url.hash = "";
  return { url, host };
}

async function resolvePublic(host, lookup) {
  if (isIP(host)) return { address: host, family: isIP(host) };
  const records = await lookup(host, { all: true, verbatim: true });
  if (!records.length) throw Error("dns returned nothing");
  // Every record must be public, otherwise a rebinding answer could slip in.
  for (const r of records) if (!isPublicAddress(r.address)) throw Error("host resolves to private address");
  return { address: records[0].address, family: records[0].family };
}

// Default transport: connects only to the pinned address; TLS still verifies the hostname.
function httpsGet({ url, address, family, headers, signal }) {
  return new Promise((resolve, reject) => {
    const req = https.request(url, {
      method: "GET", headers, signal, agent: false,
      lookup: (_h, o, cb) => (o?.all ? cb(null, [{ address, family }]) : cb(null, address, family)),
    }, res => resolve({ status: res.statusCode, headers: res.headers, body: res }));
    req.on("error", reject);
    req.end();
  });
}

function discard(body) { body?.destroy?.(); }

async function readBody(res, maxBytes) {
  const length = Number(res.headers["content-length"]);
  if (length > maxBytes) { discard(res.body); throw Error("response too large"); }
  const chunks = [];
  let size = 0;
  for await (const chunk of res.body) {
    size += chunk.length;
    if (size > maxBytes) { discard(res.body); throw Error("response too large"); }
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

function decode(buf, contentType = "") {
  const head = buf.subarray(0, 2048).toString("latin1");
  const charset = /charset=["']?([\w-]+)/i.exec(contentType)?.[1] || /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1];
  try { return new TextDecoder(charset || "utf-8").decode(buf); } catch { return new TextDecoder().decode(buf); }
}

async function download(start, opts) {
  const lookup = opts.lookup || dnsLookup;
  const request = opts.request || httpsGet;
  const signal = opts.signal;
  let current = start;
  for (let hop = 0; ; hop++) {
    const { url, host } = checkUrl(current);
    const pinned = await resolvePublic(host, lookup);
    signal.throwIfAborted();
    const res = await request({
      url: url.href, host, ...pinned, signal,
      headers: { "user-agent": "SkillNavRadar/1.0", accept: "text/html,application/xhtml+xml", "accept-encoding": "identity" },
    });
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      discard(res.body);
      if (hop >= opts.maxRedirects) throw Error("too many redirects");
      if (!res.headers.location) throw Error("redirect without location");
      current = new URL(res.headers.location, url).href;
      continue;
    }
    if (res.status < 200 || res.status >= 300) { discard(res.body); throw Error("http " + res.status); }
    const type = String(res.headers["content-type"] || "");
    if (!/^(?:text\/html|application\/xhtml\+xml)(?:;|$)/i.test(type)) { discard(res.body); throw Error("not html"); }
    const enc = String(res.headers["content-encoding"] || "identity").toLowerCase();
    if (enc !== "identity") { discard(res.body); throw Error("unsupported encoding"); }
    return decode(await readBody(res, opts.maxBytes), type);
  }
}

const clean = (s, max) => {
  const text = String(s ?? "").replace(/[\u0000-\u001f\u007f\u200b]/g, " ").replace(/\s+/g, " ").trim();
  const chars = Array.from(text);
  return chars.length > max ? chars.slice(0, max - 1).join("").trimEnd() + "…" : text;
};

function normalizeDate(raw) {
  const s = clean(raw, 80);
  if (!s) return null;
  const zh = /(\d{4})\s*[年/.-]\s*(\d{1,2})\s*[月/.-]\s*(\d{1,2})/.exec(s);
  const time = /^\d{4}-\d{2}-\d{2}/.test(s) || !zh ? Date.parse(s) : Date.UTC(+zh[1], zh[2] - 1, +zh[3]);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

function nameOf(author) {
  if (!author) return "";
  if (Array.isArray(author)) return author.map(nameOf).filter(Boolean).join(", ");
  return typeof author === "string" ? author : author.name || "";
}

function jsonLd($) {
  const found = [];
  const walk = node => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    if (node.headline || node.datePublished || node.author) found.push(node);
    if (node["@graph"]) walk(node["@graph"]);
  };
  $('script[type="application/ld+json"]').each((_, el) => {
    try { walk(JSON.parse($(el).text())); } catch { /* ignore broken blocks */ }
  });
  return found[0] || {};
}

export function extract(html, { maxChars = LIMITS.maxChars } = {}) {
  const $ = load(String(html));
  const meta = (...keys) => {
    for (const k of keys) {
      const v = $(`meta[property="${k}"],meta[name="${k}"],meta[itemprop="${k}"]`).first().attr("content");
      if (v && v.trim()) return v;
    }
    return "";
  };
  const ld = jsonLd($);
  const textOf = sel => $(sel).first().text();
  const notUrl = s => (/^https?:\/\//i.test(String(s).trim()) ? "" : s);

  const title = clean(meta("og:title", "twitter:title") || ld.headline || textOf("article h1") || textOf("h1") || textOf("title"), 300);
  const author = clean(
    notUrl(meta("author", "article:author", "byl", "dc.creator", "parsely-author")) || nameOf(ld.author)
      || textOf('[itemprop="author"] [itemprop="name"]') || textOf('[itemprop="author"],[rel="author"],.byline,.author,.post-author'),
    120,
  ).replace(/^(?:by\s+|作者[:：]?\s*)/i, "") || null;
  const date = normalizeDate(
    meta("article:published_time", "datePublished", "date", "pubdate", "publishdate", "dc.date", "parsely-pub-date")
      || ld.datePublished || $("article time[datetime],time[datetime]").first().attr("datetime") || $(".date[data-date]").first().attr("data-date") || textOf("time") || textOf(".entryFooter a").replace(/(\d+)(?:st|nd|rd|th) /i, "$1 "),
  );

  $("script,style,noscript,template,nav,header,footer,aside,form,iframe,svg,button,figure figcaption,.entryFooter,.mobile-date-eyebrow,.navigation,.footer,.date[data-date],.markdown-links,[hidden],.comments,#comments").remove();
  const root = ["article", "main", '[role="main"]', ".entryPage", ".post-content", ".entry-content", ".article-content", "div.body", "body"]
    .map(sel => $(sel).first()).find(el => el.length && clean(el.text(), 50)) || $.root();
  const blocks = "p,li,h2,h3,blockquote,pre";
  const paragraphs = root.find(blocks).filter((_, el) => !$(el).parentsUntil(root, blocks).length)
    .map((_, el) => clean($(el).text(), 5000)).get().filter(Boolean);
  const excerpt = clean(paragraphs.length ? paragraphs.join("\n") : root.text(), maxChars);
  return { title, author, date, excerpt };
}

export async function readArticle(url, options = {}) {
  const opts = { ...LIMITS, ...options };
  if ("html" in options) {
    if (typeof options.html !== "string" || Buffer.byteLength(options.html) > opts.maxBytes)
      throw Error("invalid or oversized HTML");
    return extract(options.html, opts);
  }
  // Include DNS and all redirect hops in one deadline, even for a stalled resolver.
  const controller = new AbortController();
  const signal = opts.signal ? AbortSignal.any([controller.signal, opts.signal]) : controller.signal;
  const timer = setTimeout(() => controller.abort(Error("article timeout")), opts.timeoutMs);
  let stop;
  try {
    signal.throwIfAborted();
    const aborted = new Promise((_, reject) => {
      stop = () => reject(signal.reason);
      signal.addEventListener("abort", stop, { once: true });
    });
    const html = await Promise.race([download(url, { ...opts, signal }), aborted]);
    return extract(html, opts);
  } finally {
    clearTimeout(timer);
    if (stop) signal.removeEventListener("abort", stop);
  }
}
