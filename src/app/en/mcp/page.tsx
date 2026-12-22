import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import { SectionHeader } from "@/components/shared/section-header";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { siteConfig } from "@/lib/constants";
import { mcpParamsCache, MCP_PAGE_SIZE } from "@/lib/mcp-search-params";
import { getMcpServersWithCount, getMcpCategories } from "@/lib/data";
import { MCPToolbar } from "@/components/mcp/mcp-toolbar";
import { MCPGrid } from "@/components/mcp/mcp-grid";
import { MCPGridSkeleton } from "@/components/mcp/mcp-grid-skeleton";

export const metadata: Metadata = {
  title: "MCP Servers Directory",
  description:
    "Curated collection of high-quality MCP (Model Context Protocol) servers. Connect AI agents to filesystems, databases, APIs, and more.",
  alternates: {
    canonical: `${siteConfig.url}/en/mcp`,
    languages: {
      "zh-CN": `${siteConfig.url}/mcp`,
      en: `${siteConfig.url}/en/mcp`,
    },
  },
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function EnMCPPage({ searchParams }: PageProps) {
  const { q, category, sort, tier, page: rawPage } =
    await mcpParamsCache.parse(searchParams);
  const page = Math.max(1, rawPage);
  const offset = (page - 1) * MCP_PAGE_SIZE;

  const filters = new URLSearchParams();
  for (const [key, value] of Object.entries({ q, category, sort, tier })) {
    if (value) filters.set(key, value);
  }
  const firstPage = filters.size ? `/en/mcp?${filters}` : "/en/mcp";

  // Beyond safe integers the row range is no longer exact, so never query it.
  if (!Number.isSafeInteger(offset + MCP_PAGE_SIZE - 1)) redirect(firstPage);

  const [categories, result] = await Promise.all([
    getMcpCategories(),
    getMcpServersWithCount({
      limit: MCP_PAGE_SIZE,
      offset,
      category,
      search: q,
      sort,
      tier,
    }),
  ]);

  if (page > 1 && !result.servers.length) redirect(firstPage);

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "Home", href: "/en" },
          { name: "MCP Servers", href: "/en/mcp" },
        ]}
      />
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <SectionHeader
          as="h1"
          title="MCP Servers Directory"
          description="Curated Model Context Protocol servers — connect AI agents to external tools and data sources"
        />
        <div className="mt-6">
          <MCPToolbar
            categories={categories}
            totalCount={result.total}
            basePath="/en/mcp"
          />
        </div>
        <Suspense fallback={<MCPGridSkeleton />}>
          <MCPGrid
            result={result}
            q={q}
            category={category}
            sort={sort}
            tier={tier}
            page={page}
            basePath="/en/mcp"
          />
        </Suspense>
      </div>
    </>
  );
}
