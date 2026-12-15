import type { McpServer } from "@/data/types";
import { McpTroubleshooting } from "@/components/mcp/mcp-troubleshooting";
import { getTroubleshootingItems } from "@/data/mcp-troubleshooting";
import {
  getMcpInstallGuide,
  MCP_INSTALL_SECTION_ID,
} from "@/components/mcp/mcp-content-sections";

interface McpFaqProps {
  server: McpServer;
}

export function McpFaq({ server }: McpFaqProps) {
  const displayName = server.nameZh ?? server.name;
  const installGuide = getMcpInstallGuide(server);
  const troubleshooting = getTroubleshootingItems(installGuide?.spec ?? null);

  return (
    <section className="rounded-xl ring-1 ring-border/40 bg-card p-6 shadow-sm">
      <h2 className="mb-4 text-lg font-semibold">常见问题</h2>
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold">{displayName} 是什么？</h3>
          <p className="mt-1 text-sm text-foreground/85">
            {server.descriptionZh ??
              server.description ??
              `${server.name} 是一个 MCP Server。`}
          </p>
        </div>
        {installGuide && (
          <div>
            <h3 className="text-sm font-semibold">如何安装 {displayName}？</h3>
            <p className="mt-1 text-sm text-foreground/85">
              {installGuide.answer}
              <a
                href={`#${MCP_INSTALL_SECTION_ID}`}
                className="ml-1 text-primary hover:underline"
              >
                跳到安装说明
              </a>
            </p>
          </div>
        )}
        {server.tools && server.tools.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold">
              {displayName} 提供哪些工具？
            </h3>
            <p className="mt-1 text-sm text-foreground/85">
              提供 {server.tools.length} 个工具，包括{" "}
              {server.tools
                .slice(0, 3)
                .map((t) => t.name)
                .join("、")}
              {server.tools.length > 3 ? " 等" : ""}。
            </p>
          </div>
        )}
        <McpTroubleshooting items={troubleshooting} />
      </div>
    </section>
  );
}
