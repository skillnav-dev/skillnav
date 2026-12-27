import {test} from "node:test";
import assert from "node:assert/strict";
import {buildDigest} from "./site-digest.mjs";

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
