import Link from "next/link";
import { TOPICS } from "@/data/topics";
import { cn } from "@/lib/utils";

/** Row of links to topic pages. Unknown slugs are skipped. */
export function TopicLinks({
  slugs,
  label = "相关专题：",
  className,
}: {
  /** Topics to show; omit for all of them. */
  slugs?: string[];
  label?: string;
  className?: string;
}) {
  const topics = slugs ? TOPICS.filter((t) => slugs.includes(t.slug)) : TOPICS;
  if (topics.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <span className="text-xs text-muted-foreground">{label}</span>
      {topics.map((t) => (
        <Link
          prefetch={false}
          key={t.slug}
          href={`/topics/${t.slug}`}
          className="rounded-md bg-muted/50 px-2 py-1 text-xs text-foreground hover:bg-muted"
        >
          {t.name}
        </Link>
      ))}
    </div>
  );
}
