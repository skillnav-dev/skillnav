import type { Metadata } from "next";
import Link from "next/link";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd, FAQJsonLd } from "@/components/shared/json-ld";
import { FreeTierList, FreeTierPicks } from "@/components/models/free-tier-list";
import { OwnedProductCard } from "@/components/shared/owned-product-card";
import { getFreeTokenItems } from "@/data/free-tokens";
import { XTEM_RELAY, isOwnedProductLive } from "@/data/owned-products";
import { ALL_PROVIDER_PAGES } from "@/data/model-providers";
import { siteConfig } from "@/lib/constants";
import { monthLabel } from "@/lib/month-label";

export const revalidate = 300;

const FAQ = [
  {
    question: "免费 API 额度够正式项目用吗？",
    answer:
      "一般不够。免费额度大多按每分钟或每天的请求数限流，适合学习、原型和小工具；正式上线建议用免费额度选好模型，再换成按量付费或编程套餐。",
  },
  {
    question: "国内开发者先领哪家？",
    answer:
      "先核对智谱指定型号或硅基流动免费模型的限制。阿里云百炼、火山方舟等给的是新人试用额度，用完转按量计费。",
  },
  {
    question: "免费层的数据安全吗？",
    answer:
      "要看各家条款。比如 Google AI Studio 的免费层输入可能用于改进产品，涉及公司代码或用户数据时，建议用付费层或国内合规平台。",
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const items = getFreeTokenItems();
  const count = items.length;
  const checked = items.map((i) => i.lastVerified).sort().at(-1)!;
  const title = `大模型 API 免费额度汇总（${monthLabel(checked)}）：${count} 家平台`;
  const description = `智谱、硅基流动、阿里云百炼、火山方舟、Google AI Studio 等 ${count} 家平台的免费 Token 额度、能用的模型、限流和试用期限，按国内、海外分组，每条注明核对日期和官方来源。`;
  const url = `${siteConfig.url}/models/free`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website" },
  };
}

export default function FreeTierPage() {
  const items = getFreeTokenItems();
  const providerPages: Record<string, string> = {};
  for (const p of ALL_PROVIDER_PAGES) {
    if (p.freeTokenId) providerPages[p.freeTokenId] = `/models/providers/${p.slug}`;
  }
  const domestic = items.filter((i) => i.region === "国内").length;
  const trials = items.filter((i) => i.tags.includes("试用")).length;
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
            免费层和限期试用分开标注。核对日期指查阅官方公开条款的时间，实际资格以账户为准。
            本页收录 {items.length} 家平台，其中国内 {domestic} 家、含试用 {trials} 家，每条都注明核对日期和官方来源。
          </p>
        </header>

        <div className="space-y-10">
          <FreeTierPicks items={items} />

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
                <Link prefetch={false} href="/about/affiliate" className="pl-1 text-foreground underline-offset-4 hover:underline">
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
              候选平台参考开源清单{" "}
              <a
                href="https://github.com/mnfst/awesome-free-llm-apis"
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline-offset-4 hover:underline"
              >
                mnfst/awesome-free-llm-apis
              </a>
              （CC0，每日同步）。仅在核对厂商条款后收录，候选同步不会刷新核对日期。
              满 30 天标为待复核并移出首推。领取前请查看官方页。
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">接着看</h2>
            <div className="flex flex-wrap gap-2 text-sm">
              <Link
                prefetch={false}
                href="/models"
                className="rounded-md border border-border/60 px-3 py-1.5 text-foreground transition-colors hover:bg-muted/30"
              >
                模型价格表
              </Link>
              <Link
                prefetch={false}
                href="/models/leaderboard"
                className="rounded-md border border-border/60 px-3 py-1.5 text-foreground transition-colors hover:bg-muted/30"
              >
                综合榜
              </Link>
              {ALL_PROVIDER_PAGES.map((p) => (
                <Link
                  prefetch={false}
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
