/**
 * Data sources for scripts/traffic-baseline.mjs.
 * Each fetcher returns plain numbers, or throws; the caller decides how to degrade.
 *
 * - Cloudflare Web Analytics via GraphQL (free; Umami Cloud's API needs a paid plan)
 * - Supabase outbound_clicks table (written by /api/track/click)
 * - Google Search Console API: OAuth refresh token or service account JWT (no googleapis dependency)
 * - Baidu 普通收录 API push: data.zz.baidu.com (write-only, Baidu has no read API)
 */

import { createSign } from "node:crypto";

export const CF_GRAPHQL = "https://api.cloudflare.com/client/v4/graphql";
export const GSC_BASE = "https://www.googleapis.com/webmasters/v3";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";

export async function getJson(url, init = {}) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${url.split("?")[0]}: ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : {};
}

// ---------- Cloudflare Web Analytics ----------

/**
 * Page views (count) and visits (sum.visits) from the Web Analytics beacon.
 * Cloudflare samples these, so they are estimates; it has no unique-visitor metric.
 */
export async function cloudflareRum({ apiToken, accountId, host, startAt, endAt }) {
  const query = `query ($account: String!, $filter: AccountRumPageloadEventsAdaptiveGroupsFilter_InputObject!) {
    viewer { accounts(filter: { accountTag: $account }) {
      rumPageloadEventsAdaptiveGroups(limit: 1, filter: $filter) { count sum { visits } }
    } }
  }`;
  const filter = {
    requestHost: host,
    datetime_geq: new Date(startAt).toISOString(),
    datetime_lt: new Date(endAt).toISOString(),
  };
  const data = await getJson(CF_GRAPHQL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { account: accountId, filter } }),
  });
  if (data.errors?.length) throw new Error(data.errors.map((e) => e.message).join("; "));
  const group = data.data?.viewer?.accounts?.[0]?.rumPageloadEventsAdaptiveGroups?.[0];
  return { pageviews: Number(group?.count ?? 0), visits: Number(group?.sum?.visits ?? 0) };
}

// ---------- Supabase (outbound_clicks) ----------

async function countRows(base, key, params) {
  const res = await fetch(`${base}/rest/v1/outbound_clicks?select=id&${params}`, {
    method: "HEAD",
    headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: "count=exact" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`${res.status} outbound_clicks`);
  return Number(res.headers.get("content-range")?.split("/")[1] ?? 0);
}

/** Clicks of one event in the window, split by is_affiliate. */
export async function outboundClickSplit({ supabaseUrl, serviceKey, event, startAt, endAt }) {
  const range = `event=eq.${event}&created_at=gte.${new Date(startAt).toISOString()}&created_at=lt.${new Date(endAt).toISOString()}`;
  const [aff, other] = await Promise.all([
    countRows(supabaseUrl, serviceKey, `${range}&is_affiliate=is.true`),
    countRows(supabaseUrl, serviceKey, `${range}&is_affiliate=is.false`),
  ]);
  return { true: aff, false: other };
}

// ---------- Google Search Console ----------

// Accepts raw JSON or base64 (single line, easier to keep in a .env file).
function parseCredential(value) {
  const raw = value.trim().startsWith("{") ? value : Buffer.from(value, "base64").toString("utf8");
  return JSON.parse(raw);
}

/**
 * Two credential shapes:
 * - OAuth user token { client_id, client_secret, refresh_token } from scripts/gsc-auth.mjs
 *   (used because new service accounts cannot be added to Search Console since 2026-04)
 * - Service account key file { client_email, private_key }
 */
export async function googleAccessToken(credentialJson) {
  const cred = parseCredential(credentialJson);
  if (cred.refresh_token) {
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      client_id: cred.client_id,
      client_secret: cred.client_secret,
      refresh_token: cred.refresh_token,
    });
    const data = await getJson(GOOGLE_TOKEN_URL, { method: "POST", body });
    return data.access_token;
  }
  const sa = cred;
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
export async function gscReport({ credentialJson, siteUrl, sitemapUrl, startDate, endDate, submit }) {
  const token = await googleAccessToken(credentialJson);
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
  // Baidu rejects a percent-encoded site ("site init fail"); pass it raw as its docs show.
  const url = `http://data.zz.baidu.com/urls?site=${site}&token=${token.trim()}`;
  let data;
  try {
    data = await getJson(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: urls.join("\n"),
    });
  } catch (err) {
    // Daily quota already used (e.g. a same-day re-run): not a failure.
    if (String(err.message).includes("over quota")) return { success: 0, remain: 0 };
    throw err;
  }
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
