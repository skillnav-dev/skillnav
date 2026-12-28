import Link from "next/link";
import type { ModelComparePair } from "@/data/model-compare";

/** "常见对比" block on /models/[slug]: links to this model's pair pages. */
export function ModelCompareLinks({ modelSlug, pairs }: { modelSlug: string; pairs: ModelComparePair[] }) {
  if (pairs.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">常见对比</h2>
      <ul className="flex flex-wrap gap-2">
        {pairs.map((p) => {
          const other = p.a.slug === modelSlug ? p.b : p.a;
          return (
            <li key={p.slug}>
              <Link
                prefetch={false}
                href={`/models/compare/${p.slug}`}
                className="inline-block rounded-md border border-border/60 px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-muted/30"
              >
                对比 {other.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
