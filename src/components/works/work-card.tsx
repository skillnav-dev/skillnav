import { Github } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TrackedOutboundLink } from "@/components/shared/tracked-outbound-link";
import type { AuthorWork } from "@/data/works";

export function WorkCard({ work }: { work: AuthorWork }) {
  return (
    <article className="flex h-full flex-col rounded-xl border border-border/60 bg-card p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">{work.name}</h2>
        <span className="shrink-0 text-xs text-muted-foreground">{work.platform}</span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{work.tagline}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {work.points.map((p) => (
          <Badge key={p} variant="secondary" className="font-normal">
            {p}
          </Badge>
        ))}
      </div>
      <p className="mt-3 font-mono text-xs text-muted-foreground">{work.stack}</p>
      <div className="mt-auto flex flex-wrap gap-4 pt-4 text-sm">
        <TrackedOutboundLink
          href={work.repo}
          event="work_outbound_click"
          source="works_repo"
          item={work.slug}
          className="inline-flex items-center gap-1.5 text-foreground underline-offset-4 hover:underline"
        >
          <Github className="size-4" />
          源码
        </TrackedOutboundLink>
        {work.release && (
          <TrackedOutboundLink
            href={work.release}
            event="work_outbound_click"
            source="works_release"
            item={work.slug}
            className="text-foreground underline-offset-4 hover:underline"
          >
            下载发布版
          </TrackedOutboundLink>
        )}
      </div>
    </article>
  );
}
