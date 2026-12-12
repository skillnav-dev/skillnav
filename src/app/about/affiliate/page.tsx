import type { Metadata } from "next";
import Link from "next/link";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { getLiveAffiliatePrograms } from "@/data/affiliate-programs";
import { getLiveOwnedProducts } from "@/data/owned-products";
import { siteConfig } from "@/lib/constants";

export const metadata: Metadata = {
  title: "推广链接说明",
  description: "SkillNav 上哪些链接是推广链接、怎么标注、会不会影响价格和排名。",
  alternates: {
    canonical: `${siteConfig.url}/about/affiliate`,
    languages: {
      "zh-CN": `${siteConfig.url}/about/affiliate`,
      en: `${siteConfig.url}/en/about/affiliate`,
    },
  },
};

const UPDATED_AT = "2026-12-12";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

export default function AffiliateDisclosurePage() {
  const programs = getLiveAffiliatePrograms();
  const owned = getLiveOwnedProducts();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageBreadcrumb
        items={[
          { label: "首页", href: "/" },
          { label: "关于", href: "/about" },
          { label: "推广链接说明" },
        ]}
      />
      <h1 className="mb-2 text-2xl font-semibold tracking-tight text-foreground">推广链接说明</h1>
      <p className="mb-6 text-xs text-muted-foreground">
        最后更新：{UPDATED_AT} ·{" "}
        <Link href="/en/about/affiliate" className="underline-offset-4 hover:underline">
          English
        </Link>
      </p>
      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground">
        <p>
          SkillNav 的模型价格、免费额度、模型详情、厂商价格和编程套餐等页面里，有一部分「去开通」「去领」链接是推广链接。
          你通过推广链接注册或开通，平台可能给 SkillNav 返佣，你支付的价格不会因此增加。这部分收入用来维持数据同步和站点运营。
        </p>

        <Section title="怎么标注">
          <ul className="list-disc space-y-1 pl-5">
            <li>每个推广链接旁边都标有「广告」，这是《互联网广告管理办法》对带购买链接的介绍和测评内容的要求。带推广链接的区块下方有一句说明，并链接到本页。</li>
            <li>推广链接打开的是平台官方页面，价格、额度和优惠以平台页面为准，可能随平台调整而变化。</li>
            <li>推广链接在网页里带 rel=&quot;sponsored&quot; 标记，搜索引擎能识别。</li>
            {owned.length > 0 && <li>SkillNav 运营方自己的产品标「自营」，和推广链接分开标注。</li>}
          </ul>
        </Section>

        <Section title="推广不影响收录和排名">
          <ul className="list-disc space-y-1 pl-5">
            <li>综合榜排名只看第三方公开评测；价格只用来算性价比。</li>
            <li>免费额度、编程套餐和替代品的推荐只看额度、价格和可用条件。</li>
            <li>
              一个平台有没有推广计划，不影响它能不能被收录，也不影响排在第几。没有推广计划的平台照样收录，只是不挂「广告」标。
            </li>
          </ul>
        </Section>

        <Section title="目前有推广链接的平台">
          {programs.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5">
              {programs.map((p) => (
                <li key={p.id} className="text-foreground">
                  {p.vendor}
                  <span className="pl-1 text-muted-foreground">（{p.program}）</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>目前没有。</p>
          )}
          <p>这份名单跟站点数据同步，新增或撤下推广链接时这里会一起变。</p>
        </Section>

        {owned.length > 0 && (
          <Section title="自营产品">
            <p>以下产品由 SkillNav 运营方自己经营。站内推荐它们时标「自营」，不计入任何排名和推荐。</p>
            <ul className="list-disc space-y-1 pl-5">
              {owned.map((o) => (
                <li key={o.id} className="text-foreground">
                  {o.name}
                  <span className="pl-1 text-muted-foreground">（{o.tagline}）</span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="赞助">
          <p>
            SkillNav 目前不接受付费收录、付费排名或赞助内容。以后如果接受赞助，会单独标注「赞助」并写明赞助方，同样不进入任何排序。
          </p>
        </Section>

        <Section title="点击记录">
          <p>
            点击推广链接和其他外部链接时，我们记录一条不含个人信息的点击（平台、所在页面、是否推广链接、时间），用来了解哪些入口有用。详见
            <Link href="/privacy" className="px-1 text-foreground underline-offset-4 hover:underline">
              隐私政策
            </Link>
            。
          </p>
        </Section>

        <Section title="联系我们">
          <p>
            对推广标注或内容有疑问，或发现信息有误，请写信到{" "}
            <a href="mailto:hello@skillnav.dev" className="text-foreground underline-offset-4 hover:underline">
              hello@skillnav.dev
            </a>
            。
          </p>
        </Section>
      </div>
    </div>
  );
}
