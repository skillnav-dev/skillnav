import Link from "next/link";
import { Mail } from "lucide-react";
import { siteConfig } from "@/lib/constants";
import { SubscribeForm } from "@/components/newsletter/subscribe-form";

export function NewsletterCta() {
  return (
    <section className="py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-2xl bg-primary/5 px-6 py-12 sm:px-12">
          <div className="mx-auto max-w-xl text-center">
            <div className="mb-4 inline-flex items-center justify-center rounded-full bg-primary/10 p-3">
              <Mail className="size-6 text-primary" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              订阅 SkillNav AI 日报
            </h2>
            <p className="mt-3 text-muted-foreground">
              每天一封邮件：新出的 AI 工具、模型和值得读的文章，中文精选。
            </p>
            <SubscribeForm source="home" centered className="mx-auto mt-6 max-w-md text-left" />
            <p className="mt-4 text-sm text-muted-foreground">
              也可以{" "}
              <Link href="/daily" className="text-primary hover:underline">
                先看往期日报
              </Link>
              {" "}或{" "}
              <a
                href={siteConfig.links.twitter}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                关注 @skillnav_dev
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
