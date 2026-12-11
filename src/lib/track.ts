/**
 * Client-side Umami event tracking. No-op when the Umami script is absent
 * (e.g. NEXT_PUBLIC_UMAMI_WEBSITE_ID unset in local dev).
 */
type UmamiData = Record<string, string | number | boolean>;

declare global {
  interface Window {
    umami?: { track: (event: string, data?: UmamiData) => void };
  }
}

export function trackEvent(event: string, data?: UmamiData): void {
  if (typeof window === "undefined") return;
  try {
    window.umami?.track(event, data);
  } catch {
    // Analytics must never break the UI
  }
  if (event.endsWith("_outbound_click")) recordOutboundClick(event, data);
}

/**
 * Outbound clicks also go to our own DB (via /api/track/click), because the
 * Umami Cloud API that would let scripts read them needs a paid plan.
 * sendBeacon survives the page navigating away to the target site.
 */
function recordOutboundClick(event: string, data?: UmamiData): void {
  try {
    const payload = JSON.stringify({
      ...data,
      event,
      path: window.location.pathname,
    });
    navigator.sendBeacon?.(
      "/api/track/click",
      new Blob([payload], { type: "application/json" }),
    );
  } catch {
    // Analytics must never break the UI
  }
}
