import Link from "next/link";
import type { CatalogModel } from "@/data/model-catalog";
import type { ModelProvider } from "@/data/model-providers";
import type { FreeTokenItem } from "@/data/free-tokens";
import { AffiliateBadge, OutboundLink } from "./outbound-link";
import { formatContext, formatRmb, formatUsd } from "./model-text";

interface ModelAccessProps {
  model: CatalogModel;
  provider: ModelProvider | null;
  freeTier: FreeTokenItem | null;
}

export function ModelAccess({ model, provider, freeTier }: ModelAccessProps) {
  const hasVariants = model.variants.length > 0;

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">在哪调用</h2>
      <ul className="divide-y divide-border/40 rounded-lg border border-border/60 text-sm">
        {provider && freeTier && (
          <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span className="flex items-center gap-1.5 text-foreground">
              {freeTier.provider}
              {freeTier.isAffiliate && <AffiliateBadge />}
              <span className="text-xs text-muted-foreground">{freeTier.quotaAmount}</span>
            </span>
            <OutboundLink
              href={freeTier.url}
              source="model_detail"
              provider={provider.slug}
              item={model.slug}
              isAffiliate={freeTier.isAffiliate}
            >
              去开通
            </OutboundLink>
          </li>
        )}
        {model.officialPricingUrl && (
          <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span className="text-foreground">{model.organization} 官方价格页</span>
            <OutboundLink
              href={model.officialPricingUrl}
              source="model_detail"
              provider={model.providerSlug}
              item={model.slug}
            >
              看官方价格
            </OutboundLink>
          </li>
        )}
        {model.openrouterUrl && (
          <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span className="text-foreground">OpenRouter（本页价格来源）</span>
            <OutboundLink
              href={model.openrouterUrl}
              source="model_detail"
              provider="openrouter"
              item={model.slug}
            >
              去 OpenRouter
            </OutboundLink>
          </li>
        )}
      </ul>
      {provider && (
        <p className="text-xs text-muted-foreground">
          {provider.shortName} 全系列价格和免费额度见
          <Link prefetch={false} href={`/models/providers/${provider.slug}`} className="px-1 text-foreground underline-offset-4 hover:underline">
            {provider.shortName} API 价格
          </Link>
          。
        </p>
      )}
      {freeTier?.isAffiliate && (
        <p className="text-xs text-muted-foreground">
          标「广告」的是推广链接，打开的是平台官方页面，你通过它开通我们可能拿到返佣，排名不受影响。
          <Link prefetch={false} href="/about/affiliate" className="pl-1 text-foreground underline-offset-4 hover:underline">
            推广链接说明
          </Link>
        </p>
      )}

      {hasVariants && (
        <div className="space-y-2 pt-2">
          <h3 className="text-sm font-medium text-foreground">其它计费方式</h3>
          <div className="overflow-x-auto rounded-lg border border-border/60">
            <table className="w-full text-sm">
              <thead className="bg-muted/30 text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">方式</th>
                  <th className="px-3 py-2 text-right font-medium">输入 / 1M</th>
                  <th className="px-3 py-2 text-right font-medium">输出 / 1M</th>
                  <th className="px-3 py-2 text-right font-medium">上下文</th>
                </tr>
              </thead>
              <tbody>
                {model.variants.map((v) => (
                  <tr key={v.id} className="border-t border-border/40">
                    <td className="px-3 py-2 text-foreground">{v.name}</td>
                    <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                      {formatUsd(v.prompt)}
                      <span className="pl-1 text-muted-foreground">{formatRmb(v.prompt)}</span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                      {formatUsd(v.completion)}
                      <span className="pl-1 text-muted-foreground">{formatRmb(v.completion)}</span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-xs tabular-nums">
                      {formatContext(v.contextLength)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
