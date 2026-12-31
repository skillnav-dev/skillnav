import type { Metadata } from "next";
import Link from "next/link";
import { DestinationLink } from "@/components/shared/destination-link";
import { notFound } from "next/navigation";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { ProviderModelTable } from "@/components/models/provider-model-table";
import { ProviderAccess, ProviderFit } from "@/components/models/provider-access";
import { ProviderCodingPlans } from "@/components/models/provider-coding-plans";
import { TopicLinks } from "@/components/topics/topic-links";
import { USD_TO_RMB } from "@/components/models/leaderboard-format";
import { catalogUpdatedAt } from "@/data/model-catalog";
import {
  ALL_PROVIDER_PAGES,
  CN_MODEL_PROVIDERS,
  MODEL_HOSTS,
  getModelProvider,
  getProviderFreeTier,
  getProviderPageModels,
} from "@/data/model-providers";
import { getProviderCodingPlans } from "@/data/coding-plans";
import { siteConfig } from "@/lib/constants";
import { monthLabel } from "@/lib/month-label";
import { TOPICS_FOR_MODELS, getTopicSlugForProvider } from "@/data/topics";

interface PageProps {
  params: Promise<{ provider: string }>;
}

export const revalidate = 86400;
export const dynamicParams = false;

export function generateStaticParams() {
  return ALL_PROVIDER_PAGES.map((p) => ({ provider: p.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { provider: slug } = await params;
  const provider = getModelProvider(slug);
  if (!provider) return {};
  const count = getProviderPageModels(provider).length;
  const extras = [
    getProviderCodingPlans(provider.slug).length > 0 && "Coding Plan",
    getProviderFreeTier(provider) && "免费额度",
  ].filter(Boolean);
  const title = [
    `${provider.shortName} API 价格（${monthLabel(catalogUpdatedAt)}）`,
    [count > 0 && `${count} 个模型单价`, ...extras].filter(Boolean).join("、"),
  ].filter(Boolean).join("：");
  const priceScope = provider.kind === "host" ? `${provider.name} ` : `${provider.name}`;
  const description = `${priceScope}的模型 API 输入输出单价、上下文窗口和综合评测分${
    extras.length > 0 ? `，另有${extras.join("、")}` : ""
  }，适合谁、不适合谁，价格每日更新。`;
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

  const isHost = provider.kind === "host";
  const models = getProviderPageModels(provider);
  const priced = models.filter((m) => m.pricing && !m.pricing.isFree);
  const cheapest = [...priced].sort((a, b) => a.pricing!.prompt - b.pricing!.prompt)[0];
  const best = models
    .filter((m) => m.leaderboard?.rank)
    .sort((a, b) => a.leaderboard!.rank! - b.leaderboard!.rank!)[0];
  const freeTier = getProviderFreeTier(provider);
  const otherMakers = CN_MODEL_PROVIDERS.filter((p) => p.slug !== provider.slug);
  const otherHosts = MODEL_HOSTS.filter((p) => p.slug !== provider.slug);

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
            {provider.shortName} API 价格
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {provider.intro}
            {models.length > 0 && (isHost ? `本页列出平台上 ${models.length} 个热门模型` : `本页收录 ${models.length} 个 ${provider.shortName} 模型`)}
            {cheapest && `，最便宜的是 ${cheapest.name}`}
            {best && `，综合榜排名最高的是 ${best.name}（第 ${best.leaderboard!.rank} 名）`}。
          </p>
        </header>

        <div className="space-y-10">
          <ProviderFit provider={provider} />

          <ProviderAccess provider={provider} freeTier={freeTier} />

          <ProviderCodingPlans plans={getProviderCodingPlans(provider.slug)} />

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">
              {isHost ? `${provider.shortName} 热门模型价格` : `全部 ${provider.shortName} 模型价格`}
            </h2>
            {models.length > 0 ? (
              <ProviderModelTable models={models} />
            ) : (
              <p className="rounded-lg border border-dashed border-border/60 px-4 py-6 text-sm text-muted-foreground">
                {provider.shortName} 的模型还没进每日价格同步，同步到之后会自动出现在这里。现在请先看官方价格页。
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              {provider.slug === "openrouter"
                ? "价格就是 OpenRouter 公开 API 的标价"
                : "价格来自 OpenRouter 公开 API"}
              （美元，按 1 美元约 {USD_TO_RMB} 元折算），
              {isHost && provider.slug !== "openrouter" && "表中是同款开源模型的参考价，平台是否上架和实际价格以官方列表为准；"}
              {provider.platform} 官方人民币价格可能不同，以官方价格页为准。更新于{" "}
              <span className="font-mono tabular-nums">{catalogUpdatedAt.slice(0, 10)}</span>。
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">其它厂商和平台价格</h2>
            <div className="flex flex-wrap gap-2 text-sm">
              {[...otherMakers, ...otherHosts].map((p) => (
                <Link
                  key={p.slug}
                  href={`/models/providers/${p.slug}`}
                  className="rounded-md border border-border/60 px-3 py-1.5 text-foreground transition-colors hover:bg-muted/30"
                >
                  {p.shortName}
                </Link>
              ))}
              <DestinationLink
                href="/models/free"
                className="rounded-md border border-border/60 px-3 py-1.5 text-foreground transition-colors hover:bg-muted/30"
              >
                全部免费额度
              </DestinationLink>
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
            <TopicLinks
              className="pt-2"
              slugs={[getTopicSlugForProvider(provider.providerSlug), ...TOPICS_FOR_MODELS]}
            />
          </section>
        </div>
      </div>
    </>
  );
}
