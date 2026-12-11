import Link from "next/link";
import type { CatalogModel } from "@/data/model-catalog";
import { getModelTrialLink } from "@/data/model-compare";
import { AffiliateBadge, OutboundLink } from "../model-detail/outbound-link";

/** One "去试用" entry per model; affiliate links are labelled and rel=sponsored. */
export function CompareTryLinks({ models, source }: { models: CatalogModel[]; source: string }) {
  const links = models.map((m) => ({ model: m, link: getModelTrialLink(m) }));
  const hasAffiliate = links.some((l) => l.link?.isAffiliate);

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">去试用</h2>
      <ul className="grid gap-3 md:grid-cols-2">
        {links.map(({ model, link }) => (
          <li
            key={model.slug}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 px-4 py-3 text-sm"
          >
            <span className="flex items-center gap-1.5 text-foreground">
              {model.name}
              {link?.isAffiliate && <AffiliateBadge />}
            </span>
            {link ? (
              <OutboundLink
                href={link.href}
                source={source}
                provider={link.provider}
                item={model.slug}
                isAffiliate={link.isAffiliate}
              >
                {link.label}
              </OutboundLink>
            ) : (
              <Link href={`/models/${model.slug}`} className="text-sm text-foreground underline-offset-4 hover:underline">
                看模型详情
              </Link>
            )}
          </li>
        ))}
      </ul>
      {hasAffiliate && (
        <p className="text-xs text-muted-foreground">
          标「推广」的是推广链接，打开的是平台官方页面，你通过它开通我们可能拿到返佣，对比结论不受影响。
          <Link href="/about/affiliate" className="pl-1 text-foreground underline-offset-4 hover:underline">
            推广链接说明
          </Link>
        </p>
      )}
    </section>
  );
}
