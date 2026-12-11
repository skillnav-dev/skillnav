import Link from "next/link";
import { AffiliateBadge, OutboundLink } from "@/components/models/model-detail/outbound-link";
import { CODING_PLANS, getCodingPlanAffiliateUrl, type CodingPlanProduct } from "@/data/coding-plans";
import type { ToolAlternativeTarget } from "@/data/model-alternatives";
import { getModelProvider, getProviderFreeTier } from "@/data/model-providers";

function lowestPrice(plan: CodingPlanProduct): string | null {
  const priced = plan.tiers.filter((t) => t.monthly && t.monthly.amount > 0).map((t) => t.monthly!);
  if (priced.length === 0) return null;
  const min = priced.reduce((a, b) => (b.amount < a.amount ? b : a));
  return min.currency === "CNY" ? `¥${min.amount}/月起` : `$${min.amount}/月起`;
}

/** Hand-picked platforms or coding plans for a tool alternative page. */
export function AltToolList({ target }: { target: ToolAlternativeTarget }) {
  const items = target.items.flatMap((item) => {
    const provider = getModelProvider(item.providerSlug);
    if (!provider) return [];
    const plan = item.codingPlanId ? CODING_PLANS.find((p) => p.id === item.codingPlanId) : undefined;
    const freeTier = getProviderFreeTier(provider);
    const planAffiliate = plan ? getCodingPlanAffiliateUrl(plan) : null;
    const link = plan
      ? { href: planAffiliate ?? plan.officialUrl, label: "看套餐", isAffiliate: Boolean(planAffiliate), id: plan.id }
      : freeTier
        ? { href: freeTier.url, label: "去开通", isAffiliate: Boolean(freeTier.isAffiliate), id: freeTier.id }
        : { href: provider.consoleUrl, label: "去开通", isAffiliate: false, id: "console" };
    return [{ item, provider, plan, link }];
  });

  return (
    <ol className="divide-y divide-border/40 rounded-lg border border-border/60 text-sm">
      {items.map(({ item, provider, plan, link }, i) => (
        <li key={`${item.providerSlug}-${i}`} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-muted-foreground">{i + 1}</span>
              <span className="font-medium text-foreground">{plan?.name ?? provider.platform}</span>
              {plan && lowestPrice(plan) && (
                <span className="font-mono text-xs tabular-nums text-muted-foreground">{lowestPrice(plan)}</span>
              )}
            </div>
            <p className="text-muted-foreground">{item.note}</p>
            <Link
              href={`/models/providers/${provider.slug}`}
              className="text-xs text-foreground underline-offset-4 hover:underline"
            >
              {provider.shortName} API 价格 →
            </Link>
          </div>
          <span className="flex items-center gap-1.5">
            {link.isAffiliate && <AffiliateBadge />}
            <OutboundLink
              href={link.href}
              source={`alternatives_${target.slug}`}
              provider={provider.slug}
              item={link.id}
              isAffiliate={link.isAffiliate}
            >
              {link.label}
            </OutboundLink>
          </span>
        </li>
      ))}
    </ol>
  );
}
