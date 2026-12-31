import { buildClientInstalls } from "./install-snippets";

export const FILE_GUIDE = "/mcp/filesystem#install";
export const FILE_PACKAGE = "@modelcontextprotocol/server-filesystem@2.6.0";

export function isFileTask(query: string) {
  return /^(?:让)?(?:ai)?(?:读写(?:本地)?文件|读写文件夹|本地文件读写|文件系统|filesystem)$/i.test(
    query.replace(/\s+/g, ""),
  );
}

// No filesystem access in the browser. Only accept simple absolute demo paths.
// Avoid shell expansion, parent components, device paths and ambiguous names.
export function validDemoPath(path: string) {
  if (!path || path.length > 500 || /[\x00-\x1f\x7f]/.test(path)) return false;
  const windows = /^[a-z]:\\/i.test(path);
  if (!windows && !path.startsWith("/")) return false;
  const parts = path.slice(windows ? 3 : 1).split(windows ? "\\" : "/");
  return parts.length >= 2 && parts.at(-1) === "skillnav-demo" &&
    parts.every(segment =>
      /^[\p{L}\p{N}_ .-]+$/u.test(segment) &&
      !/^[ .]|[ .]$/.test(segment) &&
      (!windows || !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(segment))
    );
}

// Remove only a matching pair of copy-as-path quotes and one native separator.
export function demoPath(input: string) {
  const quote = input[0];
  let path = (quote === '"' || quote === "'") && input.endsWith(quote)
    ? input.slice(1, -1) : input;
  const separator = path.startsWith("/") ? "/" : "\\";
  if (path.endsWith(separator)) path = path.slice(0, -1);
  return validDemoPath(path) ? path : "";
}

export function fileClients(input: string) {
  const path = demoPath(input);
  if (!path) return [];
  return buildClientInstalls({
    kind: "stdio", name: "skillnav-demo", command: "npx", env: {},
    args: ["-y", FILE_PACKAGE, "--confine-roots", path],
  }).map(({ id, label, snippets, hint }) => ({
    id, label, snippet: snippets[0],
    hint: ({
      "claude-code": "在单独的演示项目中打开 macOS、Linux 或 WSL 终端运行。重新打开 Claude Code，用 /mcp 查看连接。",
      cursor: "合并到演示项目的 .cursor/mcp.json，在 Cursor 的 MCP 设置中启用并重连。",
      vscode: "合并到演示项目的 .vscode/mcp.json，启动对应服务。",
      codex: "在受信任的演示项目中合并到 .codex/config.toml，重新打开 Codex。",
      trae: "在 Trae 的 MCP 设置中选择手动添加，粘贴 JSON 并重连。",
    } as Record<string, string>)[id] ?? hint,
  }));
}
