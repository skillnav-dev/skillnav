"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { navItems } from "@/lib/constants";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const main = new Map([
  ["/daily", "AI 日报"], ["/models", "选模型"], ["/skills", "Skills"],
  ["/mcp", "MCP"], ["/articles", "资讯"], ["/showcase", "作品集"],
]);

export function NavLinks() {
  const pathname = usePathname();
  const active = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const more = navItems.filter(item => !main.has(item.href));
  return (
    <nav aria-label="主导航" className="hidden items-center gap-1 lg:flex">
      {[...main].map(([href, title]) => (
        <Link prefetch={false} key={href} href={href} aria-current={active(href) ? "page" : undefined}
          className="rounded-md px-3 py-2 text-sm whitespace-nowrap text-muted-foreground hover:bg-muted hover:text-foreground aria-current:font-semibold aria-current:text-foreground">
          {title}
        </Link>
      ))}
      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-1 rounded-md px-3 py-2 text-sm hover:bg-muted">
          更多 <ChevronDown className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-44">
          {more.map(item => <DropdownMenuItem asChild key={item.href}>
            <Link prefetch={false} href={item.href} aria-current={active(item.href) ? "page" : undefined}>{item.title}</Link>
          </DropdownMenuItem>)}
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}
