import Link from "next/link";
import { getCatalogModel } from "@/data/model-catalog";
import { formatUsd } from "@/components/models/model-detail/model-text";
import { findModelMentions } from "@/lib/model-mentions";

/** "文中提到的模型" cards at the end of an article; only for models named in its title. */
export function ArticleModelMentions({ title }: { title: string }) {
  const models = findModelMentions(title)
    .map((slug) => getCatalogModel(slug))
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .slice(0, 4);
  if (models.length === 0) return null;

  return (
    <section className="mt-10 space-y-3">
      <h2 className="text-base font-semibold text-foreground">文中提到的模型</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {models.map((m) => (
          <Link
            key={m.slug}
            href={`/models/${m.slug}`}
            className="space-y-1 rounded-lg border border-border/60 px-4 py-3 transition-colors hover:bg-muted/30"
          >
            <div className="font-medium text-foreground">{m.name}</div>
            <div className="text-xs text-muted-foreground">
              {m.organization}
              {m.leaderboard?.rank ? ` · 综合榜第 ${m.leaderboard.rank}` : ""}
              {m.pricing && !m.pricing.isFree
                ? ` · 输入 ${formatUsd(m.pricing.prompt)} / 输出 ${formatUsd(m.pricing.completion)}（每百万 token）`
                : ""}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
