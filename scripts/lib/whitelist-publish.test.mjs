import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { planRepoRows, publishBatch, publishRows, selectRows } from "./whitelist-publish.mjs";

// Synthetic rows only: no env, network or database.
const row = (slug, status, zh = true) => ({
  slug,
  status,
  name_zh: zh ? "名称" : null,
  description_zh: zh ? "简介" : null,
});
const slugs = (rows) => rows.map((r) => r.slug);

/**
 * In-memory stand-in for the update().in().eq().select() chain.
 * `error` fails every write, or only some when it is a function of the 1-based
 * call number. `batches` records the slugs of each write.
 */
function fakeClient(rows, error = null) {
  const calls = [];
  const batches = [];
  const from = (table) => {
    const call = { table, filters: [] };
    calls.push(call);
    const callError = typeof error === "function" ? error(calls.length) : error;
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
        batches.push(values);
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
        if (callError) return resolve({ data: null, error: callError });
        const hit = rows.filter((r) => tests.every((t) => t(r)));
        hit.forEach((r) => Object.assign(r, patch));
        return resolve({ data: returning ? hit.map((r) => ({ slug: r.slug })) : null, error: null });
      },
    };
    return query;
  };
  return { calls, batches, from };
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

// ── Orchestration: selection and batching ─────────────────────────────

const inRepo = (repo, r) => ({ ...r, github_url: `https://github.com/${repo}` });
const drafts = (n) => Array.from({ length: n }, (_, i) => row(`s${i}`, "draft"));
// The fetched snapshot, separate from the rows the fake client writes to
const copy = (rows) => rows.map((r) => ({ ...r }));
const countStatus = (rows, status) => rows.filter((r) => r.status === status).length;

test("selection: excluded slugs and repos outside the whitelist never reach the plan", () => {
  const rows = [
    inRepo("Acme/Tools.git", row("keep", "draft")),
    inRepo("acme/tools/tree/main/x", row("keep-sub", "draft")),
    inRepo("acme/tools", row("dup", "draft")),
    inRepo("acme/tools", row("dup-hidden", "hidden", false)),
    inRepo("acme/tools-extra", row("other-repo", "draft")),
    { ...row("no-url", "draft"), github_url: null },
  ];
  const options = {
    whitelist: new Set(["acme/tools", "acme/empty"]),
    excluded: new Set(["dup", "dup-hidden"]),
    allowMissingZh: true,
  };
  for (const table of ["skills", "mcp_servers"]) {
    const plan = selectRows(table, rows, options);
    assert.deepEqual(slugs(plan.toPublish), ["keep", "keep-sub"]);
    assert.deepEqual(plan.missingZh, []);
    assert.deepEqual(plan.held, []);
    assert.deepEqual(plan.repos.map((r) => [r.repo, slugs(r.rows)]), [
      ["acme/tools", ["keep", "keep-sub"]],
      ["acme/empty", []],
    ]);
  }
});

test("selection: totals add up across repos and missing zh is skipped by default", () => {
  const rows = [
    inRepo("a/one", row("a1", "draft")),
    inRepo("a/one", row("a2", "draft", false)),
    inRepo("b/two", row("b1", "draft")),
    inRepo("b/two", row("b2", "hidden")),
    inRepo("b/two", row("b3", "published")),
  ];
  const options = { whitelist: new Set(["a/one", "b/two"]), excluded: new Set() };
  const skills = selectRows("skills", rows, options);
  assert.deepEqual(slugs(skills.toPublish), ["a1", "b1"]);
  assert.deepEqual(slugs(skills.missingZh), ["a2"]);
  assert.deepEqual(slugs(skills.held), ["b2"]);
  assert.deepEqual(skills.repos.map((r) => r.missingZh.length), [1, 0]);
  const mcp = selectRows("mcp_servers", rows, options);
  assert.deepEqual(slugs(mcp.toPublish), ["a1", "b1", "b2"]);
  assert.deepEqual(mcp.held, []);
});

