import Link from "next/link";
import type { MentionArticle } from "@/lib/model-mentions";

/** "相关资讯" on a model page: newest articles whose title names the model. */
export function ModelArticles({ modelName, articles }: { modelName: string; articles: MentionArticle[] }) {
  if (articles.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">相关资讯</h2>
      <ul className="divide-y divide-border/40 rounded-lg border border-border/60 text-sm">
        {articles.map((a) => (
          <li key={a.slug} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <Link prefetch={false} href={`/articles/${a.slug}`} className="text-foreground underline-offset-4 hover:underline">
              {a.title}
            </Link>
            {a.publishedAt && (
              <span className="font-mono text-xs tabular-nums text-muted-foreground">{a.publishedAt.slice(0, 10)}</span>
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">标题里提到 {modelName} 的文章，按发布时间倒序。</p>
    </section>
  );
}
