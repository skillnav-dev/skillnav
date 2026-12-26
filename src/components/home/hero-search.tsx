"use client";

import { FILE_GUIDE, isFileTask } from "@/lib/filesystem-guide";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

const SCOPES = [
  { value: "skills", label: "Skills", path: "/skills" },
  { value: "mcp", label: "MCP", path: "/mcp" },
  { value: "articles", label: "文章", path: "/articles" },
] as const;

type Scope = (typeof SCOPES)[number]["value"];

export function HeroSearch() {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<Scope>("skills");
  const router = useRouter();

  const current = SCOPES.find((s) => s.value === scope) ?? SCOPES[0];

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    if (scope !== "articles" && isFileTask(q)) {
      router.push(FILE_GUIDE);
      return;
    }
    router.push(`${current.path}?q=${encodeURIComponent(q)}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className="mx-auto flex h-11 w-full max-w-lg items-stretch rounded-md border border-input bg-transparent shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 dark:bg-input/30"
    >
      <div className="relative flex shrink-0 items-center border-r border-input">
        <label htmlFor="hero-search-scope" className="sr-only">
          搜索范围
        </label>
        <select
          id="hero-search-scope"
          value={scope}
          onChange={(e) => setScope(e.target.value as Scope)}
          className="h-full cursor-pointer appearance-none rounded-l-md bg-transparent pl-3 pr-7 text-sm font-medium text-foreground outline-none focus-visible:bg-accent dark:[color-scheme:dark]"
        >
          {SCOPES.map((s) => (
            <option key={s.value} value={s.value} className="bg-background text-foreground">
              {s.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-2 size-4 text-muted-foreground"
        />
      </div>
      <Input
        type="search"
        aria-label={`搜索${current.label}`}
        placeholder={`搜索 ${current.label}...`}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="h-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-3 shadow-none focus-visible:ring-0 dark:bg-transparent"
      />
      <button
        type="submit"
        aria-label="搜索"
        className="flex w-11 shrink-0 items-center justify-center rounded-r-md text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:text-foreground"
      >
        <Search className="size-4" aria-hidden="true" />
      </button>
    </form>
  );
}
