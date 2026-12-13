"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { trackEvent } from "@/lib/track";

const MESSAGES: Record<string, { ok: boolean; title: string; body: string }> = {
  confirmed: {
    ok: true,
    title: "订阅成功",
    body: "从下一期开始，日报会发到你的邮箱。想停的话，任何一封邮件底部都能一键退订。",
  },
  expired: {
    ok: false,
    title: "确认链接已失效",
    body: "链接超过 48 小时或不完整。在下面重新填一次邮箱就好。",
  },
  error: {
    ok: false,
    title: "这次没订上",
    body: "是我们这边出了问题，请稍后在下面重新填一次邮箱。",
  },
};

/** Shows the result of the confirm link (?status=…) on /newsletter. */
export function ConfirmStatus() {
  const params = useSearchParams();
  const status = params.get("status") ?? "";
  const message = MESSAGES[status];

  useEffect(() => {
    if (status === "confirmed") {
      trackEvent("newsletter_confirmed", { source: params.get("from") ?? "unknown" });
    }
  }, [status, params]);

  if (!message) return null;
  const Icon = message.ok ? CheckCircle2 : CircleAlert;
  return (
    <div
      role="status"
      className="mb-8 flex items-start gap-3 rounded-lg bg-muted/50 p-4 ring-1 ring-gray-950/10 dark:ring-gray-50/10"
    >
      <Icon className={message.ok ? "mt-0.5 size-5 text-primary" : "mt-0.5 size-5 text-destructive"} />
      <div>
        <p className="font-medium">{message.title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{message.body}</p>
      </div>
    </div>
  );
}
