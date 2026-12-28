import Link from "next/link";
import type { CatalogModel } from "@/data/model-catalog";
import { formatUsd } from "./model-text";

function ModelLinkList({ title, models }: { title: string; models: CatalogModel[] }) {
  if (models.length === 0) return null;
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      <ul className="divide-y divide-border/40 rounded-lg border border-border/60 text-sm">
        {models.map((m) => (
          <li key={m.slug}>
            <Link
              prefetch={false}
              href={`/models/${m.slug}`}
              className="flex items-baseline justify-between gap-2 px-3 py-2 transition-colors hover:bg-muted/20"
            >
              <span className="text-foreground">{m.name}</span>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {m.leaderboard?.rank ? `#${m.leaderboard.rank} · ` : ""}
                {m.pricing ? `${formatUsd(m.pricing.prompt)} / ${formatUsd(m.pricing.completion)}` : "—"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Same-maker models plus the models ranked right around this one. */
export function ModelRelated({
  model,
  catalog,
}: {
  model: CatalogModel;
  catalog: CatalogModel[];
}) {
  const sameMaker = catalog
    .filter((m) => m.providerSlug === model.providerSlug && m.slug !== model.slug)
    .slice(0, 8);

  const rank = model.leaderboard?.rank;
  const neighbours = rank
    ? catalog
        .filter((m) => m.leaderboard?.rank && m.slug !== model.slug && m.providerSlug !== model.providerSlug)
        .sort((a, b) => Math.abs(a.leaderboard!.rank! - rank) - Math.abs(b.leaderboard!.rank! - rank))
        .slice(0, 6)
        .sort((a, b) => a.leaderboard!.rank! - b.leaderboard!.rank!)
    : [];

  if (sameMaker.length === 0 && neighbours.length === 0) return null;

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">相关模型</h2>
      <p className="text-xs text-muted-foreground">价格为每百万 token 输入 / 输出（美元）。</p>
      <div className="grid gap-4 md:grid-cols-2">
        <ModelLinkList title={`${model.organization} 的其它模型`} models={sameMaker} />
        <ModelLinkList title="综合榜排名相近的模型" models={neighbours} />
      </div>
    </section>
  );
}
