// Session storage is scoped to this tab. Never generate a visitor identifier.
export function createInteractionGate(storage = () => window.sessionStorage, clock = Date.now) {
  const key = "sn:lastInteraction";
  let last = 0;
  return function firstInteraction() {
    const now = clock();
    try {
      const tab = storage();
      last = Math.max(last, Number(tab.getItem(key)) || 0);
      tab.setItem(key, String(now));
    } catch { /* Memory fallback when storage is unavailable. */ }
    const fresh = !last || now - last >= 1_800_000;
    last = now;
    return fresh;
  };
}
