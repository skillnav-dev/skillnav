"use client";

import type { ReactNode } from "react";
import { trackEvent } from "@/lib/track";

interface TopicOutboundLinkProps {
  href: string;
  topic: string;
  kind: "model" | "free_token";
  target: string;
  isAffiliate?: boolean;
  className?: string;
  children: ReactNode;
}

export function TopicOutboundLink({
  href,
  topic,
  kind,
  target,
  isAffiliate = false,
  className,
  children,
}: TopicOutboundLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel={isAffiliate ? "sponsored noopener noreferrer" : "noopener noreferrer"}
      onClick={() =>
        trackEvent("topic_outbound_click", {
          topic,
          kind,
          target,
          is_affiliate: isAffiliate,
        })
      }
      className={className}
    >
      {children}
    </a>
  );
}
