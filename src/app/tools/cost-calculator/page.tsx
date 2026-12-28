import type { Metadata } from "next";
import Link from "next/link";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd, FAQJsonLd } from "@/components/shared/json-ld";
import { CostCalculator } from "@/components/tools/cost-calculator";
import { OwnedProductCard } from "@/components/shared/owned-product-card";
import type { CostModel } from "@/components/tools/cost-math";
import { USD_TO_RMB } from "@/components/models/leaderboard-format";
import { catalogUpdatedAt, getModelCatalog } from "@/data/model-catalog";
import { getModelFreeTier, getModelTrialLink } from "@/data/model-compare";
import { XTEM_RELAY, isOwnedProductLive } from "@/data/owned-products";
import { siteConfig } from "@/lib/constants";

export const revalidate = 86400;

const url = `${siteConfig.url}/tools/cost-calculator`;
const title = "大模型 API 费用计算器：每月多少钱、换哪家更省";
const description =
  "输入每月请求数和平均输入输出 token，算出 Claude、GPT、Gemini、DeepSeek、通义千问等模型每月 API 费用（美元和人民币），并列出同档更便宜的模型。价格每日同步。";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: "website" },
};

function toCostModels(): CostModel[] {
  return getModelCatalog()
    .filter((m) => m.pricing && !m.pricing.isFree)
    .map((m) => {
      const free = getModelFreeTier(m);
      return {
        slug: m.slug,
        name: m.name,
        organization: m.organization,
        isChinese: m.isChinese,
        prompt: m.pricing!.prompt,
        completion: m.pricing!.completion,
        cacheRead: m.pricing!.cacheRead,
        score: m.leaderboard?.rank ? m.leaderboard.score : null,
        rank: m.leaderboard?.rank ?? null,
        freeTier: free ? { provider: free.provider, quotaAmount: free.quotaAmount } : null,
        trial: getModelTrialLink(m),
      };
    })
    .sort((a, b) => (a.rank ?? 9999) - (b.rank ?? 9999) || a.name.localeCompare(b.name));
}

/** Defaults: top-ranked model, best Chinese model, best model under $1 input. */
function defaultPicks(models: CostModel[]): string[] {
  const ranked = models.filter((m) => m.rank !== null);
  const picks = [
    ranked[0],
    ranked.find((m) => m.isChinese),
    ranked.find((m) => m.prompt < 1 && !m.isChinese),
  ];
  return [...new Set(picks.filter(Boolean).map((m) => m!.slug))];
}

const faq = [
  {
    question: "API 费用怎么算？",
    answer:
      "每月费用 = 请求数 ×（输入 token × 输入单价 + 输出 token × 输出单价）÷ 100 万。开了缓存时，命中缓存的那部分输入按缓存读取价计算。",
  },
  {
    question: "一百万 token 大概是多少字？",
    answer: "中文大约 1 个字对应 1 个 token 左右，英文大约 4 个字母 1 个 token，不同模型的分词方式略有差别。",
  },
  {
    question: "这里的价格和官方一样吗？",
    answer: `价格来自 OpenRouter 公开 API，基本跟各家官方美元价一致，人民币按 1 美元约 ${USD_TO_RMB} 元折算。国产模型在官方平台用人民币计费，可能有差别，以官方价格页为准。`,
  },
];

export default function CostCalculatorPage() {
  const models = toCostModels();

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
          { name: "API 费用计算器", href: "/tools/cost-calculator" },
        ]}
      />
      <FAQJsonLd questions={faq} />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageBreadcrumb
          items={[{ label: "首页", href: "/" }, { label: "模型", href: "/models" }, { label: "API 费用计算器" }]}
        />
        <header className="mb-6 space-y-2 border-b border-border/60 pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">大模型 API 费用计算器</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            填每月用量，选 1–3 个模型，马上看到每月要花多少钱，以及同一档次里换哪家更省。收录 {models.length} 个按量计费模型，
            价格更新于 <span className="font-mono tabular-nums">{catalogUpdatedAt.slice(0, 10)}</span>。
            只在你的浏览器里计算，不保存你填的数字。
          </p>
        </header>

        <CostCalculator models={models} defaultSlugs={defaultPicks(models)} />

        {isOwnedProductLive(XTEM_RELAY) && (
          <div className="mt-8">
            <OwnedProductCard product={XTEM_RELAY} source="cost_calculator" />
          </div>
        )}

        <section className="mt-10 space-y-3 text-sm text-muted-foreground">
          <h2 className="text-lg font-semibold text-foreground">常见问题</h2>
          {faq.map((f) => (
            <div key={f.question} className="space-y-1">
              <h3 className="font-medium text-foreground">{f.question}</h3>
              <p className="leading-relaxed">{f.answer}</p>
            </div>
          ))}
          <p className="text-xs">
            价格来源：OpenRouter 公开 API；综合分来自 SkillNav
            <Link prefetch={false} href="/models/leaderboard" className="px-1 text-foreground underline-offset-4 hover:underline">
              综合榜
            </Link>
            （Epoch AI、LMArena 数据，CC BY 4.0）。标「广告」的是推广链接，
            <Link prefetch={false} href="/about/affiliate" className="px-1 text-foreground underline-offset-4 hover:underline">
              推广链接说明
            </Link>
            。
          </p>
        </section>
      </div>
    </>
  );
}
