import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const bin = fileURLToPath(new URL("./radar-inbox.mjs", import.meta.url));

test("isolated CLI: local article, counterevidence, private input, failure recovery", t => {
  const home = mkdtempSync(join(tmpdir(), "radar-cli-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const run = (args, input = "") => {
    const result = spawnSync(process.execPath, [bin, ...args], {
      encoding: "utf8", input, env: { HOME: home }, timeout: 10000,
    });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  const page = join(home, "article.html");
  const url = "https://example.org/a";
  const note = " 事件=复现 热点 内部备注";
  const failed = JSON.parse(run(["--html", page], url + note));
  assert.ok(failed.warning);
  writeFileSync(page, "<html><head><title>原始实测</title></head><body><article><h1>原始实测</h1><p>" +
    "公开实测记录，只展示必要摘录。".repeat(30) + "</p></article></body></html>");
  const enriched = JSON.parse(run(["--html", page], url + note));
  assert.equal(enriched.duplicate, true);
  assert.match(enriched.excerpt, /公开实测/);
  run([], "https://example.org/b 事件=复现 反证\nhttps://example.org/hidden 反馈=忽略");
  const privateResult = run(["--fetch", join(home, "missing.json")], "https://example.org/private 只收藏");
  assert.doesNotMatch(privateResult, /example/);
  const brief = run(["--brief"]);
  assert.match(brief, /原始实测/);
  assert.match(brief, /公开实测/);
  assert.match(brief, /反证/);
  assert.match(brief, /复现/);
  assert.doesNotMatch(brief, /内部备注|hidden|private|仅匹配元数据/);
});
