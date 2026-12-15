"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface CopyButtonProps {
  text: string;
  label?: string;
  locale?: "zh" | "en";
  className?: string;
  /** Called after a successful copy (e.g. for analytics). */
  onCopy?: () => void;
}

type CopyStatus = "idle" | "copied" | "failed";

const SUCCESS_MS = 2000;
const FAILURE_MS = 5000;

const SUCCESS_MESSAGE = "已复制到剪贴板";
const FAILURE_VISIBLE = "复制失败，请手动复制";
const FAILURE_ANNOUNCE = "复制失败，请选中内容手动复制";

export function CopyButton(props: CopyButtonProps) {
  // Reset feedback and invalidate pending writes when switching commands.
  return <CopyAction key={props.text} {...props} />;
}

function CopyAction({ text, locale = "zh", label = locale === "en" ? "Copy" : "复制", className, onCopy }: CopyButtonProps) {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const requestIdRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    const requestId = ++requestIdRef.current;
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    setStatus("idle");
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      // Clipboard access may be unavailable or denied by the browser.
    }
    if (requestId !== requestIdRef.current) return;
    setStatus(ok ? "copied" : "failed");
    timerRef.current = setTimeout(
      () => setStatus("idle"),
      ok ? SUCCESS_MS : FAILURE_MS,
    );

    if (ok) {
      try {
        onCopy?.();
      } catch {
        // 上报出错不影响已成功的复制
      }
    }
  }

  const announcement =
    status === "copied"
      ? locale === "en" ? "Copied to clipboard" : SUCCESS_MESSAGE
      : status === "failed"
        ? locale === "en" ? "Copy failed. Select the text and copy it manually." : FAILURE_ANNOUNCE
        : "";

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={label}
        className={cn(
          "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
          className,
        )}
      >
        {status === "copied" ? (
          <Check className="size-4 text-green-500" aria-hidden="true" />
        ) : status === "failed" ? (
          <X className="size-4 text-destructive" aria-hidden="true" />
        ) : (
          <Copy className="size-4" aria-hidden="true" />
        )}
        {status === "failed" && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-full z-10 mt-1 whitespace-nowrap rounded-md border bg-popover px-2 py-1 text-xs font-normal text-destructive shadow-sm"
          >
            {locale === "en" ? "Copy failed. Copy manually." : FAILURE_VISIBLE}
          </span>
        )}
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </>
  );
}
