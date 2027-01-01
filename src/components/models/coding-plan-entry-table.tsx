import { getEntryTiers } from "@/data/coding-plans";
import { USD_TO_RMB } from "@/components/models/leaderboard-format";
import { formatPlanPrice } from "@/components/models/coding-plan-price";

/** Cheapest paid tier per product, lowest first. Sorted by list price only. */
export function CodingPlanEntryTable() {
  const entries = getEntryTiers(USD_TO_RMB);
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">Coding Plan 入门价，从低到高</h2>
      <div className="overflow-x-auto rounded-lg border border-border/60">
        <table className="w-full min-w-[560px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border/40 bg-muted/30 text-xs text-muted-foreground">
              <th className="px-3 py-2 font-medium">套餐</th>
              <th className="px-3 py-2 font-medium">入门档</th>
              <th className="px-3 py-2 font-medium">连续包月</th>
              <th className="px-3 py-2 font-medium">用量</th>
              <th className="px-3 py-2 font-medium">核对日期</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {entries.map(({ product, tier }) => {
              const price = formatPlanPrice(tier);
              return (
                <tr key={product.id} className="align-top">
                  <td className="px-3 py-2">
                    <a href={`#${product.id}`} className="font-medium text-foreground underline-offset-4 hover:underline">
                      {product.name}
                    </a>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-muted-foreground">{tier.name}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono tabular-nums text-foreground">
                    {price.main}
                    {price.sub && <span className="pl-1 text-xs text-muted-foreground">{price.sub}</span>}
                  </td>
                  <td className="px-3 py-2 text-xs leading-relaxed text-muted-foreground">{tier.usage}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono text-xs tabular-nums text-muted-foreground">
                    {product.checkedAt}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        只按官网标价排序，不算限时优惠和包年折扣，优惠写在下面各家的表里。各家用量单位不同（请求数、积分、燃料值、倍数），不能直接相比。
      </p>
    </section>
  );
}
