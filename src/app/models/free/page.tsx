import type { Metadata } from "next";
import Link from "next/link";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd, FAQJsonLd } from "@/components/shared/json-ld";
import { FreeTierList } from "@/components/models/free-tier-list";
import { OwnedProductCard } from "@/components/shared/owned-product-card";
import { getFreeTokenItems } from "@/data/free-tokens";
import { XTEM_RELAY, isOwnedProductLive } from "@/data/owned-products";
import { ALL_PROVIDER_PAGES } from "@/data/model-providers";
import { siteConfig } from "@/lib/constants";

export const revalidate = 86400;

// Rows that are pay-as-you-go only don't belong on a free-quota page
function getFreeOnlyItems() {
  return getFreeTokenItems().filter((item) => !item.tags.includes("按量付费"));
}

// Editorial picks: chosen on quota terms only (permanent, no card, broad models), not on affiliate status
const PICKS: { id: string; why: string }[] = [
  {
    id: "z-ai-zhipu-ai",
    why: "国内直连、免绑卡，GLM Flash 轻量模型长期免费，国内开发者最省事的第一站。",
  },
  {
    id: "google-gemini",
    why: "海外最大方的永久免费层，Gemini Flash 系列按频率限流免费用；代价是免费层输入会被 Google 用来改进产品，别传敏感数据。",
  },
  {
    id: "openrouter",
    why: "一个 Key 调多家开源模型的 :free 版本，适合先横向试一圈再决定付费给谁。",
  },
];

const FAQ = [
  {
    question: "免费 API 额度够正式项目用吗？",
    answer:
      "一般不够。免费额度大多按每分钟或每天的请求数限流，适合学习、原型和小工具；正式上线建议用免费额度选好模型，再换成按量付费或编程套餐。",
  },
  {
    question: "国内开发者先领哪家？",
    answer:
      "先领国内直连、免绑卡的平台，比如智谱 BigModel 的 Flash 免费模型；阿里云百炼、火山方舟等给的是新人试用额度，用完转按量计费。",
  },
  {
    question: "免费层的数据安全吗？",
    answer:
      "要看各家条款。比如 Google AI Studio 的免费层输入可能用于改进产品，涉及公司代码或用户数据时，建议用付费层或国内合规平台。",
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const count = getFreeOnlyItems().length;
  const title = `免费 API 额度：${count} 家大模型平台免费 Token 汇总`;
  const description = `${count} 家大模型平台的免费 API 额度、能用的模型、限制条件（免绑卡、需实名等）和领取入口，按国内、海外分组，每条注明核对日期和官方来源。`;
  const url = `${siteConfig.url}/models/free`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website" },
  };
}

export default function FreeTierPage() {
  const items = getFreeOnlyItems();
  const byId = new Map(items.map((item) => [item.id, item]));
  const picks = PICKS.map((p) => ({ ...p, item: byId.get(p.id) })).filter((p) => p.item);
  const providerPages: Record<string, string> = {};
  for (const p of ALL_PROVIDER_PAGES) {
    if (p.freeTokenId) providerPages[p.freeTokenId] = `/models/providers/${p.slug}`;
  }
  const domestic = items.filter((i) => i.region === "国内").length;
  const noCard = items.filter((i) => i.tags.includes("免绑卡")).length;
  const hasAffiliate = items.some((i) => i.isAffiliate);

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
          { name: "免费 API 额度", href: "/models/free" },
        ]}
      />
      <FAQJsonLd questions={FAQ} />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageBreadcrumb
          items={[
            { label: "首页", href: "/" },
            { label: "模型", href: "/models" },
            { label: "免费 API 额度" },
          ]}
        />
        <header className="mb-6 space-y-2 border-b border-border/60 pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            大模型免费 API 额度汇总
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            一句话：想零成本试模型，国内先领智谱，海外先领 Google AI Studio，想横向对比就用 OpenRouter 的免费模型。
            本页收录 {items.length} 家平台，其中国内 {domestic} 家、免绑卡 {noCard} 家，每条都注明核对日期和官方来源。
          </p>
        </header>

        <div className="space-y-10">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">最值得先领的三家</h2>
            <ol className="space-y-2 text-sm">
              {picks.map(({ id, why, item }, i) => (
                <li key={id} className="rounded-lg border border-border/60 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-1.5 font-medium text-foreground">
                    {i + 1}. {item!.provider}
                    <span className="text-xs font-normal text-muted-foreground">{item!.quotaAmount}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{why}</p>
                </li>
              ))}
            </ol>
            <p className="text-xs text-muted-foreground">
              推荐只看额度条件（是否长期、是否免绑卡、能用的模型），和是否有推广链接无关。
            </p>
          </section>

          <section className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-lg border border-border/60 px-4 py-3">
              <h2 className="mb-1 text-sm font-semibold text-foreground">适合谁</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                学 API 调用的新手、做原型和个人小工具的开发者、想在付费前先比一比模型效果的团队。
              </p>
            </div>
            <div className="rounded-lg border border-border/60 px-4 py-3">
              <h2 className="mb-1 text-sm font-semibold text-foreground">不适合谁</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                要稳定高并发的线上服务（免费层限流严、可能随时调整），以及处理公司代码、用户隐私数据的场景。
              </p>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">全部免费额度</h2>
            <FreeTierList items={items} providerPages={providerPages} />
            {hasAffiliate && (
              <p className="text-xs text-muted-foreground">
                标「广告」的是推广链接，打开的是平台官方页面，你通过它开通我们可能拿到返佣，排序不受影响。
                <Link href="/about/affiliate" className="pl-1 text-foreground underline-offset-4 hover:underline">
                  推广链接说明
                </Link>
              </p>
            )}
          </section>

          {isOwnedProductLive(XTEM_RELAY) && <OwnedProductCard product={XTEM_RELAY} source="models_free" />}

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">常见问题</h2>
            <dl className="space-y-3 text-sm">
              {FAQ.map((f) => (
                <div key={f.question}>
                  <dt className="font-medium text-foreground">{f.question}</dt>
                  <dd className="mt-1 text-xs leading-relaxed text-muted-foreground">{f.answer}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="space-y-2 text-xs text-muted-foreground">
            <h2 className="text-base font-semibold text-foreground">数据来源</h2>
            <p>
              海外和部分国内平台的数据来自开源清单{" "}
              <a
                href="https://github.com/mnfst/awesome-free-llm-apis"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline-offset-4 hover:underline"
              >
                mnfst/awesome-free-llm-apis
              </a>
              （CC0，每日同步），中文说明和限制标签由 SkillNav 整理；其余国内云厂商来自各自官方页面。
              额度以平台官方页面为准，每条的「核对于」是最近一次核对日期。
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">接着看</h2>
            <div className="flex flex-wrap gap-2 text-sm">
              <Link
                href="/models"
                className="rounded-md border border-border/60 px-3 py-1.5 text-foreground transition-colors hover:bg-muted/30"
              >
                模型价格表
              </Link>
              <Link
                href="/models/leaderboard"
                className="rounded-md border border-border/60 px-3 py-1.5 text-foreground transition-colors hover:bg-muted/30"
              >
                综合榜
              </Link>
              {ALL_PROVIDER_PAGES.map((p) => (
                <Link
                  key={p.slug}
                  href={`/models/providers/${p.slug}`}
                  className="rounded-md border border-border/60 px-3 py-1.5 text-foreground transition-colors hover:bg-muted/30"
                >
                  {p.shortName} API 价格
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
