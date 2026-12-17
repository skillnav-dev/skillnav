import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { previewAsset } from "../src/lib/preview-asset.mjs";

test("legacy metadata URLs use a local public PNG and preserve HEAD", () => {
  const assets = { fetch: (url, init) => [url, init.method] };
  for (const path of ["", "skills/x/", "mcp/y/", "articles/z/"]) {
    for (const method of ["GET", "HEAD"]) {
      const request = new Request("https://skillnav.dev/" + path + "opengraph-image?abc", { method });
      const [url, verb] = previewAsset(request, assets);
      assert.equal(url, "https://skillnav.dev/brand/avatar-dark.png");
      assert.ok(existsSync("public" + new URL(url).pathname));
      assert.equal(verb, method);
    }
  }
  for (const path of ["admin/opengraph-image", "skills/x", "api/x/opengraph-image"]) {
    assert.equal(previewAsset(new Request("https://skillnav.dev/" + path), assets), undefined);
  }
  assert.equal(previewAsset(new Request("https://skillnav.dev/opengraph-image", { method: "POST" }), assets), undefined);
});
