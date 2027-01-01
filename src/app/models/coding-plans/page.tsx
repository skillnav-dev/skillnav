import type { Metadata } from "next";
import Link from "next/link";
import { DestinationLink } from "@/components/shared/destination-link";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd, FAQJsonLd } from "@/components/shared/json-ld";
import { CodingPlanCard } from "@/components/models/coding-plan-card";
import { CodingPlanEntryTable } from "@/components/models/coding-plan-entry-table";
import { formatPlanPrice } from "@/components/models/coding-plan-price";
import { CODING_PLANS, CODING_PLAN_CHANGES, getEntryTiers } from "@/data/coding-plans";
import { USD_TO_RMB } from "@/components/models/leaderboard-format";
import { siteConfig } from "@/lib/constants";
import { monthLabel } from "@/lib/month-label";

export const revalidate = 86400;

const LAST_CHECKED = CODING_PLAN_CHANGES[0].date;

// Recommendations rest on the official prices and limits in coding-plans.ts, not on affiliate status
const PICKS = [
  {
    who: "重度用户：每天长时间让 Agent 写代码",
    pick: "用 Claude Code 选 Claude Max（$100/月）或 Ultra（$200/月，已验证账户没有 5 小时限制）；用 Codex 选 ChatGPT Pro（$100/月起，目前没有 5 小时限制）。",
  },
  {
    who: "轻度用户：主要在 IDE 里补全和问答",
    pick: "先看 GitHub Copilot Pro（$10/月），补全不限量；只是偶尔用 Codex，ChatGPT Go 更便宜（$8/月，官方只列了桌面端，不适合要 IDE 插件的人）；想顺带用 Claude Code 就选 Claude Pro（$20/月）。",
  },
  {
    who: "只用国产模型",
    pick: "想一个套餐用多家新模型，先看火山方舟 Agent Plan（¥40/月起，限量优惠前两个月 ¥9.9/月，含 GLM-5.4、Kimi K3.1 Pro、DeepSeek V4.1 Flash）；想按请求次数算额度，比较火山方舟 Coding Plan（Lite ¥40、Pro ¥200）和阿里云百炼 Pro（¥200，新客首月 ¥39.90，每天 09:30 限量补名额），两家 Pro 的次数相同，百炼写的是确切上限，火山写的是「最多约」；只认一家就选 Kimi Code Plus（¥99/月）、GLM Coding Plan Lite（¥118/月）或 MiniMax Go（¥49/月）。",
  },
];

const FAQ = [
  {
    question: "GLM Coding Plan 多少钱？",
    answer:
      "智谱官网的连续包月价是 Lite ¥118、Pro ¥538、Max ¥1,078；包季打 8 折，包年打 7 折，Lite 包年折合 ¥82.6/月。官方写明，V1 老用户在到期前可按 ¥49、¥149、¥469 改订旧版 V2，V2 老用户可按原价续订。",
  },
  {
    question: "哪个 Coding Plan 最便宜？",
    answer:
      "本页收录的套餐里，只看官网连续包月标价，火山方舟 Coding Plan Lite 和 Agent Plan Small 最低，都是 ¥40；MiniMax M Plan Go 是 ¥49，海外的 ChatGPT Go 和 X Subscription Plus 是 $8。本页还没收录的阿里云百炼 Token Plan 个人版，Lite 标价 ¥39/月，按 Credits 计量，也能接 Claude Code 和 Codex。各家用量单位不同，便宜不等于够用。",
  },
  {
    question: "编程套餐和按量付费 API 有什么区别？",
    answer:
      "套餐按月付固定费用，换一个按 5 小时、每周或每月计算的用量上限，适合天天用 Agent 写代码的人；按量付费按 Token 计费，偶尔用或要接自己的程序时更划算。",
  },
  {
    question: "Cursor 现在怎么买？",
    answer:
      "cursor.com 的价格页现在跳转到 grok.com。官方文档写明新用户从 X Subscription 开始，旧的 Cursor Pro、Pro+、Ultra 只给老用户保留。",
  },
  {
    question: "ClinePass 停用后，Cline 还能用吗？",
    answer:
      "能。Cline 加入 Replit 后，官方写明 Cline 积分和 ClinePass 到 2027-01-15 结束，插件本身开源、照常能用，换成自己的 API Key 就行。旧版本到期后请求会直接失败且没有说明，先升级再换。本页的阿里云百炼和火山方舟套餐，官方都写了支持 Cline。",
  },
  {
    question: "国产编程套餐能接 Claude Code 吗？",
    answer:
      "阿里云百炼、火山方舟、智谱、MiniMax 的官方文档都写了 Claude Code 的接入方法；Kimi 官方页写的是第三方工具用 API Key 接入。",
  },
];

