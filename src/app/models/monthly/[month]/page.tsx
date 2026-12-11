import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd, FAQJsonLd } from "@/components/shared/json-ld";
import { MonthlyTable } from "@/components/models/monthly/monthly-table";
import { MonthlyCard } from "@/components/models/monthly/monthly-card";
import { formatUsd } from "@/components/models/model-detail/model-text";
import { getLeaderboardSlugMap } from "@/data/model-catalog";
import {
  getMonthlySnapshot,
  getMonthlySnapshots,
  getPreviousSnapshot,
  monthLabel,
  type MonthlySnapshot,
} from "@/data/monthly-rankings";
import { siteConfig } from "@/lib/constants";

interface PageProps {
  params: Promise<{ month: string }>;
}

// Frozen snapshots; new months arrive with the daily sync's redeploy.
export const revalidate = 86400;
export const dynamicParams = false;

export function generateStaticParams() {
  return getMonthlySnapshots().map((s) => ({ month: s.month }));
}

/** One-paragraph take generated from the frozen lists. */
function summary(s: MonthlySnapshot): string {
  const top = s.overall[0];
  const cn = s.overall.find((e) => e.isChinese);
  const value = s.value[0];
  const parts = [`${monthLabel(s.month)}综合榜第一是 ${top.organization} 的 ${top.name}（${top.score.toFixed(1)} 分）`];
  parts.push(cn ? `前 10 里国产最高是 ${cn.name}` : "前 10 里没有国产模型");
  if (value) {
    parts.push(
      `性价比第一是 ${value.name}，综合分 ${value.score.toFixed(1)}、混合单价 ${formatUsd(value.blended)} / 百万 token`,
    );
  }
  return `${parts.join("；")}。`;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { month } = await params;
  const s = getMonthlySnapshot(month);
  if (!s) return {};
  const title = `${monthLabel(s.month)}大模型排行榜：综合榜与性价比榜前 10`;
  const description = summary(s).slice(0, 160);
  const url = `${siteConfig.url}/models/monthly/${s.month}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "article" } };
}

export default async function MonthlyPage({ params }: PageProps) {
  const { month } = await params;
  const s = getMonthlySnapshot(month);
  if (!s) notFound();

  const prev = getPreviousSnapshot(s.month);
  const slugs = getLeaderboardSlugMap();
  const label = monthLabel(s.month);
  const text = summary(s);
  const others = getMonthlySnapshots().filter((o) => o.month !== s.month);

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
          { name: "月榜", href: "/models/monthly" },
          { name: label, href: `/models/monthly/${s.month}` },
        ]}
      />
      <FAQJsonLd questions={[{ question: `${label}最强的大模型是哪个？`, answer: text }]} />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageBreadcrumb
          items={[{ label: "首页", href: "/" }, { label: "模型", href: "/models" }, { label: "月榜", href: "/models/monthly" }, { label }]}
        />
        <header className="mb-6 space-y-2 border-b border-border/60 pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{label}大模型排行榜</h1>
          <p className="text-sm text-muted-foreground">
            冻结于 <span className="font-mono tabular-nums">{s.frozenAt}</span>，评测数据截至{" "}
            <span className="font-mono tabular-nums">{s.leaderboardUpdatedAt.slice(0, 10)}</span>，共 {s.rankedCount} 个模型参与排名。
            {prev ? `「较上月」对比 ${monthLabel(prev.month)}榜单。` : "这是第一期月榜，下月起标出名次升降。"}
          </p>
        </header>

        <div className="space-y-10">
          <section className="space-y-2 rounded-lg border border-border/60 bg-muted/20 p-4">
            <h2 className="text-sm font-semibold text-foreground">结论</h2>
            <p className="text-sm leading-relaxed text-foreground">{text}</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              综合榜看能力上限，性价比榜看每花 1 美元能买到多少分。大多数线上应用用性价比榜前几名当默认模型就够，关键任务再换综合榜头部。
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">综合榜前 10</h2>
            <MonthlyTable entries={s.overall} previous={prev?.overall ?? null} slugs={slugs} />
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">性价比前 10</h2>
            <MonthlyTable entries={s.value} previous={prev?.value ?? null} slugs={slugs} showValue />
            <p className="text-xs text-muted-foreground">
              每美元得分 = 综合分 ÷ 混合单价（输入:输出按 3:1 估算的每百万 token 美元价），只看综合分 {s.valueMinScore} 以上的模型。
            </p>
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-foreground">适合谁</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                <li>每月复盘一次选型、想知道头部模型有没有换人的团队</li>
                <li>需要一张图向同事或读者说明当月格局的人</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-semibold text-foreground">不适合谁</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                <li>要看今天最新排名的人，请看每日更新的综合榜</li>
                <li>只关心某一项任务（如编程）的人，请看按任务选模型</li>
              </ul>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">分享长图</h2>
            <MonthlyCard
              month={s.month}
              title={`${label}大模型榜`}
              dataDate={s.leaderboardUpdatedAt.slice(0, 10)}
              overall={s.overall}
              value={s.value}
            />
          </section>

          <section className="space-y-2 text-xs text-muted-foreground">
            <h2 className="text-base font-semibold text-foreground">数据来源</h2>
            <ul className="list-disc space-y-1 pl-5">
              {s.dataSources.map((d) => (
                <li key={d.name}>
                  <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-foreground underline-offset-4 hover:underline">
                    {d.name}
                  </a>
                  （{d.license}）
                </li>
              ))}
            </ul>
            <p>
              排名方法 {s.methodVersion}，详见
              <Link href="/models/leaderboard" className="px-1 text-foreground underline-offset-4 hover:underline">
                综合榜
              </Link>
              ；
              <Link href="/models/best" className="px-1 text-foreground underline-offset-4 hover:underline">
                按任务选模型
              </Link>
              {others.map((o) => (
                <Link key={o.month} href={`/models/monthly/${o.month}`} className="px-1 text-foreground underline-offset-4 hover:underline">
                  {monthLabel(o.month)}
                </Link>
              ))}
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
