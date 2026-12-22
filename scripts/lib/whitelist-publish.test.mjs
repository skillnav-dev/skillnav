import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { planRepoRows, publishBatch } from "./whitelist-publish.mjs";

// Synthetic rows only: no env, network or database.
const row = (slug, status, zh = true) => ({
  slug,
  status,
  name_zh: zh ? "名称" : null,
  description_zh: zh ? "简介" : null,
});
const slugs = (rows) => rows.map((r) => r.slug);

/** In-memory stand-in for the update().in().eq().select() chain. */
function fakeClient(rows, error = null) {
  const calls = [];
  const from = (table) => {
    const call = { table, filters: [] };
    calls.push(call);
    const tests = [];
    let patch;
    let returning = false;
    const query = {
      update(p) {
        patch = p;
        return query;
      },
      in(col, values) {
        call.filters.push(["in", col]);
        tests.push((r) => values.includes(r[col]));
        return query;
      },
      eq(col, value) {
        call.filters.push(["eq", col, value]);
        tests.push((r) => r[col] === value);
        return query;
      },
      select() {
        returning = true;
        return query;
      },
      then(resolve) {
        if (error) return resolve({ data: null, error });
        const hit = rows.filter((r) => tests.every((t) => t(r)));
        hit.forEach((r) => Object.assign(r, patch));
        return resolve({ data: returning ? hit.map((r) => ({ slug: r.slug })) : null, error: null });
      },
    };
    return query;
  };
  return { calls, from };
}

test("skills: drafts are published, hidden rows are held, published rows are left alone", () => {
  const plan = planRepoRows("skills", [row("d", "draft"), row("h", "hidden"), row("p", "published")]);
  assert.deepEqual(slugs(plan.toPublish), ["d"]);
  assert.deepEqual(slugs(plan.held), ["h"]);
  assert.deepEqual(plan.missingZh, []);
});

test("skills: --allow-missing-zh admits untranslated drafts but never hidden rows", () => {
  const rows = [row("d", "draft", false), row("h", "hidden", false), row("h-zh", "hidden")];
  const strict = planRepoRows("skills", rows);
  assert.deepEqual(strict.toPublish, []);
  assert.deepEqual(slugs(strict.missingZh), ["d"]);
  const loose = planRepoRows("skills", rows, { allowMissingZh: true });
  assert.deepEqual(slugs(loose.toPublish), ["d"]);
  assert.deepEqual(slugs(loose.held), ["h", "h-zh"]);
});

test("skills need both Chinese fields, MCP servers only the description", () => {
  const partial = { ...row("x", "draft"), name_zh: null };
  assert.deepEqual(planRepoRows("skills", [partial]).toPublish, []);
  assert.deepEqual(slugs(planRepoRows("mcp_servers", [partial]).toPublish), ["x"]);
});

test("mcp_servers: hidden rows stay eligible, as before", () => {
  const rows = [row("d", "draft"), row("h", "hidden"), row("p", "published"), row("n", "hidden", false)];
  const strict = planRepoRows("mcp_servers", rows);
  assert.deepEqual(slugs(strict.toPublish), ["d", "h"]);
  assert.deepEqual(slugs(strict.missingZh), ["n"]);
  assert.deepEqual(strict.held, []);
  const loose = planRepoRows("mcp_servers", rows, { allowMissingZh: true });
  assert.deepEqual(slugs(loose.toPublish), ["d", "h", "n"]);
});

test("skills write: a row hidden after the fetch stays hidden and is not counted", async () => {
  const rows = [row("a", "draft"), row("b", "hidden")];
  const result = await publishBatch(fakeClient(rows), "skills", ["a", "b"]);
  assert.deepEqual(result, { published: 1, error: null });
  assert.deepEqual(rows.map((r) => r.status), ["published", "hidden"]);
});

test("mcp_servers write: filtered by slug only, as before", async () => {
  const rows = [row("a", "draft"), row("b", "hidden"), row("other", "draft")];
  const client = fakeClient(rows);
  const result = await publishBatch(client, "mcp_servers", ["a", "b"]);
  assert.deepEqual(result, { published: 2, error: null });
  assert.deepEqual(client.calls, [{ table: "mcp_servers", filters: [["in", "slug"]] }]);
  assert.deepEqual(rows.map((r) => r.status), ["published", "published", "draft"]);
});

test("a failed write reports the error and publishes nothing", async () => {
  for (const table of ["skills", "mcp_servers"]) {
    const rows = [row("a", "draft")];
    const error = { message: "boom" };
    const result = await publishBatch(fakeClient(rows, error), table, ["a"]);
    assert.deepEqual(result, { published: 0, error });
    assert.equal(rows[0].status, "draft");
  }
});

// The script runs on import, so its wiring is checked as text.
test("the script uses these rules, keeps slug excludes and returns from dry-run before writing", () => {
  const src = readFileSync(new URL("../publish-whitelist.mjs", import.meta.url), "utf8");
  assert.ok(src.includes("planRepoRows(table, repoRows, { allowMissingZh })"));
  assert.ok(src.includes("!excluded.has(row.slug)"));
  assert.ok(src.includes("if (dryRun === applyMode)"));
  assert.ok(!src.includes(".update("), "write through publishBatch() so the draft condition applies");
  const dryRunReturn = src.search(/if \(dryRun\) \{[^}]*return;/);
  assert.ok(dryRunReturn !== -1 && dryRunReturn < src.indexOf("await publishBatch("));
});
