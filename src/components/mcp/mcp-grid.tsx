import { MCPCard } from "@/components/mcp/mcp-card";
import type { getMcpServersWithCount } from "@/lib/data";
import { MCP_PAGE_SIZE } from "@/lib/mcp-search-params";
import { SearchX } from "lucide-react";
import Link from "next/link";

const LABELS = {
  zh: {
    emptyTitle: "未找到匹配的 MCP Server",
    emptyHint: "试试其他关键词或浏览全部 MCP Server",
    previous: "上一页",
    next: "下一页",
  },
  en: {
    emptyTitle: "No matching MCP servers found",
    emptyHint: "Try different keywords or browse all MCP servers",
    previous: "Previous",
    next: "Next",
  },
};

interface MCPGridProps {
  result: Awaited<ReturnType<typeof getMcpServersWithCount>>;
  q: string;
  category: string;
  sort: string;
  tier: string;
  page: number;
  /** Route prefix of the card detail links; also sets the copy language. Chinese by default. */
  basePath?: "/mcp" | "/en/mcp";
}

export function MCPGrid({
  result,
  q,
  category,
  sort,
  tier,
  page,
  basePath = "/mcp",
}: MCPGridProps) {
  const labels = LABELS[basePath === "/en/mcp" ? "en" : "zh"];
  const { servers, total } = result;
  const totalPages = Math.ceil(total / MCP_PAGE_SIZE);

  if (servers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <SearchX className="mb-4 size-10 text-muted-foreground/50" />
        <h3 className="text-base font-semibold text-foreground">{labels.emptyTitle}</h3>
        <p className="mt-2 max-w-[40ch] text-sm text-muted-foreground">
          {labels.emptyHint}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {servers.map((server) => (
          <MCPCard key={server.slug} server={server} basePath={basePath} />
        ))}
      </div>
      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {page > 1 && (
            <Link
              href={{
                query: {
                  q: q || undefined,
                  category: category || undefined,
                  sort: sort || undefined,
                  tier: tier || undefined,
                  page: page - 1 > 1 ? page - 1 : undefined,
                },
              }}
              className="inline-flex h-9 items-center justify-center rounded-md ring-1 ring-border bg-background px-4 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              {labels.previous}
            </Link>
          )}
          <span className="inline-flex h-9 items-center px-3 text-sm text-muted-foreground">
            {page} / {totalPages}
          </span>
          {page < totalPages && (
            <Link
              href={{
                query: {
                  q: q || undefined,
                  category: category || undefined,
                  sort: sort || undefined,
                  tier: tier || undefined,
                  page: page + 1,
                },
              }}
              className="inline-flex h-9 items-center justify-center rounded-md ring-1 ring-border bg-background px-4 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              {labels.next}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
