import { FilesystemGuide } from "./filesystem-guide";
import { CopyButton } from "@/components/shared/copy-button";
import { McpInstallTabs } from "@/components/mcp/mcp-install-tabs";
import { deriveServerSpec, type ServerSpec } from "@/lib/install-spec";
import type { McpServer } from "@/data/types";

interface McpContentProps {
  server: McpServer;
}

/** Anchor id of the 「如何使用」 install section; the FAQ links here. */
export const MCP_INSTALL_SECTION_ID = "install";

interface McpInstallGuide {
  spec: ServerSpec | null;
  answer: string;
}

export function getMcpInstallGuide(server: McpServer): McpInstallGuide | null {
  const name = server.nameZh ?? server.name;
  if (server.slug === "filesystem") {
    return { spec: null, answer: "在使用区选择电脑客户端，指定演示目录，连接后先核对范围再读写。" };
  }
  const spec = deriveServerSpec(server);
  if (spec) {
    return {
      spec,
      answer: `在「如何使用 ${name}」中选择客户端，再复制对应的配置或命令。`,
    };
  }
  if (!server.installCommand && !server.installConfig) return null;
  const parts = [
    server.installCommand ? "命令" : null,
    server.installConfig ? "配置示例" : null,
  ].filter(Boolean);
  return {
    spec: null,
    answer: `请参考「如何使用 ${name}」中的${parts.join("和")}，按所用客户端的 MCP 配置要求设置。`,
  };
}

export function McpWhatIs({ server }: McpContentProps) {
  const content = server.introZh ?? server.descriptionZh ?? server.description;
  if (!content) return null;

  return (
    <section className="rounded-xl ring-1 ring-border/40 bg-card p-6 shadow-sm">
      <h2 className="mb-3 text-lg font-semibold">
        什么是 {server.nameZh ?? server.name}？
      </h2>
      <div className="prose prose-sm max-w-none text-foreground/85">
        {content.split("\n").map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    </section>
  );
}

export function McpHowToUse({ server }: McpContentProps) {
  const guide = getMcpInstallGuide(server);
  if (!guide) return null;

  return (
    <section
      id={MCP_INSTALL_SECTION_ID}
      className="scroll-mt-24 rounded-xl ring-1 ring-border/40 bg-card p-6 shadow-sm"
    >
      <h2 className="mb-3 text-lg font-semibold">
        如何使用 {server.nameZh ?? server.name}
      </h2>
      {server.slug === "filesystem" ? (
        <FilesystemGuide />
      ) : guide.spec ? (
        <McpInstallTabs slug={server.slug} spec={guide.spec} />
      ) : (
        <McpRawInstall server={server} />
      )}
    </section>
  );
}

/** Fallback for install data we cannot normalize: show it as-is. */
function McpRawInstall({ server }: McpContentProps) {
  return (
    <>
      {server.installCommand && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">
            安装命令
          </h3>
          <div className="flex items-center gap-2 rounded-md ring-1 ring-border bg-muted/50 px-3 py-2.5 font-mono text-sm">
            <code className="min-w-0 flex-1 truncate text-muted-foreground">
              {server.installCommand}
            </code>
            <CopyButton text={server.installCommand} />
          </div>
        </div>
      )}
      {server.installConfig && (
        <div className={server.installCommand ? "mt-4 space-y-2" : "space-y-2"}>
          <h3 className="text-sm font-medium text-muted-foreground">
            配置示例
          </h3>
          <pre className="overflow-x-auto rounded-md ring-1 ring-border bg-muted/50 p-3 text-xs">
            <code>{JSON.stringify(server.installConfig, null, 2)}</code>
          </pre>
        </div>
      )}
    </>
  );
}

export function McpToolsList({ server }: McpContentProps) {
  if (server.tools && server.tools.length > 0) {
    return (
      <section className="rounded-xl ring-1 ring-border/40 bg-card p-6 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold">
          核心功能 ({server.tools.length} 个工具)
        </h2>
        <div className="space-y-3">
          {server.tools.map((tool) => (
            <div
              key={tool.name}
              className="rounded-md bg-muted/30 ring-1 ring-inset ring-border/40 px-4 py-3"
            >
              <code className="text-sm font-semibold text-primary">
                {tool.name}
              </code>
              {tool.description && (
                <p className="mt-1 text-sm text-foreground/75">
                  {tool.description}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (server.toolsCount > 0) {
    return (
      <section className="rounded-xl ring-1 ring-border/40 bg-card p-6 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold">核心功能</h2>
        <p className="text-sm text-foreground/85">
          该 MCP Server 提供{" "}
          <span className="font-semibold">{server.toolsCount}</span> 个工具。
          {server.githubUrl && (
            <>
              查看{" "}
              <a
                href={server.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                GitHub 仓库
              </a>{" "}
              了解详细工具列表。
            </>
          )}
        </p>
      </section>
    );
  }

  return null;
}
