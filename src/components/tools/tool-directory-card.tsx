import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TrackedOutboundLink } from "@/components/shared/tracked-outbound-link";
import type { DirectoryTool } from "@/data/tool-directory";

const HOST_LABEL: Record<DirectoryTool["host"], string | null> = {
  site: null,
  tools: "tools.skillnav.dev",
  hub: "hub.skillnav.dev",
};

export function ToolDirectoryCard({ tool }: { tool: DirectoryTool }) {
  const hostLabel = HOST_LABEL[tool.host];
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-foreground group-hover:text-primary">{tool.name}</h3>
        <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{tool.summary}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {tool.useCases.map((u) => (
          <Badge key={u} variant="secondary" className="font-normal">
            {u}
          </Badge>
        ))}
      </div>
      {hostLabel && <p className="mt-3 font-mono text-xs text-muted-foreground">{hostLabel}</p>}
    </>
  );
  const className =
    "group block h-full rounded-xl border border-border/60 bg-card p-5 transition-colors hover:border-primary/40";

  if (tool.host === "site") {
    return (
      <Link href={tool.href} className={className}>
        {body}
      </Link>
    );
  }
  return (
    <TrackedOutboundLink href={tool.href} event="tool_outbound_click" source="tools_index" item={tool.slug} className={className}>
      {body}
    </TrackedOutboundLink>
  );
}
