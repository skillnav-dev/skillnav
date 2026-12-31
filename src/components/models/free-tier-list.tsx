"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useReviewedQuotas } from "./use-reviewed-quotas";
import type { FreeTokenItem } from "@/data/free-tokens";
import { AffiliateBadge, OutboundLink } from "@/components/models/model-detail/outbound-link";

type Region = "全部" | FreeTokenItem["region"];

const REGIONS: { key: Region; label: string }[] = [
  { key: "全部", label: "全部" },
  { key: "国内", label: "国内直连" },
  { key: "海外", label: "海外" },
  { key: "全球", label: "全球" },
];

const REGION_ORDER: FreeTokenItem["region"][] = ["国内", "海外", "全球"];

interface FreeTierListProps {
  items: FreeTokenItem[];
  /** free-token id → /models/providers/[slug] */
  providerPages: Record<string, string>;
}

// Editorial picks: chosen on quota terms only (permanent, no card, broad models), not on affiliate status
const PICKS: { id: string; why: string }[] = [
  {
    id: "z-ai-zhipu-ai",
    why: "先确认 GLM-4.7-Flash 的可用状态和计费，其他版本条件不同。",
  },
  {
    id: "google-gemini",
    why: "Gemini Flash 系列按频率限流免费用；代价是免费层输入会被 Google 用来改进产品，别传敏感数据。",
  },
  {
    id: "openrouter",
    why: "一个 Key 调多家开源模型的 :free 版本，适合先横向试一圈再决定付费给谁。",
  },
];

export function FreeTierPicks({ items: initialItems }: { items: FreeTokenItem[] }) {
  const items = useReviewedQuotas(initialItems);
  const byId = new Map(items.map((item) => [item.id, item]));
  const picks = PICKS.map((p) => ({ ...p, item: byId.get(p.id) })).filter((p) => p.item && !p.item.needsReview);
  if (!picks.length) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">可以先看的平台</h2>
      <ol className="space-y-2 text-sm">
        {picks.map(({ id, why, item }, i) => (
          <li key={id} className="rounded-lg border border-border/60 px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5 font-medium text-foreground">
              {i + 1}. {item!.provider}
              <span className="text-xs font-normal text-muted-foreground">{item!.quotaAmount}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{why}</p>
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted-foreground">
        推荐只看额度条件和适用模型，和是否有推广链接无关。
      </p>
    </section>
  );
}

export function FreeTierList({ items: initialItems, providerPages }: FreeTierListProps) {
  const items = useReviewedQuotas(initialItems);
  const [region, setRegion] = useState<Region>("全部");
  const [tag, setTag] = useState<string | null>(null);

  // Tags that appear on at least two rows are worth a filter chip
  const tagChips = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) {
      for (const t of item.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return [...counts.entries()]
      .filter(([, n]) => n >= 2)
      .sort((a, b) => b[1] - a[1])
      .map(([t, n]) => ({ tag: t, count: n }));
  }, [items]);

  const filtered = items.filter(
    (item) => (region === "全部" || item.region === region) && (!tag || item.tags.includes(tag)),
  );

  const groups = REGION_ORDER.map((r) => ({
    region: r,
    rows: filtered.filter((item) => item.region === r),
  })).filter((g) => g.rows.length > 0);

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {REGIONS.filter(({key}) => key === "全部" || items.some(item => item.region === key)).map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRegion(r.key)}
              className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                region === r.key
                  ? "bg-accent font-medium text-foreground"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {tagChips.map(({ tag: t, count }) => (
            <button
              key={t}
              type="button"
              onClick={() => setTag(tag === t ? null : t)}
              className={`rounded border px-1.5 py-0.5 text-[11px] transition-colors ${
                tag === t
                  ? "border-foreground/40 bg-accent text-foreground"
                  : "border-border/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              {t} · {count}
            </button>
          ))}
        </div>
      </div>

      {groups.length === 0 && (
        <p className="text-sm text-muted-foreground">没有符合这个筛选的平台，换个条件试试。</p>
      )}

      {groups.map((group) => (
        <section key={group.region} className="space-y-2">
          <h3 className="text-sm font-semibold text-foreground">
            {group.region}（{group.rows.length}）
          </h3>
          <ul className="divide-y divide-border/40 rounded-lg border border-border/60">
            {group.rows.map((item) => (
              <li key={item.id} data-quota-id={item.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-foreground">
                    {providerPages[item.id] ? (
                      <Link prefetch={false} href={providerPages[item.id]} className="underline-offset-4 hover:underline">
                        {item.provider}
                      </Link>
                    ) : (
                      item.provider
                    )}
                    {item.isAffiliate && <AffiliateBadge />}
                    <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {item.quotaAmount}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-foreground/90">{item.models}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{item.quota}</p>
                  <div className="flex flex-wrap items-center gap-1 pt-0.5 text-[10px] text-muted-foreground">
                    {item.tags.map((t) => (
                      <span key={t} className="rounded border border-border/60 bg-muted/40 px-1.5 py-0.5">
                        {t}
                      </span>
                    ))}
                    <span className="pl-1">
                      核对于 <span className="font-mono tabular-nums">{item.lastVerified}</span>
                      {item.dataSource && ` · 数据：${item.dataSource}`}
                      {item.officialUrl && (
                        <>
                          {" · "}
                          <a
                            href={item.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline underline-offset-2 hover:text-foreground"
                          >
                            官方页
                          </a>
                        </>
                      )}
                    </span>
                  </div>
                </div>
                <OutboundLink
                  href={item.url}
                  source="free_page"
                  provider={item.provider}
                  item={item.id}
                  isAffiliate={item.isAffiliate}
                  className="inline-flex shrink-0 items-center gap-1 self-start rounded-md border border-border/60 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/40"
                >
                  去领
                </OutboundLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
