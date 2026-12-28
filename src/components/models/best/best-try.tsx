import Link from "next/link";
import { getModelFreeTier, type BestRow } from "@/data/model-best-ranking";
import { AffiliateBadge, OutboundLink } from "../model-detail/outbound-link";

interface TryLink {
  row: BestRow;
  label: string;
  href: string;
  provider: string;
  isAffiliate: boolean;
}

// Free quota first (may be a referral link), then the official price page, then OpenRouter.
function tryLink(row: BestRow): TryLink | null {
  const free = row.model.requestUsd ? null : getModelFreeTier(row.model);
  if (free) {
    return {
      row,
      label: `${free.provider} 核对平台额度与适用型号`,
      href: free.url,
      provider: row.model.providerSlug,
      isAffiliate: Boolean(free.isAffiliate),
    };
  }
  if (row.model.officialPricingUrl) {
    return {
      row,
      label: `${row.model.organization} 官方 API`,
      href: row.model.officialPricingUrl,
      provider: row.model.providerSlug,
      isAffiliate: false,
    };
  }
  if (row.model.openrouterUrl) {
    return { row, label: "OpenRouter", href: row.model.openrouterUrl, provider: "openrouter", isAffiliate: false };
  }
  return null;
}

export function BestTry({ rows, jobSlug }: { rows: BestRow[]; jobSlug: string }) {
  const links = rows.slice(0, 3).map(tryLink).filter((l): l is TryLink => l !== null);
  if (links.length === 0) return null;
  const hasAffiliate = links.some((l) => l.isAffiliate);

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">去试用</h2>
      <ul className="divide-y divide-border/40 rounded-lg border border-border/60 text-sm">
        {links.map((l) => (
          <li key={l.row.model.slug} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span className="flex items-center gap-1.5 text-foreground">
              {l.row.model.name}
              {l.isAffiliate && <AffiliateBadge />}
            </span>
            <OutboundLink
              href={l.href}
              source={`best_${jobSlug}`}
              provider={l.provider}
              item={l.row.model.slug}
              isAffiliate={l.isAffiliate}
            >
              {l.label}
            </OutboundLink>
          </li>
        ))}
      </ul>
      {hasAffiliate && (
        <p className="text-xs text-muted-foreground">
          标「广告」的是推广链接，打开的是平台官方页面，你通过它开通我们可能拿到返佣，排名不受影响。
          <Link href="/about/affiliate" className="pl-1 text-foreground underline-offset-4 hover:underline">
            推广链接说明
          </Link>
        </p>
      )}
    </section>
  );
}