test("dry-run (also the default) never touches the client", async () => {
  for (const table of ["skills", "mcp_servers"]) {
    for (const options of [undefined, { apply: false }]) {
      const rows = drafts(201);
      const client = fakeClient(rows);
      const totals = await publishRows(client, table, copy(rows), options);
      assert.deepEqual(totals, { published: 0, errors: 0, changed: 0 });
      assert.equal(client.calls.length, 0);
      assert.equal(countStatus(rows, "draft"), 201);
    }
  }
});

test("apply: more than one batch is split at 200 and every row is written once", async () => {
  for (const table of ["skills", "mcp_servers"]) {
    const rows = drafts(401);
    const client = fakeClient(rows);
    const totals = await publishRows(client, table, copy(rows), { apply: true });
    assert.deepEqual(totals, { published: 401, errors: 0, changed: 0 });
    assert.deepEqual(client.batches.map((b) => b.length), [200, 200, 1]);
    assert.deepEqual(client.batches.flat(), slugs(rows));
    assert.equal(countStatus(rows, "published"), 401);
  }
});

test("apply: exactly one full batch makes one write, no rows makes none", async () => {
  for (const [n, writes] of [[200, 1], [0, 0]]) {
    const rows = drafts(n);
    const client = fakeClient(rows);
    const totals = await publishRows(client, "skills", copy(rows), { apply: true });
    assert.deepEqual(totals, { published: n, errors: 0, changed: 0 });
    assert.equal(client.calls.length, writes);
  }
});

test("apply: a failed batch is counted and reported, later batches still run", async () => {
  for (const table of ["skills", "mcp_servers"]) {
    const rows = drafts(450);
    const boom = { message: "boom" };
    const client = fakeClient(rows, (n) => (n === 2 ? boom : null));
    const reported = [];
    const totals = await publishRows(client, table, copy(rows), {
      apply: true,
      onBatchError: (n, error) => reported.push([n, error]),
    });
    assert.deepEqual(totals, { published: 250, errors: 200, changed: 0 });
    assert.deepEqual(reported, [[2, boom]]);
    assert.equal(client.calls.length, 3);
    assert.ok(rows.every((r, i) => r.status === (i >= 200 && i < 400 ? "draft" : "published")));
  }
});

test("skills apply: rows changed since the fetch are counted apart from failures", async () => {
  const rows = drafts(450);
  const fetched = copy(rows);
  rows[0].status = "hidden"; // batch 1
  rows[1].status = "published"; // batch 1, published by someone else
  rows[250].status = "hidden"; // batch 2 fails, so this row only counts as an error
  rows[449].status = "hidden"; // batch 3
  const client = fakeClient(rows, (n) => (n === 2 ? { message: "boom" } : null));
  const totals = await publishRows(client, "skills", fetched, { apply: true });
  assert.deepEqual(totals, { published: 247, errors: 200, changed: 3 });
  assert.equal(totals.published + totals.errors + totals.changed, fetched.length);
  assert.deepEqual([0, 250, 449].map((i) => rows[i].status), ["hidden", "hidden", "hidden"]);
});

test("mcp_servers apply: rows hidden since the fetch are still published, as before", async () => {
  const rows = drafts(2);
  const fetched = copy(rows);
  rows[0].status = "hidden";
  const totals = await publishRows(fakeClient(rows), "mcp_servers", fetched, { apply: true });
  assert.deepEqual(totals, { published: 2, errors: 0, changed: 0 });
  assert.equal(countStatus(rows, "published"), 2);
});

// The script runs on import, so only its wiring is checked as text.
test("the script passes its flags to these functions and never writes by itself", () => {
  const src = readFileSync(new URL("../publish-whitelist.mjs", import.meta.url), "utf8");
  assert.ok(src.includes("selectRows(table, rows, { whitelist, excluded, allowMissingZh })"));
  assert.ok(src.includes("publishRows(supabase, table, toPublish, {"));
  assert.ok(src.includes("apply: applyMode,"));
  assert.ok(src.includes("if (dryRun === applyMode)"));
  assert.ok(src.includes("if (errors > 0) process.exit(1);"));
  assert.ok(!src.includes(".update("), "write through publishRows() so dry-run and the draft condition apply");
});
