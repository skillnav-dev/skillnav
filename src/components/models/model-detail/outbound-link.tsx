"use client";

import { ExternalLink } from "lucide-react";
import { trackEvent } from "@/lib/track";

interface OutboundLinkProps {
  href: string;
  children: React.ReactNode;
  /** Where the click came from, e.g. "model_detail" or "provider_page" */
  source: string;
  provider: string;
  item: string;
  isAffiliate?: boolean;
  className?: string;
}

// Same event as the /models workbench so outbound clicks report in one place.
export function OutboundLink({
  href,
  children,
  source,
  provider,
  item,
  isAffiliate = false,
  className,
}: OutboundLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel={isAffiliate ? "sponsored noopener noreferrer" : "noopener noreferrer"}
      onClick={() =>
        trackEvent("model_outbound_click", {
          tab: source,
          provider,
          model_or_item: item,
          is_affiliate: isAffiliate,
        })
      }
      className={
        className ??
        "inline-flex items-center gap-1 text-sm text-foreground underline-offset-4 hover:underline"
      }
    >
      {children}
      <ExternalLink className="size-3" />
    </a>
  );
}

export function AffiliateBadge() {
  return (
    <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-normal text-amber-600 dark:text-amber-400">
      推广
    </span>
  );
}
