// Only compare like-for-like OpenRouter IDs, never infer a launch from list membership.
export const priceDay = t => new Date(Date.parse(t) + 28800000).toISOString().slice(0,10);
function amount(v) {
  if (typeof v !== "number" && (typeof v !== "string" || !v.trim())) return null;
  return Number.isFinite(+v) && +v >= 0 ? +v : null;
}
const million = n => Number((n * 1e6).toPrecision(12));
export function billing(p) {
  const input = amount(p?.prompt), output = amount(p?.completion);
  const request = p?.request === undefined ? 0 : amount(p.request);
  if (input === null || output === null || request === null) return null;
  // Unknown or ancillary charges on a zero-token offer cannot prove free access.
  const zero = !input && !output;
  if (zero && !request && Object.values(p).some(x => amount(x) !== 0)) return null;
  return {promptPerMillion: million(input), completionPerMillion: million(output),
    isFree: zero && !request, ...(request ? {requestUsd: request} : {})};
}

export function comparePrices(before, after) {
  const from = priceDay(before.updatedAt), to = priceDay(after.updatedAt);
  if (Date.parse(to) - Date.parse(from) !== 86400000) return null;
  const old = new Map(before.models.map(m => [m.id,m]));
  const changes = [];
  let compared = 0;
  for (const m of after.models) {
    const a = old.get(m.id);
    if (!a || a.requestUsd || m.requestUsd) continue;
    const prices = [a.promptPerMillion,a.completionPerMillion,m.promptPerMillion,m.completionPerMillion];
    if (!prices.every(v => Number.isFinite(v) && v >= 0)) continue;
    compared++;
    if (prices[0] !== prices[2] || prices[1] !== prices[3])
      changes.push({id:m.id,prices});
  }
  changes.sort((a,b) => Number(a.id.includes(":")) - Number(b.id.includes(":")) || a.id.localeCompare(b.id));
  return compared ? {from,to,compared,changes} : null;
}

// Freeze the first successful comparison for a Beijing day. Subsequent syncs
// may update live prices but must not change the figures behind an issue.
export function extendHistory(history, before, after) {
  const row = comparePrices(before, after);
  if (!row || history.some(h => h.to === row.to)) return history;
  return [...history,row].slice(-90);
}
