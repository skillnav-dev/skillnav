import Link from "next/link";
import { DestinationLink } from "@/components/shared/destination-link";
import { ArrowRight } from "lucide-react";
import { SectionHeader } from "@/components/shared/section-header";
import { TopicLinks } from "@/components/topics/topic-links";
import { getModelCatalog } from "@/data/model-catalog";
import { CN_MODEL_PROVIDERS } from "@/data/model-providers";

const HUBS = [
  {
    label: "大模型综合榜",
    description: "编程 · 科研 · 办公 · 知识 · 人类偏好",
    href: "/models/leaderboard",
  },
  {
    label: "免费 API 额度",
    description: "免费层、试用与领取条件",
    href: "/models/free",
  },
  {
    label: "AI 编程套餐",
    description: "Coding Plan 月费与额度对比",
    href: "/models/coding-plans",
  },
  {
    label: "编程用哪个模型",
    description: "按任务排名：编程、写作、Agent",
    href: "/models/best/coding",
  },
  {
    label: "热门模型对比",
    description: "旗舰互比、国产 vs 海外",
    href: "/models/compare",
  },
  {
    label: "国内替代品",
    description: "ChatGPT / Claude / Cursor 平替",
    href: "/models/alternatives",
  },
  {
    label: "API 费用计算器",
    description: "按月请求量算成本",
    href: "/tools/cost-calculator",
  },
  {
    label: "大模型月榜",
    description: "每月冻结的排名快照",
    href: "/models/monthly",
  },
] as const;

/**
 * Homepage entry to the model section. The homepage is our most-crawled
 * page, so these links are how search engines discover the model pages.
 */
export function ModelsHub() {
  const topModels = getModelCatalog()
    .filter((m) => m.leaderboard?.rank != null)
    .sort((a, b) => (a.leaderboard!.rank ?? 0) - (b.leaderboard!.rank ?? 0))
    .slice(0, 8);

  return (
    <section className="py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex items-end justify-between">
          <SectionHeader
            title="模型价格与选型"
            description="API 价格、免费额度与评测，更新时间见各明细页"
          />
          <Link
            href="/models"
            className="hidden items-center gap-1 text-sm font-medium text-primary transition-colors hover:text-primary/80 sm:flex"
          >
            全部模型
            <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {HUBS.map((hub) => (
            <DestinationLink
              key={hub.href}
              href={hub.href}
              className="rounded-xl p-3 ring-1 ring-border/40 transition-all hover:bg-muted/30 hover:ring-primary/40"
            >
              <div className="text-sm font-medium text-foreground">
                {hub.label}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {hub.description}
              </div>
            </DestinationLink>
          ))}
        </div>
        <div className="mt-6 space-y-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">综合榜前列：</span>
            {topModels.map((m) => (
              <Link
                key={m.slug}
                href={`/models/${m.slug}`}
                className="rounded-md bg-muted/50 px-2 py-1 text-xs text-foreground hover:bg-muted"
              >
                {m.name}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">
              国产厂商价格：
            </span>
            {CN_MODEL_PROVIDERS.map((p) => (
              <Link
                key={p.slug}
                href={`/models/providers/${p.slug}`}
                className="rounded-md bg-muted/50 px-2 py-1 text-xs text-foreground hover:bg-muted"
              >
                {p.shortName}
              </Link>
            ))}
          </div>
          <TopicLinks label="按专题看：" />
        </div>
      </div>
    </section>
  );
}
