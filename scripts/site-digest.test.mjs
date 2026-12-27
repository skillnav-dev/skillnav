import {test} from "node:test";
import assert from "node:assert/strict";
import {buildDigest, publishOnce} from "./site-digest.mjs";

const now = new Date("2026-12-26T16:02:00Z");
const article = {id:"a", slug:"a", status:"published",title_zh:"标题",summary_zh:"摘要", published_at:"2026-12-26T15:59:00Z"};
const prices = {updatedAt:"2026-12-26T08:00:00Z", models:[{isFree:true},{isFree:false}]};
test("Beijing rollover, public records only, protect Markdown", () => {
  const d = buildDigest(now, [article,{...article,status:"draft"},{...article,slug:"../admin"},
    {...article,published_at:now},{...article,published_at:"2026-12-20"},
    {...article, id:"b",summary_zh:"<script>\n[bad](url)"}],prices);
  assert.equal(d.brief_date,"2026-12-27");
  assert.deepEqual(d.article_ids,["a","b"]);
  assert.doesNotMatch(d.content_md,/\[bad\]|<script>/);
  assert.match(d.content_md,/其中 1 个/);
});
test("no stale, future or empty snapshots when articles are absent", () => {
  assert.equal(buildDigest(now,[],{}),null);
  assert.equal(buildDigest(now,[],{...prices,updatedAt:"2026-12-24"}),null);
  assert.equal(buildDigest(now,[],{...prices,updatedAt:"2026-12-29"}),null);
  assert.equal(buildDigest(now,[],prices).title,"模型价格速览");
});

const date = "2026-12-27";
const build = () => buildDigest(now, [article], prices);
function database(states, error = null) {
  return {
    writes: [],
    from(table) { assert.equal(table, "daily_briefs"); return this; },
    select(field) { assert.equal(field, "status"); return this; },
    eq(field, value) {
      assert.deepEqual([field, value], ["brief_date", date]);
      return this;
    },
    maybeSingle() {
      assert.ok(states.length);
      const status = states.shift();
      return status instanceof Error ? { error: status } : { data: status && { status } };
    },
    insert(row) { this.writes.push(row); return { error }; },
  };
}

test("both public states skip even when no material is available", async () => {
  for (const state of ["approved", "published"]) {
    const db = database([state]);
    await publishOnce(db, date, () => assert.fail("must not build"));
    assert.deepEqual(db.writes, []);
  }
});

test("drafts, read failures and missing material never write", async () => {
  const db = database(["draft", new Error("offline"), null]);
  await assert.rejects(publishOnce(db, date, build), /Editorial review pending/);
  await assert.rejects(publishOnce(db, date, build), /offline/);
  await assert.rejects(publishOnce(db, date, () => null), /Missing/);
  assert.deepEqual(db.writes, []);
});

test("unique date race accepts only a confirmed public winner", async () => {
  const duplicate = Object.assign(new Error("duplicate"), { code: "23505" });
  for (const state of ["approved", "published", "draft", null, new Error("lookup")]) {
    const db = database([null, state], duplicate);
    const run = publishOnce(db, date, build);
    if (state === "draft") await assert.rejects(run, /Editorial review pending/);
    else if (!state) await assert.rejects(run, /duplicate/);
    else if (state instanceof Error) await assert.rejects(run, /lookup/);
    else await run;
    assert.equal(db.writes.length, 1);
  }
});

test("empty date inserts once and propagates non-conflict errors", async () => {
  const db = database([null]);
  await publishOnce(db, date, build);
  assert.deepEqual(db.writes, [build()]);
  await assert.rejects(publishOnce(database([null], new Error("write failed")), date, build), /write failed/);
});
