/**
 * Data sources for scripts/traffic-baseline.mjs.
 * Each fetcher returns plain numbers, or throws; the caller decides how to degrade.
 *
 * - Umami Cloud API: https://api.umami.is/v1, Bearer API key
 * - Google Search Console API: service account JWT (no googleapis dependency)
 * - Baidu 普通收录 API push: data.zz.baidu.com (write-only, Baidu has no read API)
 */

import { createSign } from "node:crypto";

const UMAMI_BASE = "https://api.umami.is/v1";
const GSC_BASE = "https://www.googleapis.com/webmasters/v3";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";

async function getJson(url, init = {}) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${url.split("?")[0]}: ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : {};
}

// ---------- Umami ----------

// Stats values were `{ value, prev }` before 2025-10 and plain numbers after.
const num = (v) => (typeof v === "object" && v !== null ? Number(v.value ?? 0) : Number(v ?? 0));

export async function umamiStats({ apiKey, websiteId, startAt, endAt }) {
  const url = `${UMAMI_BASE}/websites/${websiteId}/stats?startAt=${startAt}&endAt=${endAt}`;
  const data = await getJson(url, { headers: { Authorization: `Bearer ${apiKey}` } });
  return { visitors: num(data.visitors), pageviews: num(data.pageviews) };
}

/**
 * Count of one event split by a boolean property, e.g. model_outbound_click by is_affiliate.
 * Uses /event-data/values; falls back to /event-data/events if the shape is unexpected.
 */
export async function umamiEventSplit({ apiKey, websiteId, startAt, endAt, event, property }) {
  const headers = { Authorization: `Bearer ${apiKey}` };
  const base = `${UMAMI_BASE}/websites/${websiteId}/event-data`;
  const q = `startAt=${startAt}&endAt=${endAt}&event=${encodeURIComponent(event)}`;
  const split = { true: 0, false: 0 };

  const values = await getJson(`${base}/values?${q}&propertyName=${property}`, { headers });
  const rows = Array.isArray(values) ? values : values.data;
  if (Array.isArray(rows)) {
    for (const r of rows) {
      const key = String(r.value).toLowerCase() === "true" ? "true" : "false";
      split[key] += Number(r.total ?? r.count ?? 0);
    }
    return split;
  }

  const events = await getJson(`${base}/events?${q}`, { headers });
  for (const e of events.data ?? []) {
    for (const [value, count] of Object.entries(e.properties?.[property] ?? {})) {
      split[String(value).toLowerCase() === "true" ? "true" : "false"] += Number(count);
    }
  }
  return split;
}

// ---------- Google Search Console ----------

// Accepts the key file as raw JSON or base64 (single line, easier to keep in a .env file).
function parseServiceAccount(value) {
  const raw = value.trim().startsWith("{") ? value : Buffer.from(value, "base64").toString("utf8");
  return JSON.parse(raw);
}

async function googleAccessToken(serviceAccountJson) {
  const sa = parseServiceAccount(serviceAccountJson);
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/webmasters",
    aud: GOOGLE_TOKEN_URL,
    iat: now,
    exp: now + 3600,
  })}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(sa.private_key, "base64url");
  const body = new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion: `${unsigned}.${signature}`,
  });
  const data = await getJson(GOOGLE_TOKEN_URL, { method: "POST", body });
  return data.access_token;
}

/**
 * Submits the sitemap (idempotent) and reads what the API exposes.
 * The API no longer reports indexed page counts, so "pages with impressions"
 * over the window is the proxy; the exact indexed count stays a manual read.
 */
export async function gscReport({ serviceAccountJson, siteUrl, sitemapUrl, startDate, endDate, submit }) {
  const token = await googleAccessToken(serviceAccountJson);
  const headers = { Authorization: `Bearer ${token}` };
  const site = encodeURIComponent(siteUrl);
  const feed = encodeURIComponent(sitemapUrl);

  if (submit) await getJson(`${GSC_BASE}/sites/${site}/sitemaps/${feed}`, { method: "PUT", headers });

  let sitemapSubmitted = null;
  try {
    const sm = await getJson(`${GSC_BASE}/sites/${site}/sitemaps/${feed}`, { headers });
    sitemapSubmitted = (sm.contents ?? []).reduce((s, c) => s + Number(c.submitted ?? 0), 0);
  } catch {
    // Right after the first submit Google may not have fetched it yet.
  }

  const query = await getJson(`${GSC_BASE}/sites/${site}/searchAnalytics/query`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ startDate, endDate, dimensions: ["page"], rowLimit: 25000 }),
  });
  const rows = query.rows ?? [];
  return {
    pagesWithImpressions: rows.length,
    clicks: rows.reduce((s, r) => s + r.clicks, 0),
    impressions: rows.reduce((s, r) => s + r.impressions, 0),
    sitemapSubmitted,
  };
}

// ---------- Baidu ----------

/** Pushes URLs via 普通收录 API. Returns { success, remain }. */
export async function baiduPush({ token, site, urls }) {
  const url = `http://data.zz.baidu.com/urls?site=${encodeURIComponent(site)}&token=${token}`;
  const data = await getJson(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: urls.join("\n"),
  });
  return { success: Number(data.success ?? 0), remain: Number(data.remain ?? 0) };
}

/** Sitemap entries, newest lastmod first (entries without lastmod go last). */
export async function sitemapEntries(sitemapUrl) {
  const res = await fetch(sitemapUrl, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${res.status} ${sitemapUrl}`);
  const xml = await res.text();
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)]
    .map((m) => ({
      loc: m[1].match(/<loc>([^<]+)<\/loc>/)?.[1].trim(),
      lastmod: m[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1].trim() ?? "",
    }))
    .filter((e) => e.loc)
    .sort((a, b) => b.lastmod.localeCompare(a.lastmod));
}
