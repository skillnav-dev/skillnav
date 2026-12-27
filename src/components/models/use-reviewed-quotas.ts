"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { FreeTokenItem } from "@/data/free-tokens";
import { applyQuotaReview, beijingDayStart } from "@/lib/quota-review";

const today = () => beijingDayStart(Date.now());

function subscribe(notify: () => void) {
  let timer: number;
  function schedule() {
    window.clearTimeout(timer);
    const now = Date.now();
    timer = window.setTimeout(refresh, beijingDayStart(now) + 86_400_000 - now);
  }
  function refresh() {
    notify();
    schedule();
  }
  schedule();
  document.addEventListener("visibilitychange", refresh);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", refresh);
  };
}

// Hydrate from the server snapshot, then also check cached pages and tabs left open overnight.
export function useReviewedQuotas(items: FreeTokenItem[]) {
  const day = useSyncExternalStore(subscribe, today, () => 0);
  return useMemo(() => day ? items.map(item => applyQuotaReview(item, day)) : items, [items, day]);
}
