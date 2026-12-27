"use client";

import { DestinationLink } from "@/components/shared/destination-link";
import { useEffect, useRef, type ReactNode } from "react";
import { trackEvent } from "@/lib/track";

export function TaskShortcut({ href, className, children }: { href: string; className: string; children: ReactNode }) {
  const start = useRef(0);
  useEffect(() => { start.current = performance.now(); }, []);
  return (
    <DestinationLink href={href} className={className} onClick={() => trackEvent("task_next", {
      destination: href, scope: "shortcut", seconds: Math.ceil((performance.now() - start.current) / 1000),
    })}>{children}</DestinationLink>
  );
}