const ENTRY_PRICES = getEntryTiers(USD_TO_RMB)
  .slice(0, 4)
  .map(({ product, tier }) => `${product.name.replace(/（.*?）/g, "")} ${formatPlanPrice(tier).main.replace("/月", "")}`)
  .join("、");
const TITLE = `Coding Plan 价格对比（${monthLabel(LAST_CHECKED)}）：GLM、Kimi、百炼、Claude、Codex`;

export const metadata: Metadata = {
  title: TITLE,
  description: `${CODING_PLANS.length} 个 Coding Plan 的官网月价、用量上限和可用模型。入门价较低的有 ${ENTRY_PRICES}。`,
  alternates: { canonical: `${siteConfig.url}/models/coding-plans` },
  openGraph: {
    title: TITLE,
    url: `${siteConfig.url}/models/coding-plans`,
    type: "website",
  },
};

export default function CodingPlansPage() {
  const overseas = CODING_PLANS.filter((p) => p.region === "海外");
  const domestic = CODING_PLANS.filter((p) => p.region === "国内");
  const tierCount = CODING_PLANS.reduce((n, p) => n + p.tiers.length, 0);

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
          { name: "编程套餐对比", href: "/models/coding-plans" },
        ]}
      />
      <FAQJsonLd questions={FAQ} />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageBreadcrumb
          items={[
            { label: "首页", href: "/" },
            { label: "模型", href: "/models" },
            { label: "编程套餐对比" },
          ]}
        />
        <header className="mb-6 space-y-2 border-b border-border/60 pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">AI 编程套餐（Coding Plan）价格对比</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            一句话：重度用 Claude Code 选 Claude Max，轻度选 GitHub Copilot Pro，只用国产先比火山方舟 Agent Plan、Coding Plan 和阿里云百炼 Pro。
            本页收录 {CODING_PLANS.length} 个产品、{tierCount} 档套餐，价格和用量逐家按官网核对，最近核对于{" "}
            <span className="font-mono tabular-nums">{LAST_CHECKED}</span>。
          </p>
        </header>

        <div className="space-y-10">
          <CodingPlanEntryTable />

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">按你的用法选</h2>
            <ul className="space-y-2 text-sm">
              {PICKS.map((p) => (
                <li key={p.who} className="rounded-lg border border-border/60 px-4 py-3">
                  <div className="font-medium text-foreground">{p.who}</div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{p.pick}</p>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">推荐只看官网价格和用量，和是否有推广链接无关。</p>
          </section>

          <section className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-lg border border-border/60 px-4 py-3">
              <h2 className="mb-1 text-sm font-semibold text-foreground">适合谁</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                天天用 Claude Code、Codex、Cursor 这类工具写代码，想按月付固定费用、不想盯着 Token 账单的开发者。
              </p>
            </div>
            <div className="rounded-lg border border-border/60 px-4 py-3">
              <h2 className="mb-1 text-sm font-semibold text-foreground">不适合谁</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                一个月只用几次，或者要在自己的程序里批量调模型的人，按量付费更划算，可以看
                <Link href="/models" className="px-1 text-foreground underline-offset-4 hover:underline">
                  模型价格表
                </Link>
                和
                <DestinationLink href="/models/free" className="px-1 text-foreground underline-offset-4 hover:underline">
                  免费额度
                </DestinationLink>
                。
              </p>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">海外套餐</h2>
            {overseas.map((p) => (
              <CodingPlanCard key={p.id} product={p} />
            ))}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">国内套餐</h2>
            {domestic.map((p) => (
              <CodingPlanCard key={p.id} product={p} />
            ))}
            <p className="text-xs text-muted-foreground">
              标「广告」的是推广链接，打开的是平台官方页面，你通过它开通我们可能拿到返佣，排序和推荐不受影响。
              <Link href="/about/affiliate" className="pl-1 text-foreground underline-offset-4 hover:underline">
                推广链接说明
              </Link>
            </p>
          </section>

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
            <h2 className="text-base font-semibold text-foreground">变更记录</h2>
            <ul className="space-y-1">
              {CODING_PLAN_CHANGES.map((c) => (
                <li key={c.date + c.text}>
                  <span className="font-mono tabular-nums text-foreground">{c.date}</span> {c.text}
                </li>
              ))}
            </ul>
            <p>
              美元价按 1 美元约 {USD_TO_RMB} 元折算，只作参考。价格、用量和优惠以各家官网和下单页为准，「官网未写明」表示官方页面没有公开这一项。
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
