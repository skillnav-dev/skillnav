import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd, FAQJsonLd } from "@/components/shared/json-ld";
import { ModelKeyFacts } from "@/components/models/model-detail/model-key-facts";
import { ModelScores } from "@/components/models/model-detail/model-scores";
import { ModelAccess } from "@/components/models/model-detail/model-access";
import { ModelRelated } from "@/components/models/model-detail/model-related";
import { ModelArticles } from "@/components/models/model-detail/model-articles";
import { TopicLinks } from "@/components/topics/topic-links";
import { TOPICS_FOR_MODELS, getTopicSlugForProvider } from "@/data/topics";
import { getArticlesMentioningModel } from "@/lib/model-mentions";
import { ModelCompareLinks } from "@/components/models/compare/model-compare-links";
import { describeModel, modelFaq } from "@/components/models/model-detail/model-text";
import {
  catalogUpdatedAt,
  getCatalogModel,
  getModelCatalog,
  leaderboardData,
} from "@/data/model-catalog";
import { getProviderByModelProvider, getProviderFreeTier } from "@/data/model-providers";
import { getComparePairsForModel } from "@/data/model-compare";
import { siteConfig } from "@/lib/constants";
import { modelMarkdownUrl } from "@/lib/model-markdown";
import { USD_TO_RMB } from "@/components/models/leaderboard-format";

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Data is bundled at build time; the daily model sync commits new JSON and redeploys.
export const revalidate = 86400;
export const dynamicParams = false;

export function generateStaticParams() {
  return getModelCatalog().map((m) => ({ slug: m.slug }));
}

const rankedCount = leaderboardData.models.filter((m) => m.rank !== null).length;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const model = getCatalogModel(slug);
  if (!model) return {};

  const title = `${model.name} API 价格、上下文与评测成绩`;
  const description = describeModel(model, rankedCount);
  const url = `${siteConfig.url}/models/${model.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url, types: { "text/markdown": modelMarkdownUrl(model.slug) } },
    openGraph: { title, description, url, type: "website" },
  };
}

export default async function ModelDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const model = getCatalogModel(slug);
  if (!model) notFound();

  const provider = getProviderByModelProvider(model.providerSlug);
  const freeTier = provider ? getProviderFreeTier(provider) : null;
  const faq = modelFaq(model);

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
          { name: model.name, href: `/models/${model.slug}` },
        ]}
      />
      {faq.length > 0 && <FAQJsonLd questions={faq} />}
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageBreadcrumb
          items={[
            { label: "首页", href: "/" },
            { label: "模型", href: "/models" },
            { label: model.name },
          ]}
        />
        <header className="mb-6 space-y-2 border-b border-border/60 pb-5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{model.name}</h1>
            {model.isOpen && <Badge variant="outline">开源</Badge>}
            {model.isChinese && <Badge variant="outline">国产</Badge>}
            {model.pricing?.isFree && <Badge variant="outline">免费</Badge>}
          </div>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {describeModel(model, rankedCount)}
          </p>
        </header>

        <div className="space-y-10">
          <ModelKeyFacts model={model} rankedCount={rankedCount} />
          {model.leaderboard && <ModelScores model={model.leaderboard} data={leaderboardData} />}
          <ModelAccess model={model} provider={provider} freeTier={freeTier} />
          <ModelCompareLinks modelSlug={model.slug} pairs={getComparePairsForModel(model.slug)} />
          <ModelArticles modelName={model.name} articles={await getArticlesMentioningModel(model.slug)} />
          <ModelRelated model={model} catalog={getModelCatalog()} />
          <TopicLinks slugs={[getTopicSlugForProvider(model.providerSlug), ...TOPICS_FOR_MODELS]} />
          <p className="text-xs text-muted-foreground">
            价格来自 OpenRouter 公开 API，按 1 美元约 {USD_TO_RMB} 元折算，官方直连价格可能不同。价格更新于{" "}
            <span className="font-mono tabular-nums">{catalogUpdatedAt.slice(0, 10)}</span>，评测更新于{" "}
            <span className="font-mono tabular-nums">{leaderboardData.updatedAt.slice(0, 10)}</span>。
          </p>
        </div>
      </div>
    </>
  );
}
