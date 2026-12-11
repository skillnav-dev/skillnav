import type { Metadata } from "next";
import Link from "next/link";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { getFreeTokenItems } from "@/data/free-tokens";
import { siteConfig } from "@/lib/constants";

export const metadata: Metadata = {
  title: "推广链接说明",
  description: "SkillNav 上哪些链接是推广链接、怎么标注、会不会影响价格和排名。",
  alternates: { canonical: `${siteConfig.url}/about/affiliate` },
};

export default function AffiliateDisclosurePage() {
  const affiliates = getFreeTokenItems().filter((item) => item.isAffiliate);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageBreadcrumb
        items={[
          { label: "首页", href: "/" },
          { label: "关于", href: "/about" },
          { label: "推广链接说明" },
        ]}
      />
      <h1 className="mb-6 text-2xl font-semibold tracking-tight text-foreground">推广链接说明</h1>
      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground">
        <p>
          SkillNav 的模型价格、免费额度、模型详情和厂商价格页面里，有一部分「去开通」「去领」链接是推广链接。
          你通过推广链接注册或开通，平台可能给 SkillNav 返佣，这部分收入用来维持数据同步和站点运营。
        </p>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">我们怎么做</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>每个推广链接旁边都标有「推广」两个字。</li>
            <li>推广链接打开的是平台官方页面，价格和优惠以平台页面为准。</li>
            <li>综合榜排名只看第三方公开评测，和有没有推广链接无关；价格只用来算性价比。</li>
            <li>推广链接在网页里带 rel=&quot;sponsored&quot; 标记，搜索引擎能识别。</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-semibold text-foreground">目前有推广链接的平台</h2>
          <ul className="list-disc space-y-1 pl-5">
            {affiliates.map((item) => (
              <li key={item.id} className="text-foreground">
                {item.provider}
              </li>
            ))}
          </ul>
          <p>这份名单跟站点数据同步，新增或撤下推广链接时这里会一起变。</p>
        </section>

        <p>
          有问题可以在
          <Link href="/about" className="px-1 text-foreground underline-offset-4 hover:underline">
            关于页
          </Link>
          找到联系方式。
        </p>
      </div>
    </div>
  );
}
