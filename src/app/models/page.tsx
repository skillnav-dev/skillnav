import type { Metadata } from "next";
import Link from "next/link";
import { DestinationLink } from "@/components/shared/destination-link";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import {
  ModelsWorkbench,
  type ModelPricingItem,
} from "@/components/models/models-workbench";
import { TopicLinks } from "@/components/topics/topic-links";
import modelsPricingData from "@/data/models-pricing.json";
import { getFreeTokenItems } from "@/data/free-tokens";
import { getDetailSlugMap } from "@/data/model-catalog";
import { siteConfig } from "@/lib/constants";
import { monthLabel } from "@/lib/month-label";
import { CN_MODEL_PROVIDERS, MODEL_HOSTS } from "@/data/model-providers";

export const revalidate = 300;

export const metadata: Metadata = {
  title: `大模型 API 价格对比（${monthLabel(modelsPricingData.updatedAt)}）：输入输出单价与免费额度`,
  description: `${modelsPricingData.models.length} 个大模型的 API 输入输出单价、上下文窗口放在一张表里，可切换人民币并按价格排序，每日同步 OpenRouter 公开报价，另有免费和试用额度入口。`,
  alternates: { canonical: `${siteConfig.url}/models` },
};

export default function ModelsPage() {
  const models = (modelsPricingData.models ?? []) as ModelPricingItem[];
  const freeItems = getFreeTokenItems();

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
        ]}
      />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            大模型 API 价格对比
          </h1>
          <nav className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span>国产模型 API 价格：</span>
            {CN_MODEL_PROVIDERS.map((p) => (
              <Link
                prefetch={false}
                key={p.slug}
                href={`/models/providers/${p.slug}`}
                className="text-foreground underline-offset-4 hover:underline"
              >
                {p.shortName}
              </Link>
            ))}
            <span aria-hidden>·</span>
            <span>推理平台：</span>
            {MODEL_HOSTS.map((p) => (
              <Link
                prefetch={false}
                key={p.slug}
                href={`/models/providers/${p.slug}`}
                className="text-foreground underline-offset-4 hover:underline"
              >
                {p.shortName}
              </Link>
            ))}
            <span aria-hidden>·</span>
            <DestinationLink href="/models/free" className="text-foreground underline-offset-4 hover:underline">
              免费 API 额度汇总
            </DestinationLink>
            <span aria-hidden>·</span>
            <Link prefetch={false} href="/models/coding-plans" className="text-foreground underline-offset-4 hover:underline">
              编程套餐对比
            </Link>
            <span aria-hidden>·</span>
            <Link prefetch={false} href="/models/best" className="text-foreground underline-offset-4 hover:underline">
              按任务选模型
            </Link>
            <span aria-hidden>·</span>
            <Link prefetch={false} href="/models/compare" className="text-foreground underline-offset-4 hover:underline">
              热门模型对比
            </Link>
            <span aria-hidden>·</span>
            <Link prefetch={false} href="/tools/cost-calculator" className="text-foreground underline-offset-4 hover:underline">
              API 费用计算器
            </Link>
            <span aria-hidden>·</span>
            <Link prefetch={false} href="/models/alternatives" className="text-foreground underline-offset-4 hover:underline">
              国内替代品
            </Link>
            <span aria-hidden>·</span>
            <Link prefetch={false} href="/models/monthly" className="text-foreground underline-offset-4 hover:underline">
              月榜
            </Link>
          </nav>
          <TopicLinks label="按专题看：" className="mt-3" />
        </div>
        <ModelsWorkbench
          models={models}
          updatedAt={modelsPricingData.updatedAt}
          freeItems={freeItems}
          detailSlugs={getDetailSlugMap()}
        />
      </div>
    </>
  );
}
