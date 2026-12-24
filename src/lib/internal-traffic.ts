import { classify } from "./traffic.mjs";

export function skipAnalytics() {
  if (typeof window === "undefined" || location.hostname !== "skillnav.dev" ||
      navigator.webdriver || /^\/admin(?:\/|$)/.test(location.pathname)) return true;
  try {
    const kind = classify(navigator.userAgent, /(?:^|;\s*)sn_internal=1(?:;|$)/.test(document.cookie))[0];
    return kind !== "browser";
  } catch { return true; }
}
