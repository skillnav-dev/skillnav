"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { trackEvent } from "@/lib/track";
import type { OwnedProduct } from "@/data/owned-products";

interface OwnedProductCardProps {
  product: OwnedProduct;
  /** Page slot, reported with owned_outbound_click, e.g. "models_free" */
  source: string;
}

/**
 * Card for a product run by SkillNav's own operator (see owned-products.ts).
 * Labeled "自营", never mixed into ranked lists, and only rendered by pages
 * when isOwnedProductLive() is true.
 */
export function OwnedProductCard({ product, source }: OwnedProductCardProps) {
  return (
    <aside className="rounded-xl bg-card p-5 shadow-sm ring-1 ring-border/40">
      <div className="flex items-center gap-1.5">
        <h2 className="text-sm font-semibold text-foreground">{product.name}</h2>
        <span className="rounded bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-normal text-sky-700 dark:text-sky-400">
          自营
        </span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{product.tagline}</p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {product.points.map((point) => (
          <li key={point} className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">
            {point}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <a
          href={product.url}
          target="_blank"
          rel="noopener"
          onClick={() =>
            trackEvent("owned_outbound_click", {
              tab: source,
              provider: product.id,
              model_or_item: "owned_card",
              is_affiliate: false,
            })
          }
          className="inline-flex items-center gap-1 text-sm font-medium text-foreground underline-offset-4 hover:underline"
        >
          {product.cta}
          <ExternalLink className="size-3" />
        </a>
        <span className="text-[11px] text-muted-foreground">
          SkillNav 运营方自营，不参与本页排序 ·{" "}
          <Link href="/about/affiliate" className="underline-offset-4 hover:underline">
            说明
          </Link>
        </span>
      </div>
    </aside>
  );
}
