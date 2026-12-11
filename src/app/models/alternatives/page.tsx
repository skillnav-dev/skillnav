import type { Metadata } from "next";
import Link from "next/link";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { ALTERNATIVE_TARGETS } from "@/data/model-alternatives";
import { siteConfig } from "@/lib/constants";

export const revalidate = 86400;

const title = "ChatGPT、Claude、Cursor 等国内替代品";
const description =
  "ChatGPT、Claude、Gemini、GPT API、Cursor、Claude Code、OpenRouter 在国内用不了或太贵时的替代选择，按每日评测和价格数据排序，附国内开通方式。";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${siteConfig.url}/models/alternatives` },
  openGraph: { title, description, url: `${siteConfig.url}/models/alternatives`, type: "website" },
};

export default function AlternativesIndexPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
          { name: "替代品", href: "/models/alternatives" },
        ]}
      />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageBreadcrumb items={[{ label: "首页", href: "/" }, { label: "模型", href: "/models" }, { label: "替代品" }]} />
        <header className="mb-6 space-y-2 border-b border-border/60 pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">国内替代品</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{description}</p>
        </header>
        <ul className="grid gap-3 sm:grid-cols-2">
          {ALTERNATIVE_TARGETS.map((t) => (
            <li key={t.slug}>
              <Link
                href={`/models/alternatives/${t.slug}`}
                className="block space-y-1 rounded-lg border border-border/60 px-4 py-3 transition-colors hover:bg-muted/30"
              >
                <span className="font-medium text-foreground">{t.question}</span>
                <p className="text-sm text-muted-foreground">{t.why[0]}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
