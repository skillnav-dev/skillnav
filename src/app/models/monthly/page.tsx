import type { Metadata } from "next";
import Link from "next/link";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { getMonthlySnapshots, monthLabel } from "@/data/monthly-rankings";
import { siteConfig } from "@/lib/constants";

export const revalidate = 86400;

const title = "大模型月榜：每月综合榜与性价比榜前 10";
const description = "每月 1 日冻结 SkillNav 综合榜和性价比榜前 10，标出名次升降，附可下载的分享长图。";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${siteConfig.url}/models/monthly` },
  openGraph: { title, description, url: `${siteConfig.url}/models/monthly`, type: "website" },
};

export default function MonthlyIndexPage() {
  const snapshots = getMonthlySnapshots();
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
          { name: "月榜", href: "/models/monthly" },
        ]}
      />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageBreadcrumb items={[{ label: "首页", href: "/" }, { label: "模型", href: "/models" }, { label: "月榜" }]} />
        <header className="mb-6 space-y-2 border-b border-border/60 pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">大模型月榜</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
        </header>
        <ul className="grid gap-3 sm:grid-cols-2">
          {snapshots.map((s) => (
            <li key={s.month}>
              <Link
                href={`/models/monthly/${s.month}`}
                className="block space-y-1 rounded-lg border border-border/60 px-4 py-3 transition-colors hover:bg-muted/30"
              >
                <span className="font-medium text-foreground">{monthLabel(s.month)}大模型排行榜</span>
                <p className="text-sm text-muted-foreground">
                  综合第一 {s.overall[0]?.name} · 性价比第一 {s.value[0]?.name}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
