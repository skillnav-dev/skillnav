import type { Metadata } from "next";
import Link from "next/link";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd, JsonLd } from "@/components/shared/json-ld";
import { WorkCard } from "@/components/works/work-card";
import { AUTHOR_GITHUB, AUTHOR_WORKS } from "@/data/works";
import { siteConfig } from "@/lib/constants";

const url = `${siteConfig.url}/works`;
const title = "作者作品：SkillNav 作者的开源桌面应用与开发组件";
const description =
  "SkillNav 作者用 AI 辅助开发的开源作品：Prompt Hub 提示词工作台、VaultX 本地密码管理器、Orca HUD 编程 Agent 状态面板、闻笺 D·NOTE 录音卡同步、MapCore 三维地图底座。源码均在 GitHub。";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: "website" },
};

export default function WorksPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "作者作品", href: "/works" },
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "SkillNav 作者作品",
          itemListElement: AUTHOR_WORKS.map((w, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: {
              "@type": "SoftwareSourceCode",
              name: w.name,
              description: w.tagline,
              codeRepository: w.repo,
            },
          })),
        }}
      />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <PageBreadcrumb items={[{ label: "首页", href: "/" }, { label: "作者作品" }]} />
        <header className="mb-8 space-y-2 border-b border-border/60 pb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">作者作品</h1>
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            SkillNav 介绍的 AI 编程工具，作者自己也在天天用。下面是用这些工具做出来、已经开源的作品，源码都在
            <a href={AUTHOR_GITHUB} target="_blank" rel="noopener" className="px-1 text-foreground underline-offset-4 hover:underline">
              GitHub
            </a>
            ，欢迎试用、提 issue 或点个 Star。
          </p>
        </header>

        <div className="grid gap-4 md:grid-cols-2">
          {AUTHOR_WORKS.map((work) => (
            <WorkCard key={work.slug} work={work} />
          ))}
        </div>

        <section className="mt-12 rounded-xl bg-muted/30 px-4 py-6 text-sm leading-relaxed text-muted-foreground sm:px-6">
          <h2 className="text-base font-semibold text-foreground">在线小工具</h2>
          <p className="mt-2">
            Markdown 转 Word、公文格式化、SVG 转 PNG、提示词组合器和装机自助台不用安装，在
            <Link href="/tools" className="px-1 text-foreground underline-offset-4 hover:underline">
              工具箱
            </Link>
            里直接打开。每天的 AI 工具动态见
            <Link href="/daily" className="px-1 text-foreground underline-offset-4 hover:underline">
              每日简报
            </Link>
            。
          </p>
        </section>
      </div>
    </>
  );
}
