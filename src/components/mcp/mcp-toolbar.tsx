"use client";

import { useTransition } from "react";
import { useQueryState } from "nuqs";
import { Search, X, ArrowUpDown, Award } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { mcpSearchParams } from "@/lib/mcp-search-params";
import { ScrollFade } from "@/components/shared/scroll-fade";
import { cn } from "@/lib/utils";

const LABELS = {
  zh: {
    searchPlaceholder: "搜索 MCP Server...",
    searchLabel: "搜索 MCP Server",
    clearLabel: "清空搜索",
    sortLabel: "排序方式",
    sortStars: "Stars 排序",
    sortLatest: "最新优先",
    editorsPick: "编辑精选",
    all: "全部",
    found: (count: number) => `找到 ${count} 个 MCP Server`,
    total: (count: number) => `共 ${count} 个 MCP Server`,
  },
  en: {
    searchPlaceholder: "Search MCP servers...",
    searchLabel: "Search MCP servers",
    clearLabel: "Clear search",
    sortLabel: "Sort by",
    sortStars: "Stars",
    sortLatest: "Latest",
    editorsPick: "Editor's Pick",
    all: "All",
    found: (count: number) =>
      `Found ${count} MCP ${count === 1 ? "server" : "servers"}`,
    total: (count: number) =>
      `${count} MCP ${count === 1 ? "server" : "servers"} in total`,
  },
};

interface MCPToolbarProps {
  /** Raw category values from the data layer, shown and filtered as is. */
  categories: string[];
  totalCount: number;
  /** Route prefix of the list page; sets the copy language. Chinese by default. */
  basePath?: "/mcp" | "/en/mcp";
}

export function MCPToolbar({
  categories,
  totalCount,
  basePath = "/mcp",
}: MCPToolbarProps) {
  const labels = LABELS[basePath === "/en/mcp" ? "en" : "zh"];
  const [isPending, startTransition] = useTransition();

  const [q, setQ] = useQueryState(
    "q",
    mcpSearchParams.q.withOptions({
      shallow: false,
      throttleMs: 300,
      startTransition,
    }),
  );

  const [category, setCategory] = useQueryState(
    "category",
    mcpSearchParams.category.withOptions({
      shallow: false,
      startTransition,
    }),
  );

  const [sort, setSort] = useQueryState(
    "sort",
    mcpSearchParams.sort.withOptions({
      shallow: false,
      startTransition,
    }),
  );

  const [tier, setTier] = useQueryState(
    "tier",
    mcpSearchParams.tier.withOptions({
      shallow: false,
      startTransition,
    }),
  );

  const [, setPage] = useQueryState(
    "page",
    mcpSearchParams.page.withOptions({
      shallow: false,
      startTransition,
    }),
  );

  function handleSearch(value: string) {
    setQ(value || null);
    setPage(1);
  }

  function handleCategory(cat: string) {
    setCategory(cat === category ? null : cat || null);
    setPage(1);
  }

  function handleSort(value: string) {
    setSort(value === "stars" ? null : value);
    setPage(1);
  }

  function handleTier() {
    setTier(tier === "S" ? null : "S");
    setPage(1);
  }

  function handleClear() {
    setQ(null);
    setPage(1);
  }

  return (
    <div className="space-y-4">
      {/* Search + sort */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={labels.searchLabel}
            placeholder={labels.searchPlaceholder}
            value={q}
            onChange={(e) => handleSearch(e.target.value)}
            className="h-10 pl-9 pr-9"
          />
          {q && (
            <button
              aria-label={labels.clearLabel}
              onClick={handleClear}
              className="absolute right-1 top-1/2 -translate-y-1/2 p-2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <Select value={sort || "stars"} onValueChange={handleSort}>
          <SelectTrigger
            aria-label={labels.sortLabel}
            className="h-10 w-full sm:w-[120px]"
          >
            <ArrowUpDown className="mr-1 size-3.5" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="stars">{labels.sortStars}</SelectItem>
            <SelectItem value="latest">{labels.sortLatest}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Category filters */}
      <ScrollFade>
        <Button
          variant={tier === "S" ? "default" : "outline"}
          aria-pressed={tier === "S"}
          size="sm"
          onClick={handleTier}
          className={cn(
            "shrink-0",
            tier === "S" &&
              "border-amber-200 bg-amber-100 text-amber-800 hover:bg-amber-200 dark:border-amber-800 dark:bg-amber-900/30 dark:text-amber-400 dark:hover:bg-amber-900/50",
          )}
        >
          <Award className="mr-1 size-3.5" />
          {labels.editorsPick}
        </Button>
        <Button
          variant={!category && tier !== "S" ? "default" : "outline"}
          aria-pressed={!category && tier !== "S"}
          size="sm"
          onClick={() => handleCategory("")}
          className="shrink-0"
        >
          {labels.all}
        </Button>
        {categories.map((cat) => (
          <Button
            key={cat}
            variant={cat === category ? "default" : "outline"}
            aria-pressed={cat === category}
            size="sm"
            onClick={() => handleCategory(cat)}
            className="shrink-0"
          >
            {cat}
          </Button>
        ))}
      </ScrollFade>

      {/* Results count */}
      <p
        className={cn(
          "text-sm text-muted-foreground transition-opacity",
          isPending && "opacity-50",
        )}
      >
        {q || category ? labels.found(totalCount) : labels.total(totalCount)}
      </p>
    </div>
  );
}
