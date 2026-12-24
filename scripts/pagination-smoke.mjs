// Run against a local OpenNext preview with the public catalog configured.
import assert from "node:assert/strict";
const base = "http://127.0.0.1:8797";
for (const path of ["/skills", "/mcp", "/en/mcp"]) {
  const url = new URL(path, base);
  url.searchParams.set("q", "no-such-entry-&-测试");
  url.searchParams.set("page", "999");
  const response = await fetch(url, { redirect: "manual" });
  assert.equal(response.status, 307, path);
  const target = new URL(response.headers.get("location"), base);
  url.searchParams.delete("page");
  assert.equal(target.href, url.href);
  const first = await fetch(target);
  assert.equal(first.status, 200);
  assert.doesNotMatch(await first.text(), /__next_error__/);
}
const valid = await fetch(base + "/skills?sort=latest&page=2", { redirect: "manual" });
assert.equal(valid.status, 200);
assert.doesNotMatch(await valid.text(), /__next_error__/);
console.log("Pagination smoke passed");
