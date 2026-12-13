import Link from "next/link";
import { Mail } from "lucide-react";
import { SubscribeForm } from "@/components/newsletter/subscribe-form";

interface InlineNewsletterCtaProps {
  /** Where the card sits, for analytics (e.g. "article", "weekly", "daily_detail"). */
  source: string;
}

export function InlineNewsletterCta({ source }: InlineNewsletterCtaProps) {
  return (
    <div className="rounded-lg ring-1 ring-gray-950/10 bg-primary/5 px-6 py-6 dark:ring-gray-50/10">
      <div className="flex items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
          <Mail className="size-4 text-primary" />
        </div>
        <div className="flex-1">
          <p className="font-medium">每天一封 AI 日报，发到你的邮箱</p>
          <p className="mt-1 text-sm text-muted-foreground">
            新出的 AI 工具、模型和值得读的文章，中文精选。
            <Link href="/daily" className="ml-1 text-primary hover:underline">
              看往期
            </Link>
          </p>
          <SubscribeForm source={source} className="mt-3" />
        </div>
      </div>
    </div>
  );
}
