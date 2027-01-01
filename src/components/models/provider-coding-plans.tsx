import Link from "next/link";
import type { CodingPlanProduct } from "@/data/coding-plans";
import { formatPlanPrice } from "@/components/models/coding-plan-price";

/** Subscription prices of one vendor, on its price page and topic page. */
export function ProviderCodingPlans({ plans }: { plans: CodingPlanProduct[] }) {
  if (plans.length === 0) return null;
  return (
    <section className="space-y-3">
      {plans.map((plan) => (
        <div key={plan.id} className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">{plan.name} 价格</h2>
          <div className="overflow-x-auto rounded-lg border border-border/60">
            <table className="w-full min-w-[420px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border/40 bg-muted/30 text-xs text-muted-foreground">
                  <th className="px-3 py-2 font-medium">档位</th>
                  <th className="px-3 py-2 font-medium">月价</th>
                  <th className="px-3 py-2 font-medium">用量</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {plan.tiers.map((tier) => {
                  const price = formatPlanPrice(tier);
                  return (
                    <tr key={tier.name} className="align-top">
                      <td className="whitespace-nowrap px-3 py-2 font-medium text-foreground">{tier.name}</td>
                      <td className="px-3 py-2">
                        <span className="whitespace-nowrap font-mono tabular-nums text-foreground">{price.main}</span>
                        {price.sub && <span className="pl-1 text-xs text-muted-foreground">{price.sub}</span>}
                        {tier.priceNote && <div className="text-xs text-muted-foreground">{tier.priceNote}</div>}
                      </td>
                      <td className="px-3 py-2 text-xs leading-relaxed text-muted-foreground">{tier.usage}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">
            价格核对于 <span className="font-mono tabular-nums">{plan.checkedAt}</span>，来自
            <a
              href={plan.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-1 text-foreground underline-offset-4 hover:underline"
            >
              官方页面
            </a>
            。
            <Link
              prefetch={false}
              href={`/models/coding-plans#${plan.id}`}
              className="text-foreground underline-offset-4 hover:underline"
            >
              和其他 Coding Plan 对比
            </Link>
          </p>
        </div>
      ))}
    </section>
  );
}
