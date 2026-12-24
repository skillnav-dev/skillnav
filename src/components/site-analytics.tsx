"use client";

import { createInteractionGate } from "@/lib/interaction.mjs";
import Script from "next/script";
import { useEffect, useState } from "react";
import { skipAnalytics } from "@/lib/internal-traffic";

export function SiteAnalytics() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (skipAnalytics()) return;
    const timer = window.setTimeout(() => setEnabled(true), 0);
    const firstInteraction = createInteractionGate();
    function interact(event: Event) {
      if (!event.isTrusted || document.visibilityState !== "visible" || skipAnalytics()) return;
      if (firstInteraction()) navigator.sendBeacon?.("/api/traffic/engaged", "1");
    }
    const types = ["pointerdown", "keydown", "wheel"];
    types.forEach(type => window.addEventListener(type, interact, { passive: true }));
    return () => {
      clearTimeout(timer);
      types.forEach(type => window.removeEventListener(type, interact));
    };
  }, []);
  if (!enabled) return null;
  return (
    <>
        {/* Umami analytics — only loads when env var is set */}
        {process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID && (
          <Script
            src="https://cloud.umami.is/script.js"
            data-website-id={process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID}
            strategy="afterInteractive"
          />
        )}
        {/* Cloudflare Web Analytics — free visits/PV API for the traffic baseline */}
        {process.env.NEXT_PUBLIC_CF_BEACON_TOKEN && (
          <Script
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({
              token: process.env.NEXT_PUBLIC_CF_BEACON_TOKEN,
            })}
            strategy="afterInteractive"
          />
        )}
    </>
  );
}
