import Link from "next/link";
import { AffiliateBadge, OutboundLink } from "@/components/models/model-detail/outbound-link";
import type { FreeTokenItem } from "@/data/free-tokens";
import type { ModelProvider } from "@/data/model-providers";

interface ProviderAccessProps {
  provider: ModelProvider;
  freeTier: FreeTokenItem | null;
}

/** "How to sign up" block on a provider price page: free tier or console, plus official pricing. */
export function ProviderAccess({ provider, freeTier }: ProviderAccessProps) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">怎么开通</h2>
      <ul className="divide-y divide-border/40 rounded-lg border border-border/60 text-sm">
        {freeTier ? (
          <li className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-foreground">
                {freeTier.provider}
                {freeTier.isAffiliate && <AffiliateBadge />}
                <span className="text-xs text-muted-foreground">{freeTier.quotaAmount}</span>
              </div>
              <p className="text-xs text-muted-foreground">{freeTier.quota}</p>
            </div>
            <OutboundLink
              href={freeTier.url}
              source="provider_page"
              provider={provider.slug}
              item={freeTier.id}
              isAffiliate={freeTier.isAffiliate}
            >
              去开通
            </OutboundLink>
          </li>
        ) : (
          <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span className="text-foreground">{provider.platform}</span>
            <OutboundLink href={provider.consoleUrl} source="provider_page" provider={provider.slug} item="console">
              去开通
            </OutboundLink>
          </li>
        )}
        <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <span className="text-foreground">{provider.platform} 官方价格</span>
          <OutboundLink
            href={provider.officialPricingUrl}
            source="provider_page"
            provider={provider.slug}
            item="official_pricing"
          >
            看官方价格
          </OutboundLink>
        </li>
      </ul>
      {freeTier?.isAffiliate && (
        <p className="text-xs text-muted-foreground">
          标「推广」的是推广链接，打开的是平台官方页面，你通过它开通我们可能拿到返佣，排名不受影响。
          <Link href="/about/affiliate" className="pl-1 text-foreground underline-offset-4 hover:underline">
            推广链接说明
          </Link>
        </p>
      )}
    </section>
  );
}

/** Who-fits / who-doesn't block, the editorial part of every provider page. */
export function ProviderFit({ provider }: { provider: ModelProvider }) {
  return (
    <section className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1 rounded-lg border border-border/60 px-4 py-3">
        <h2 className="text-sm font-semibold text-foreground">适合谁</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{provider.fit}</p>
      </div>
      <div className="space-y-1 rounded-lg border border-border/60 px-4 py-3">
        <h2 className="text-sm font-semibold text-foreground">不适合谁</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{provider.notFit}</p>
      </div>
    </section>
  );
}
