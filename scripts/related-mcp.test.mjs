import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { relatedMcpQuery, selectRelatedMcp } from "../src/lib/related-mcp.mjs";

// Synthetic rows only: no database or network access.
const row = (slug, repo, extra = {}) => ({
  id: `id-${slug}`, slug, category: "安全与合规",
  githubUrl: repo && `https://github.com/${repo}`, ...extra,
});
const sentry = row("sentry", "getsentry/sentry-mcp");
const health = row("apple-health", "neiltron/apple-health-mcp");
const grafana = row("grafana", "grafana/mcp-grafana");
const prometheus = row("prometheus", "pab1it0/prometheus-mcp-server");
const windbg = row("windbg", "svnscha/mcp-windbg");
const slugs = (server, list) => selectRelatedMcp(server, list).map((s) => s.slug);

test("Sentry drops Apple Health and keeps curated order", () => {
  assert.deepEqual(slugs(sentry, [health, windbg, prometheus, grafana]),
    ["grafana", "prometheus", "windbg"]);
});

test("Sentry lists fewer than three instead of padding", () => {
  assert.deepEqual(slugs(sentry, [health, grafana]), ["grafana"]);
});

test("Sentry excludes itself and duplicate rows of one repo", () => {
  const copies = ["grafana/mcp-grafana.git", "Grafana/MCP-Grafana/", "grafana/mcp-grafana/tree/main"]
    .map((repo, i) => row(`grafana-copy-${i}`, repo));
  assert.deepEqual(slugs(sentry, [sentry, grafana, grafana, ...copies, prometheus]),
    ["grafana", "prometheus"]);
  for (const copy of copies) assert.deepEqual(slugs(sentry, [copy]), [copy.slug]);
});

test("Sentry matches the exact repo, not similar or missing URLs", () => {
  assert.deepEqual(slugs(sentry, [
    row("fork", "someone/mcp-grafana"), row("longer", "grafana/mcp-grafana-extra"), row("no-url"),
  ]), []);
});

test("empty candidates give an empty list", () => {
  assert.deepEqual(slugs(sentry, []), []);
  assert.deepEqual(slugs(grafana, []), []);
});

test("other pages keep the same-category top three and the same query", () => {
  assert.deepEqual(slugs(grafana, [health, grafana, sentry, windbg]),
    ["apple-health", "sentry", "windbg"]);
  assert.deepEqual(slugs(grafana, [health, sentry, windbg, prometheus]),
    ["apple-health", "sentry", "windbg"]);
  assert.deepEqual(relatedMcpQuery(grafana), { category: "安全与合规", limit: 4 });
  assert.equal(relatedMcpQuery({ slug: "no-category" }), null);
  assert.equal(relatedMcpQuery({ slug: "constructor" }), null);
});

test("Sentry query targets approved repos instead of the category", () => {
  const { githubRepos, category } = relatedMcpQuery(sentry);
  assert.equal(category, undefined);
  const { repos } = JSON.parse(readFileSync(
    new URL("./catalog/mcp_servers-whitelist.json", import.meta.url), "utf8"));
  const approved = new Set(repos.map((r) => r.toLowerCase()));
  for (const repo of githubRepos) assert.ok(approved.has(repo), `${repo} is not in the whitelist`);
});
