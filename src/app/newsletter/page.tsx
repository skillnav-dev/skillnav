import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Mail, Rss } from "lucide-react";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { SubscribeForm } from "@/components/newsletter/subscribe-form";
import { ConfirmStatus } from "@/components/newsletter/confirm-status";
import { siteConfig } from "@/lib/constants";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "订阅 AI 日报",
  description:
    "SkillNav AI 日报邮件版：每天一封，精选新出的 AI 工具、模型和值得读的文章，免费，一键退订。",
  openGraph: {
    title: "订阅 AI 日报 | SkillNav",
    description: "每天一封，精选新出的 AI 工具、模型和值得读的文章。",
    url: `${siteConfig.url}/newsletter`,
  },
  alternates: {
    canonical: `${siteConfig.url}/newsletter`,
  },
};

const POINTS = [
  "新出的 AI 工具、Skills 和 MCP，附一句话说清楚它能干什么",
  "模型发布、降价和免费额度变化",
  "当天值得读的英文资讯和论文，中文导读",
];

export default function NewsletterPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "订阅 AI 日报", href: "/newsletter" },
        ]}
      />
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <Suspense fallback={null}>
          <ConfirmStatus />
        </Suspense>

        <div className="inline-flex items-center justify-center rounded-full bg-primary/10 p-3">
          <Mail className="size-6 text-primary" />
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          订阅 SkillNav AI 日报
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          每天一封邮件，给中文开发者的 AI 工具与模型动态。
        </p>

        <ul className="mt-6 space-y-2 text-sm">
          {POINTS.map((point) => (
            <li key={point} className="flex gap-2">
              <span className="text-primary">•</span>
              <span>{point}</span>
            </li>
          ))}
        </ul>

        <SubscribeForm source="newsletter_page" className="mt-8" />

        <p className="mt-8 text-sm text-muted-foreground">
          填邮箱后会先收到一封确认邮件，点了才算订阅。我们只用这个地址发日报，不转给任何人。
          想先看看内容？
          <Link href="/daily" className="ml-1 text-primary hover:underline">
            往期日报
          </Link>
          ，或者用
          <Link
            href="/api/rss/daily"
            className="mx-1 inline-flex items-center gap-1 text-primary hover:underline"
          >
            <Rss className="size-3.5" />
            RSS
          </Link>
          订阅。
        </p>
      </div>
    </>
  );
}
