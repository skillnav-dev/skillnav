import type { Metadata } from "next";
import Link from "next/link";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd, FAQJsonLd, JsonLd } from "@/components/shared/json-ld";
import { ToolDirectoryCard } from "@/components/tools/tool-directory-card";
import { DIRECTORY_TOOLS, TOOL_GROUPS, getToolsByGroup } from "@/data/tool-directory";
import { siteConfig } from "@/lib/constants";

const url = `${siteConfig.url}/tools`;
const title = "免费在线工具：API 费用计算、Markdown 转 Word、公文格式化";
const description =
  "SkillNav 工具箱：大模型 API 费用计算器、Markdown 转 Word / PDF、GB/T 9704 公文格式化、SVG 转 PNG、提示词组合器和装机自助台。打开即用，免注册，文件只在浏览器里处理。";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title, description, url, type: "website" },
};

const faq = [
  {
    question: "这些工具要注册或付费吗？",
    answer: "不用。所有工具打开即用，不需要登录，也不收费。",
  },
  {
    question: "上传的文件会传到服务器吗？",
    answer:
      "文档转换、公文格式化和 SVG 转 PNG 都在你的浏览器里完成，文件不会上传。费用计算器同样只在本地计算，不保存你填的数字。",
  },
  {
    question: "为什么有的工具在 tools.skillnav.dev 或 hub.skillnav.dev？",
    answer:
      "文档类小工具和装机自助台是独立部署的静态站点，放在 SkillNav 的子域名下，打开更快；入口统一收在这一页。",
  },
];

export default function ToolsIndexPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "工具", href: "/tools" },
        ]}
      />
      <FAQJsonLd questions={faq} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "SkillNav 工具箱",
          itemListElement: DIRECTORY_TOOLS.map((t, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: t.name,
            url: t.host === "site" ? `${siteConfig.url}${t.href}` : t.href,
          })),
        }}
      />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <PageBreadcrumb items={[{ label: "首页", href: "/" }, { label: "工具" }]} />
        <header className="mb-8 space-y-2 border-b border-border/60 pb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">SkillNav 工具箱</h1>
          <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
            用 AI 干活时常要顺手处理的事：算模型账单、把 AI 写的 Markdown 变成 Word 或公文、导出图片、配好新电脑。
            共 {DIRECTORY_TOOLS.length} 个工具，打开即用，免注册。
          </p>
        </header>

        <div className="space-y-10">
          {TOOL_GROUPS.map((group) => {
            const items = getToolsByGroup(group.id);
            if (items.length === 0) return null;
            return (
              <section key={group.id} aria-labelledby={`group-${group.id}`}>
                <h2 id={`group-${group.id}`} className="text-lg font-semibold text-foreground">
                  {group.title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{group.description}</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((tool) => (
                    <ToolDirectoryCard key={tool.slug} tool={tool} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <section className="mt-12 rounded-xl bg-muted/30 px-4 py-6 text-sm leading-relaxed text-muted-foreground sm:px-6">
          <h2 className="text-base font-semibold text-foreground">工具之外</h2>
          <p className="mt-2">
            每天的 AI 工具与模型动态看
            <Link href="/daily" className="px-1 text-foreground underline-offset-4 hover:underline">
              每日简报
            </Link>
            ，选模型看
            <Link href="/models" className="px-1 text-foreground underline-offset-4 hover:underline">
              模型价格与免费额度
            </Link>
            。这些工具和桌面应用都出自 SkillNav 作者，开源作品见
            <Link href="/works" className="px-1 text-foreground underline-offset-4 hover:underline">
              作者作品
            </Link>
            。
          </p>
        </section>

        <section className="mt-10 space-y-3 text-sm text-muted-foreground">
          <h2 className="text-lg font-semibold text-foreground">常见问题</h2>
          {faq.map((f) => (
            <div key={f.question}>
              <h3 className="font-medium text-foreground">{f.question}</h3>
              <p className="mt-1 leading-relaxed">{f.answer}</p>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
