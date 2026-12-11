/**
 * Scoring for the /models/leaderboard sync.
 *
 * A simplified take on a latent-ability (IRT-style) scale:
 * 1. Each benchmark score is transformed (logit for pass rates, linear for Elo-like, signed log for $).
 * 2. Alternate: fit each benchmark as x = a + s·θ over models that took it; then re-estimate each
 *    model's θ from its own benchmarks (domain-weighted). Missing benchmarks add or subtract nothing.
 * 3. Domain score = domain mean shrunk toward the model's overall level (prior weight 1 benchmark).
 * 4. Overall = weighted sum of domain scores, shown as 50 + 15·z over the reference set.
 */

const CLIP = 0.01;

export function transformValue(raw, kind) {
  if (!Number.isFinite(raw)) return null;
  if (kind === "logit") {
    const p = Math.min(1 - CLIP, Math.max(CLIP, raw));
    return Math.log(p / (1 - p));
  }
  if (kind === "signedLog") return Math.sign(raw) * Math.log1p(Math.abs(raw));
  return raw;
}

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs) => {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, xs.length - 1));
};

/**
 * @param {Map<string, Map<string, number>>} values model key → (benchmark id → transformed value)
 * @param {Array<{id:string, domain:string}>} benchmarks
 * @param {Array<{id:string, weight:number}>} domains
 * @param {Set<string>} referenceKeys models used to anchor the scale
 */
export function fitAbilities(values, benchmarks, domains, referenceKeys) {
  const weightOf = Object.fromEntries(domains.map((d) => [d.id, d.weight]));
  const keys = [...values.keys()];
  const params = new Map(); // benchmark id → { a, s, sigma }

  // Init θ from per-benchmark z-scores.
  const zParams = new Map();
  for (const b of benchmarks) {
    const xs = keys.map((k) => values.get(k).get(b.id)).filter((v) => v != null);
    if (xs.length >= 3) zParams.set(b.id, { a: mean(xs), s: sd(xs) || 1, sigma: 1 });
  }
  let theta = estimateThetas(values, benchmarks, weightOf, zParams, null);

  for (let iter = 0; iter < 40; iter++) {
    params.clear();
    for (const b of benchmarks) {
      const pts = keys
        .map((k) => [theta.get(k), values.get(k).get(b.id)])
        .filter(([t, v]) => t != null && v != null);
      if (pts.length < 5) continue;
      const tm = mean(pts.map((p) => p[0]));
      const xm = mean(pts.map((p) => p[1]));
      let cov = 0;
      let varT = 0;
      for (const [t, v] of pts) {
        cov += (t - tm) * (v - xm);
        varT += (t - tm) ** 2;
      }
      const s = varT > 0 ? cov / varT : 0;
      if (!(s > 0)) continue; // non-discriminating benchmark: paused
      const a = xm - s * tm;
      const resid = pts.map(([t, v]) => (v - a - s * t) / s);
      params.set(b.id, { a, s, sigma: Math.max(0.15, sd(resid)) });
    }
    theta = estimateThetas(values, benchmarks, weightOf, params, theta);
    // Re-anchor: reference models have mean 0, sd 1.
    const ref = [...referenceKeys].map((k) => theta.get(k)).filter((v) => v != null);
    const m = mean(ref);
    const s = sd(ref) || 1;
    for (const k of keys) if (theta.get(k) != null) theta.set(k, (theta.get(k) - m) / s);
  }
  return { theta, params };
}

/** Per-benchmark ability estimate u = (x - a)/s, clipped around the previous θ to cap outliers. */
function abilityFrom(value, p, prev) {
  let u = (value - p.a) / p.s;
  if (prev != null) u = Math.min(prev + 3 * p.sigma, Math.max(prev - 3 * p.sigma, u));
  return u;
}

function estimateThetas(values, benchmarks, weightOf, params, prevTheta) {
  const theta = new Map();
  for (const [key, row] of values) {
    const byDomain = groupByDomain(row, benchmarks, params, prevTheta?.get(key));
    let num = 0;
    let den = 0;
    for (const [domain, us] of byDomain) {
      num += weightOf[domain] * mean(us);
      den += weightOf[domain];
    }
    theta.set(key, den > 0 ? num / den : null);
  }
  return theta;
}

function groupByDomain(row, benchmarks, params, prev) {
  const byDomain = new Map();
  for (const b of benchmarks) {
    const v = row.get(b.id);
    const p = params.get(b.id);
    if (v == null || !p) continue;
    if (!byDomain.has(b.domain)) byDomain.set(b.domain, []);
    byDomain.get(b.domain).push(abilityFrom(v, p, prev));
  }
  return byDomain;
}

/** Final domain and overall scores on the 50 ± 15 display scale. */
export function scoreModels(values, benchmarks, domains, referenceKeys) {
  const { theta, params } = fitAbilities(values, benchmarks, domains, referenceKeys);
  const raw = new Map();
  for (const [key, row] of values) {
    const g = theta.get(key);
    if (g == null) continue;
    const byDomain = groupByDomain(row, benchmarks, params, g);
    const domainScores = {};
    let overall = 0;
    for (const d of domains) {
      const us = byDomain.get(d.id) || [];
      const shrunk = (us.reduce((a, b) => a + b, 0) + g) / (us.length + 1);
      domainScores[d.id] = { z: shrunk, n: us.length };
      overall += d.weight * shrunk;
    }
    raw.set(key, { overall, domainScores });
  }
  // Display scale: reference models average 50, 1 SD = 15 points.
  const ref = [...referenceKeys].map((k) => raw.get(k)?.overall).filter((v) => v != null);
  const m = mean(ref);
  const s = sd(ref) || 1;
  const toDisplay = (z) => Math.round((50 + (15 * (z - m)) / s) * 10) / 10;
  const out = new Map();
  for (const [key, r] of raw) {
    const domainsOut = {};
    for (const [id, { z, n }] of Object.entries(r.domainScores)) {
      domainsOut[id] = { score: toDisplay(z), evals: n };
    }
    out.set(key, { score: toDisplay(r.overall), domains: domainsOut });
  }
  return { scores: out, activeBenchmarks: new Set(params.keys()) };
}
