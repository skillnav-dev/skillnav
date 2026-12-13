"use client";

import { useState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trackEvent } from "@/lib/track";
import { cn } from "@/lib/utils";

type Status = "idle" | "sending" | "sent" | "error";

const ERROR_TEXT: Record<string, string> = {
  invalid_email: "邮箱格式好像不对，再检查一下？",
  not_configured: "邮件订阅还没开放，先用 RSS 或关注 X 吧。",
};
const FALLBACK_ERROR = "暂时没发出去，请稍后再试。";

interface SubscribeFormProps {
  /** Where the form sits, for analytics (e.g. "daily_list", "home"). */
  source: string;
  className?: string;
  /** Center the success message (for centered layouts). */
  centered?: boolean;
}

export function SubscribeForm({ source, className, centered }: SubscribeFormProps) {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    setError("");
    trackEvent("newsletter_submit", { source });
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source, website }),
      });
      if (res.ok) {
        setStatus("sent");
        trackEvent("newsletter_confirm_sent", { source });
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(ERROR_TEXT[data.error ?? ""] ?? FALLBACK_ERROR);
      setStatus("error");
      trackEvent("newsletter_error", { source, reason: data.error ?? "http" });
    } catch {
      setError(FALLBACK_ERROR);
      setStatus("error");
      trackEvent("newsletter_error", { source, reason: "network" });
    }
  }

  if (status === "sent") {
    return (
      <div
        role="status"
        className={cn(
          "flex items-start gap-2 text-sm",
          centered && "justify-center text-left",
          className,
        )}
      >
        <MailCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>
          确认邮件已发到 <span className="font-medium">{email}</span>
          ，点里面的链接就完成订阅。没收到的话，看看垃圾邮件或广告邮件文件夹。
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className={cn("w-full", className)} noValidate>
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor={`newsletter-email-${source}`} className="sr-only">
          邮箱地址
        </label>
        <Input
          id={`newsletter-email-${source}`}
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder="你的邮箱"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={status === "error" || undefined}
          className="bg-background sm:flex-1"
        />
        {/* Honeypot, hidden from people and screen readers */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          className="hidden"
        />
        <Button type="submit" disabled={status === "sending" || !email}>
          {status === "sending" && <Loader2 className="size-4 animate-spin" />}
          免费订阅
        </Button>
      </div>
      <p
        className={cn(
          "mt-2 text-xs",
          status === "error" ? "text-destructive" : "text-muted-foreground",
        )}
        aria-live="polite"
      >
        {status === "error" ? error : "每天一封，免费，邮件底部一键退订。"}
      </p>
    </form>
  );
}
