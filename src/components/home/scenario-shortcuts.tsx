import Link from "next/link";
import {
  Database,
  FolderOpen,
  Search,
  Code,
  Bot,
  BookOpen,
  Newspaper,
  Globe,
} from "lucide-react";

const SCENARIOS = [
  {
    label: "让 AI 操作数据库",
    description: "PostgreSQL · SQLite · Supabase",
    href: "/mcp?category=数据与存储",
    icon: Database,
  },
  {
    label: "让 AI 读写文件",
    description: "本地文件夹 · 配置与验证",
    href: "/mcp/filesystem#install",
    icon: FolderOpen,
  },
  {
    label: "让 AI 搜索互联网",
    description: "搜索引擎与网页检索",
    href: "/mcp?category=搜索与获取",
    icon: Search,
  },
  {
    label: "让 AI 操作浏览器",
    description: "Puppeteer · Playwright · Browserbase",
    href: "/mcp?q=browser",
    icon: Globe,
  },
  {
    label: "给 Claude Code 加技能",
    description: "官方与高星仓库精选",
    href: "/skills",
    icon: Code,
  },
  {
    label: "构建 AI Agent",
    description: "LangChain · CrewAI · Agent SDK",
    href: "/mcp?category=AI 与智能体",
    icon: Bot,
  },
  {
    label: "了解 AI Agent 基础",
    description: "MCP · RAG · Agent · Tool Use",
    href: "/learn",
    icon: BookOpen,
  },
  {
    label: "往期工具周刊",
    description: "按期浏览编辑精选",
    href: "/weekly",
    icon: Newspaper,
  },
] as const;

export function ScenarioShortcuts() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <p className="mb-4 text-center text-sm font-medium text-muted-foreground">
        更多使用场景
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {SCENARIOS.map(({ label, description, href, icon: Icon }) => (
          <Link
            key={label}
            href={href}
            className="group flex items-start gap-3 rounded-xl ring-1 ring-border/40 p-3 transition-all hover:ring-primary/40 hover:bg-muted/30 hover:shadow-sm"
          >
            <div className="hidden size-9 sm:flex shrink-0 items-center justify-center rounded-lg bg-primary/10 transition-colors group-hover:bg-primary/20">
              <Icon className="size-4.5 text-primary" />
            </div>
            <div className="min-w-0 wrap-anywhere">
              <p className="text-sm font-medium leading-tight group-hover:text-primary">
                {label}
              </p>
              <p className="mt-0.5 text-xs leading-tight text-muted-foreground">
                {description}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
