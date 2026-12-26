import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";

function load(name) {
  const src = readFileSync(new URL("../src/lib/" + name + ".ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  new Function("require", "exports", outputText)(id => load(id.split("/").pop()), exports);
  return exports;
}

const { isFileTask, fileClients } = load("filesystem-guide");

test("recognizes exact local tasks and leaves other searches alone", () => {
  for (const q of ["让 AI 读写文件", "读写本地文件", "文件系统", "Filesystem"]) assert.ok(isFileTask(q));
  for (const q of ["", "PPT", "file", "读写云盘文件", "下载文件", "Google Drive"]) assert.ok(!isFileTask(q));
});

test("no output for incomplete or ambiguous demo paths", () => {
  for (const p of ["", "/", "/skillnav-demo", "~/skillnav-demo", "C:\\", "/home",
    "/Users/a/../skillnav-demo", "/a/./skillnav-demo", "/x//skillnav-demo",
    "/$HOME/skillnav-demo", "/x\n/skillnav-demo", "C:\\CON\\skillnav-demo", "/x/other"]) {
    assert.deepEqual(fileClients(p), [], p);
  }
});

test("seven client formats restrict roots and retain a spaced path as one argument", () => {
  const path = "/Users/测试 目录/skillnav-demo";
  const clients = fileClients(path);
  assert.equal(clients.length, 7);
  for (const { id, snippet: {code, lang} } of clients) {
    assert.ok(code.includes("@modelcontextprotocol/server-filesystem@2.6.0"));
    assert.ok(code.includes("--confine-roots"));
    if (lang === "json") {
      const config = JSON.parse(code);
      const args = (config.servers ?? config.mcpServers)["skillnav-demo"].args;
      assert.deepEqual(args.slice(-2), ["--confine-roots", path]);
    } else if (id === "claude-code") assert.ok(code.endsWith("'" + path + "'"));
    else assert.ok(code.includes(JSON.stringify(path)));
  }
});

test("one matching wrapper and one trailing separator preserve the exact demo root", () => {
  for (const [path, separator] of [["/Users/测试 目录/skillnav-demo", "/"], ["C:\\Users\\Test User\\skillnav-demo", "\\"]]) {
    const expected = fileClients(path);
    assert.equal(expected.length, 7);
    for (const q of ["", "'", '"']) {
      assert.deepEqual(fileClients(q + path + separator + q), expected);
      assert.deepEqual(fileClients(q + path + q), expected);
    }
  }
});

test("do not repair ambiguous wrappers, invalid paths, or oversized input", () => {
  for (const p of ['"/x/skillnav-demo', "/x/skillnav-demo'", "'/x/skillnav-demo\"",
    '"/x/../skillnav-demo/"', '/x/skillnav-demo//', '/x/skillnav-demo\\',
    '"/x/skillnav-demo/";echo', '"/x/skillnav-demo/\n"', '"/x/skillnav-demo/ "',
    '"C:\\CON\\skillnav-demo\\"', '/' + 'a'.repeat(490) + '/skillnav-demo/']) {
    assert.deepEqual(fileClients(p), [], p);
  }
});

test("packs link to a portable scoped setup instead of installing an unscoped server", () => {
  const { buildPackInstall } = load("pack-install");
  const item = { name: "Filesystem", slug: "filesystem", installCommand: "npx unsafe" };
  const pack = buildPackInstall([{type: "mcp", item}]);
  assert.equal(pack.filesystemGuide, "https://skillnav.dev/mcp/filesystem#install");
  assert.equal(pack.claudeCode, "");
  assert.equal(pack.cursorMcpJson, "");
  assert.equal(buildPackInstall([]).filesystemGuide, undefined);
});
