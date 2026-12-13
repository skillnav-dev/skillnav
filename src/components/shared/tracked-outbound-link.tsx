"use client";

import { trackEvent } from "@/lib/track";

interface TrackedOutboundLinkProps {
  href: string;
  children: React.ReactNode;
  /** Event name; must end with "_outbound_click" to be stored server-side */
  event: "tool_outbound_click" | "work_outbound_click";
  /** Page section the click came from, e.g. "tools_index" */
  source: string;
  item: string;
  className?: string;
}

// Clicks to our own sub-domains and repos, recorded like model outbound clicks
// so "tools share of traffic" can be read from the same table.
export function TrackedOutboundLink({
  href,
  children,
  event,
  source,
  item,
  className,
}: TrackedOutboundLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      onClick={() =>
        trackEvent(event, { tab: source, provider: new URL(href).host, model_or_item: item })
      }
      className={className}
    >
      {children}
    </a>
  );
}
