import type { Metadata } from "next";
import Link from "next/link";
import { PageBreadcrumb } from "@/components/shared/page-breadcrumb";
import { siteConfig } from "@/lib/constants";

export const metadata: Metadata = {
  title: "隐私政策",
  description: "SkillNav 收集哪些数据、怎么用、交给了哪些第三方服务，以及你可以怎么做。",
  alternates: { canonical: `${siteConfig.url}/privacy` },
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

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageBreadcrumb
        items={[
          { label: "首页", href: "/" },
          { label: "隐私政策" },
        ]}
      />
      <h1 className="mb-2 text-2xl font-semibold tracking-tight text-foreground">隐私政策</h1>
      <p className="mb-6 text-xs text-muted-foreground">最后更新：{UPDATED_AT}</p>
      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground">
        <p>
          SkillNav（{siteConfig.url}）是一个公开的 AI 工具与资讯站。浏览本站不需要注册账号，我们也不提供账号系统。
          这页说明我们会收集哪些数据、怎么用。
        </p>

        <Section title="我们收集的数据">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <span className="text-foreground">访问统计</span>：使用 Cloudflare Web Analytics
              统计页面浏览量、访问次数、来源网站、设备类型和国家/地区。它不使用 Cookie，不做跨站追踪，我们看到的是汇总数据，无法识别到具体个人。
            </li>
            <li>
              <span className="text-foreground">出站点击</span>：当你点击「去领」「去试用」等外部链接时，我们记录一条匿名点击（点击的平台、所在页面路径、是否推广链接、时间），用来了解哪些入口有用。这条记录不含 IP、账号或任何能识别你的信息。
            </li>
            <li>
              <span className="text-foreground">服务器日志</span>：网站托管在 Cloudflare，Cloudflare 会为安全和防攻击按其政策处理请求信息（如 IP 地址）。我们自己不保存这些日志。
            </li>
            <li>
              <span className="text-foreground">本地偏好</span>：深色/浅色主题等界面偏好只保存在你自己浏览器的本地存储里，不会上传。
            </li>
          </ul>
        </Section>

        <Section title="第三方服务">
          <ul className="list-disc space-y-1 pl-5">
            <li>Cloudflare：网站托管、CDN 和访问统计。</li>
            <li>Supabase：存放站点内容和上面的匿名点击记录。</li>
            <li>
              Giscus（基于 GitHub Discussions）：部分页面底部的评论区。只有你主动用 GitHub 账号登录并评论时，GitHub 才会处理你的账号信息，适用 GitHub 的隐私政策。
            </li>
            <li>
              推广链接：部分模型平台链接是推广链接（页面上标有「推广」），点击后进入平台官网，之后的注册和购买由该平台按其隐私政策处理。详见
              <Link href="/about/affiliate" className="px-1 text-foreground underline-offset-4 hover:underline">
                推广链接说明
              </Link>
              。
            </li>
            <li>
              Google Search Console 等站长工具：只用于查看本站在搜索引擎中的收录和搜索表现，属于站点所有者自己的数据，不涉及访客个人信息。
            </li>
          </ul>
        </Section>

        <Section title="我们不做的事">
          <ul className="list-disc space-y-1 pl-5">
            <li>不出售、出租或交换任何访客数据。</li>
            <li>不投放基于个人画像的广告，不使用广告追踪 Cookie。</li>
            <li>不要求你提供姓名、邮箱、手机号等个人信息。</li>
          </ul>
        </Section>

        <Section title="变更与联系">
          <p>
            这份政策如有变更，会更新本页和上面的日期。有任何问题，可以通过
            <a
              href={siteConfig.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="px-1 text-foreground underline-offset-4 hover:underline"
            >
              GitHub
            </a>
            或
            <a
              href={siteConfig.links.twitter}
              target="_blank"
              rel="noopener noreferrer"
              className="px-1 text-foreground underline-offset-4 hover:underline"
            >
              X（Twitter）
            </a>
            联系我们。
          </p>
        </Section>
      </div>
    </div>
  );
}
