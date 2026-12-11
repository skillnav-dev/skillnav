import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { ProviderModelTable } from "@/components/models/provider-model-table";
import { AffiliateBadge, OutboundLink } from "@/components/models/model-detail/outbound-link";
import { USD_TO_RMB } from "@/components/models/leaderboard-format";
import { catalogUpdatedAt, getModelsByProvider } from "@/data/model-catalog";
import {
  CN_MODEL_PROVIDERS,
  getModelProvider,
  getProviderFreeTier,
} from "@/data/model-providers";
import { siteConfig } from "@/lib/constants";

interface PageProps {
  params: Promise<{ provider: string }>;
}

export const revalidate = 86400;
export const dynamicParams = false;

export function generateStaticParams() {
  return CN_MODEL_PROVIDERS.map((p) => ({ provider: p.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { provider: slug } = await params;
  const provider = getModelProvider(slug);
  if (!provider) return {};
  const count = getModelsByProvider(provider.providerSlug).length;
  const title = `${provider.shortName} API 价格与免费额度（${count} 个模型）`;
  const description = `${provider.name}全系列模型 API 输入输出单价、上下文窗口、综合评测分和免费额度对比，每日自动更新。`;
  const url = `${siteConfig.url}/models/providers/${provider.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website" },
  };
}

export default async function ProviderPage({ params }: PageProps) {
  const { provider: slug } = await params;
  const provider = getModelProvider(slug);
  if (!provider) notFound();

  const models = getModelsByProvider(provider.providerSlug);
  const priced = models.filter((m) => m.pricing && !m.pricing.isFree);
  const cheapest = [...priced].sort((a, b) => a.pricing!.prompt - b.pricing!.prompt)[0];
  const best = models
    .filter((m) => m.leaderboard?.rank)
    .sort((a, b) => a.leaderboard!.rank! - b.leaderboard!.rank!)[0];
  const freeTier = getProviderFreeTier(provider);
  const others = CN_MODEL_PROVIDERS.filter((p) => p.slug !== provider.slug);

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
          { name: `${provider.shortName} API 价格`, href: `/models/providers/${provider.slug}` },
        ]}
      />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageBreadcrumb
          items={[
            { label: "首页", href: "/" },
            { label: "模型", href: "/models" },
            { label: `${provider.shortName} API 价格` },
          ]}
        />
        <header className="mb-6 space-y-2 border-b border-border/60 pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {provider.shortName} API 价格与免费额度
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {provider.intro}
            本页收录 {models.length} 个 {provider.shortName} 模型
            {cheapest && `，最便宜的是 ${cheapest.name}`}
            {best && `，综合榜排名最高的是 ${best.name}（第 ${best.leaderboard!.rank} 名）`}。
          </p>
        </header>

        <div className="space-y-10">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">怎么开通</h2>
            <ul className="divide-y divide-border/40 rounded-lg border border-border/60 text-sm">
              {freeTier && (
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
              )}
              {!freeTier && (
                <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <span className="text-foreground">{provider.platform}</span>
                  <OutboundLink href={provider.consoleUrl} source="provider_page" provider={provider.slug} item="console">
                    去开通
                  </OutboundLink>
                </li>
              )}
              <li className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <span className="text-foreground">{provider.platform} 官方价格页</span>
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

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">全部 {provider.shortName} 模型价格</h2>
            <ProviderModelTable models={models} />
            <p className="text-xs text-muted-foreground">
              价格来自 OpenRouter 公开 API（美元，按 1 美元约 {USD_TO_RMB} 元折算），
              {provider.platform} 官方人民币价格可能不同，以官方价格页为准。更新于{" "}
              <span className="font-mono tabular-nums">{catalogUpdatedAt.slice(0, 10)}</span>。
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">其它国产模型价格</h2>
            <div className="flex flex-wrap gap-2 text-sm">
              {others.map((p) => (
                <Link
                  key={p.slug}
                  href={`/models/providers/${p.slug}`}
                  className="rounded-md border border-border/60 px-3 py-1.5 text-foreground transition-colors hover:bg-muted/30"
                >
                  {p.shortName}
                </Link>
              ))}
              <Link
                href="/models/free"
                className="rounded-md border border-border/60 px-3 py-1.5 text-foreground transition-colors hover:bg-muted/30"
              >
                全部免费额度
              </Link>
              <Link
                href="/models/coding-plans"
                className="rounded-md border border-border/60 px-3 py-1.5 text-foreground transition-colors hover:bg-muted/30"
              >
                编程套餐对比
              </Link>
              <Link
                href="/models/leaderboard"
                className="rounded-md border border-border/60 px-3 py-1.5 text-foreground transition-colors hover:bg-muted/30"
              >
                综合榜
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
