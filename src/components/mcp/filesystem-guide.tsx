"use client";

import { useState, useSyncExternalStore } from "react";
import { CopyButton } from "@/components/shared/copy-button";
import { trackEvent } from "@/lib/track";
import { FILE_GUIDE, demoPath, fileClients } from "@/lib/filesystem-guide";

const clients = fileClients("/tmp/skillnav-demo");
const check = "请只用 skillnav-demo 的 list_allowed_directories 列出允许的目录，先不要读写。";
const verify = "只用 skillnav-demo，在核准的演示目录中用 read_text_file 读取 note.txt，告诉我原文。确认 result.txt 不存在后，用 write_file 将原文加上「已核对」写入 result.txt，再读回给我。文件已存在或路径不符就停止。不要使用终端或其他工具。";

function subscribe(refresh: () => void) {
  window.addEventListener("popstate", refresh);
  return () => window.removeEventListener("popstate", refresh);
}

function Example({ label, text, onCopy }: { label: string; text: string; onCopy?: () => void }) {
  return (
    <div className="rounded-lg bg-muted/60 px-3 pb-3">
      <div className="flex items-center justify-between gap-2 text-xs font-medium">
        {label}
        <CopyButton label={"复制" + label} text={text} onCopy={onCopy} />
      </div>
      <code className="block select-all whitespace-pre-wrap break-all text-sm">{text}</code>
    </div>
  );
}

export function FilesystemGuide() {
  const query = useSyncExternalStore(subscribe, () => window.location.search, () => "");
  const [choice, setChoice] = useState("");
  const [path, setPath] = useState("");
  const initial = new URLSearchParams(query).get("client");
  const client = clients.find(c => c.id === (choice || initial)) ?? clients[0];
  const root = demoPath(path);
  const config = fileClients(path).find(c => c.id === client.id);
  const windows = !!root && !root.startsWith("/");
  const windowsShell = windows && client.id === "claude-code";
  const route = FILE_GUIDE.replace("#", "?client=" + client.id + "#");
  const origin = useSyncExternalStore(subscribe, () => window.location.origin, () => "");

  return (
    <div className="space-y-5 text-sm leading-relaxed">
      <div className="space-y-2">
        <label className="font-semibold" htmlFor="fs-client">1 · 选择电脑上的客户端</label>
        <select id="fs-client" className="block w-full rounded-lg border bg-background p-3 text-base"
          value={client.id} onChange={e => setChoice(e.target.value)}>
          {clients.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <details className="rounded-lg border px-3 py-2">
          <summary className="cursor-pointer py-1 text-primary">在手机上？复制链接到电脑继续</summary>
          <p className="my-2">复制链接，用消息发给自己，或粘贴到两台设备同步的备忘录。在电脑上打开链接，会保留 {client.label} 选择。目录只在电脑上填写，不随链接分享。</p>
          <Example label="电脑接续链接" text={origin + route} />
        </details>
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold">2 · 准备一个独立的测试文件夹</h3>
        <p>电脑需安装 Node.js 24 或更高版本和 npx。新建空文件夹 <code>skillnav-demo</code>，在里面创建 <code>note.txt</code>，写一句不含隐私的短句。不要放其他文件或快捷方式，不要使用符号链接。</p>
        <p>只给这个目录读写权限。此处无法检查你电脑上的文件，路径仅用于本页生成配置。请用独立演示项目操作，勿给 AI 开放其他文件工具。</p>
        <label htmlFor="fs-path" className="block font-medium">测试文件夹的绝对路径</label>
        <input id="fs-path" className="w-full rounded-lg border bg-background p-3 font-mono text-base"
          placeholder="/Users/你的用户名/skillnav-demo" autoComplete="off" autoCorrect="off"
          spellCheck={false} autoCapitalize="none" value={path} maxLength={504}
          aria-describedby="fs-note" aria-invalid={!!path && (!config || !!windowsShell)}
          onChange={e => setPath(e.target.value)} />
        <p id="fs-note" role="status" className="break-words text-muted-foreground">
          {windowsShell ? "此命令适用于 macOS、Linux 或 WSL。请填写对应的 / 开头路径。Windows 原生环境尚未实测。" :
            path && !config ? "请检查引号是否成对，使用以 skillnav-demo 结尾的绝对路径。不要用隐藏目录、连续斜线或上级目录。" :
            root && root !== path ? "已去除外层引号或末尾分隔符。请核对下方配置中的目录。" :
            "例如 /Users/lin/skillnav-demo 或 C:\\Users\\lin\\skillnav-demo。支持成对的英文引号和末尾斜线。"}
          {!windowsShell && (windows || !path) && " Windows 客户端连接尚未实测。"}
        </p>
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold">3 · 配置 {client.label}</h3>
        {config && !windowsShell ? <>
          <p>{config.hint} 保留已有配置，如已存在同名服务请先停止并核对。</p>
          <Example label={config.snippet.label} text={config.snippet.code}
            onCopy={() => trackEvent("install-copy", { type: "mcp", slug: "filesystem", client: client.id, action: "config" })} />
        </> : <p>填好上方路径后，这里会生成仅限演示目录的配置。</p>}
        <p className="text-muted-foreground">使用 <a className="underline" href="https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem">Filesystem 官方参考实现</a> 2.6.0。首次运行 npx 会下载软件包。请保留 --confine-roots，限制客户端能指定的范围。</p>
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold">4 · 先核对范围，再读写</h3>
        <p>连接后，依次把下面两段话发给 AI。查看实际工具调用，若目录不符或出现额外目录，立即断开。</p>
        <Example label="检查目录的提示词" text={check} />
        <p>仅在确认所有路径都指向同一演示目录时继续。macOS 有时会显示同一目录的两个路径。无法确认就停止。</p>
        <Example label="读写测试的提示词" text={verify} />
        <p className="font-medium">打开文件夹亲自核对。原文件不变，新文件有你的短句和「已核对」，才算完成。</p>
      </div>
      <details className="border-t pt-3">
        <summary className="cursor-pointer py-1 font-medium">连不上、无权限或读不到文件？</summary>
        <p>在电脑检查 node -v 和 npx -v，确认客户端能找到 npx。检查文件名、绝对路径与读写权限，再回到第 2 步更正路径，更新配置后重连。不要扩大到整个主目录。</p>
      </details>
      <p><b>撤回授权</b>　{client.id === "claude-code" ? "在原演示项目中执行 claude mcp remove skillnav-demo --scope local。" : "在该客户端停用并只移除刚添加的 skillnav-demo 配置。"}重启客户端，确认该服务和工具已消失。</p>
    </div>
  );
}
