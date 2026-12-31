import { Search } from "lucide-react";
import Link from "next/link";
import { siteConfig } from "@/lib/constants";
import { ThemeToggle } from "./theme-toggle";
import { MobileNav } from "./mobile-nav";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-lg">
      <div className="mx-auto flex h-14 max-w-6xl items-center px-4 sm:px-6">
        <MobileNav />
        <Link prefetch={false} href="/" className="mr-2 sm:mr-6 flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-lg bg-primary">
            <span className="text-sm font-bold text-primary-foreground">S</span>
          </div>
          <span className="text-lg font-bold tracking-tight">
            {siteConfig.name}
          </span>
        </Link>
        <NavLinks />
        <div className="ml-auto flex items-center gap-2">
          <Link prefetch={false} href="/search" aria-label="任务搜索" className="inline-flex min-h-10 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border bg-background px-3 text-sm font-medium hover:bg-muted">
            <Search className="size-4" /><span><span className="max-[360px]:hidden">任务</span>搜索</span>
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
