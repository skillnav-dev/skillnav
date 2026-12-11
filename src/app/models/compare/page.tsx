import type { Metadata } from "next";
import Link from "next/link";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { compareTitle } from "@/components/models/compare/compare-text";
import { getComparePairs, type ModelComparePair } from "@/data/model-compare";
import { siteConfig } from "@/lib/constants";

export const revalidate = 86400;

const title = "大模型对比：哪个好？热门模型两两对比";
const description =
  "Claude、GPT、Gemini、DeepSeek、Kimi、通义千问、智谱 GLM 等热门大模型两两对比：一句话结论、适合谁，并排看 API 价格、上下文、五个领域评测分、免费额度和国内可用性。";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${siteConfig.url}/models/compare` },
  openGraph: { title, description, url: `${siteConfig.url}/models/compare`, type: "website" },
};

const GROUPS: { id: string; label: string; test: (p: ModelComparePair) => boolean }[] = [
  { id: "cn-vs-global", label: "国产 vs 海外", test: (p) => p.a.isChinese !== p.b.isChinese },
  { id: "cn", label: "国产模型互比", test: (p) => p.a.isChinese && p.b.isChinese },
  { id: "global", label: "海外旗舰互比", test: (p) => !p.a.isChinese && !p.b.isChinese },
];

export default function ModelCompareIndexPage() {
  const pairs = getComparePairs();

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
          { name: "模型对比", href: "/models/compare" },
        ]}
      />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <PageBreadcrumb
          items={[
            { label: "首页", href: "/" },
            { label: "模型", href: "/models" },
            { label: "模型对比" },
          ]}
        />
        <header className="mb-8 space-y-2 border-b border-border/60 pb-5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">大模型对比</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            选型最后一步：两个模型放一起看。每组都有编辑写的一句话结论和适合谁，价格、上下文和评测分随每日同步更新。
            想看全部模型的排名，去
            <Link href="/models/leaderboard" className="px-1 text-foreground underline-offset-4 hover:underline">
              模型综合榜
            </Link>
            。
          </p>
        </header>

        <div className="space-y-10">
          {GROUPS.map((g) => {
            const items = pairs.filter(g.test);
            if (items.length === 0) return null;
            return (
              <section key={g.id} className="space-y-3">
                <h2 className="text-lg font-semibold text-foreground">{g.label}</h2>
                <ul className="grid gap-3 md:grid-cols-2">
                  {items.map((p) => (
                    <li key={p.slug}>
                      <Link
                        href={`/models/compare/${p.slug}`}
                        className="block h-full rounded-lg border border-border/60 px-4 py-3 transition-colors hover:bg-muted/20"
                      >
                        <div className="text-sm font-medium text-foreground">{compareTitle(p.a, p.b)}</div>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                          {p.config.verdict}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
