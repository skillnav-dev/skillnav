import Link from "next/link";
import type { CodingPlanProduct, CodingPlanTier } from "@/data/coding-plans";
import { getCodingPlanAffiliateUrl } from "@/data/coding-plans";
import { AffiliateBadge, OutboundLink } from "@/components/models/model-detail/outbound-link";
import { USD_TO_RMB } from "@/components/models/leaderboard-format";

function formatPrice(tier: CodingPlanTier) {
  if (!tier.monthly) return { main: "官网未写明", sub: null };
  const { amount, currency } = tier.monthly;
  if (amount === 0) return { main: "免费", sub: null };
  if (currency === "CNY") return { main: `¥${amount.toLocaleString("zh-CN")}/月`, sub: null };
  return { main: `$${amount}/月`, sub: `约 ¥${Math.round(amount * USD_TO_RMB)}` };
}

export function CodingPlanCard({ product }: { product: CodingPlanProduct }) {
  const affiliateUrl = getCodingPlanAffiliateUrl(product);

  return (
    <section id={product.id} className="scroll-mt-20 space-y-3 rounded-lg border border-border/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <h3 className="flex flex-wrap items-center gap-1.5 text-base font-semibold text-foreground">
            {product.name}
            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
              {product.region}
            </span>
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">{product.summary}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {affiliateUrl ? (
            <span className="inline-flex items-center gap-1.5">
              <AffiliateBadge />
              <OutboundLink
                href={affiliateUrl}
                source="coding_plans"
                provider={product.id}
                item="subscribe"
                isAffiliate
              >
                去开通
              </OutboundLink>
            </span>
          ) : (
            <OutboundLink href={product.officialUrl} source="coding_plans" provider={product.id} item="official">
              官网
            </OutboundLink>
          )}
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-border/40">
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-border/40 bg-muted/30 text-muted-foreground">
              <th className="px-3 py-2 font-medium">档位</th>
              <th className="px-3 py-2 font-medium">月价</th>
              <th className="px-3 py-2 font-medium">用量上限</th>
              <th className="px-3 py-2 font-medium">可用模型</th>
              <th className="px-3 py-2 font-medium">能接的工具</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {product.tiers.map((tier) => {
              const price = formatPrice(tier);
              return (
                <tr key={tier.name} className="align-top">
                  <td className="whitespace-nowrap px-3 py-2 font-medium text-foreground">{tier.name}</td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <div className="font-mono tabular-nums text-foreground">{price.main}</div>
                    {price.sub && <div className="text-muted-foreground">{price.sub}</div>}
                    {tier.priceNote && <div className="max-w-[160px] whitespace-normal text-muted-foreground">{tier.priceNote}</div>}
                  </td>
                  <td className="px-3 py-2 leading-relaxed text-muted-foreground">{tier.usage}</td>
                  <td className="px-3 py-2 leading-relaxed text-muted-foreground">{tier.models}</td>
                  <td className="px-3 py-2 leading-relaxed text-muted-foreground">{tier.tools}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="space-y-1 text-[11px] leading-relaxed text-muted-foreground">
        {product.note && <p>{product.note}</p>}
        <p>
          国内付款：{product.cnPayment} · 核对于{" "}
          <span className="font-mono tabular-nums">{product.checkedAt}</span> ·{" "}
          <a
            href={product.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-foreground"
          >
            官方来源
          </a>
          {product.providerPage && (
            <>
              {" · "}
              <Link href={product.providerPage} className="underline underline-offset-2 hover:text-foreground">
                API 按量价格
              </Link>
            </>
          )}
        </p>
      </div>
    </section>
  );
}
