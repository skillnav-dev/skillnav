import type { CatalogModel } from "@/data/model-catalog";
import type { LeaderboardDomain } from "../leaderboard-types";
import { formatContext, formatUsd } from "../model-detail/model-text";

/**
 * Data-driven facts for a model pair, rebuilt from the catalog on every
 * build so they stay true after the daily price / leaderboard sync. The
 * hand-written verdict lives in src/data/model-compare-pairs*.ts.
 */

function ratio(x: number, y: number): string {
  const r = x / y;
  return r >= 10 ? `${Math.round(r)} 倍` : `${r.toFixed(1)} 倍`;
}

/** "A 便宜 / B 便宜" sentence for one price kind. */
function priceFact(kind: string, a: CatalogModel, b: CatalogModel, pa?: number, pb?: number) {
  if (pa === undefined || pb === undefined) return null;
  if (pa === pb) return `${kind}价相同，都是每百万 token ${formatUsd(pa)}。`;
  if (pa === 0 || pb === 0) {
    const free = pa === 0 ? a : b;
    return `${free.name} ${kind}免费。`;
  }
  const [cheap, dear, pc, pd] = pa < pb ? [a, b, pa, pb] : [b, a, pb, pa];
  return `${kind}价 ${cheap.name} 更便宜（${formatUsd(pc)} 对 ${formatUsd(pd)}），${dear.name} 是它的 ${ratio(pd, pc)}。`;
}

export function compareFacts(
  a: CatalogModel,
  b: CatalogModel,
  domains: LeaderboardDomain[],
): string[] {
  const facts: string[] = [];
  const la = a.leaderboard;
  const lb = b.leaderboard;

  if (la && lb) {
    const diff = la.score - lb.score;
    if (Math.abs(diff) < 1) {
      facts.push(`综合分几乎打平：${a.name} ${la.score.toFixed(1)}，${b.name} ${lb.score.toFixed(1)}。`);
    } else {
      const [hi, lo] = diff > 0 ? [a, b] : [b, a];
      facts.push(
        `综合分 ${hi.name} 高 ${Math.abs(diff).toFixed(1)} 分（${hi.leaderboard!.score.toFixed(1)} 对 ${lo.leaderboard!.score.toFixed(1)}）。`,
      );
    }

    const wins = { a: [] as string[], b: [] as string[] };
    for (const d of domains) {
      const da = la.domains[d.id];
      const db = lb.domains[d.id];
      if (!da.evals || !db.evals || Math.abs(da.score - db.score) < 1) continue;
      (da.score > db.score ? wins.a : wins.b).push(d.label);
    }
    if (wins.a.length) facts.push(`${a.name} 领先的领域：${wins.a.join("、")}。`);
    if (wins.b.length) facts.push(`${b.name} 领先的领域：${wins.b.join("、")}。`);
  } else if (la || lb) {
    const missing = la ? b : a;
    facts.push(`${missing.name} 暂无足够的第三方评测数据，能力分只能单边参考。`);
  }

  const inFact = priceFact("输入", a, b, a.pricing?.prompt, b.pricing?.prompt);
  const outFact = priceFact("输出", a, b, a.pricing?.completion, b.pricing?.completion);
  if (inFact) facts.push(inFact);
  if (outFact) facts.push(outFact);

  const ca = a.pricing?.contextLength;
  const cb = b.pricing?.contextLength;
  if (ca && cb && formatContext(ca) !== formatContext(cb)) {
    const big = ca > cb ? a : b;
    facts.push(
      `上下文窗口 ${big.name} 更大（${formatContext(Math.max(ca, cb))} 对 ${formatContext(Math.min(ca, cb))}）。`,
    );
  }

  if (a.isChinese !== b.isChinese) {
    const cn = a.isChinese ? a : b;
    facts.push(`${cn.name} 是国产模型，国内可直接开通和人民币付费。`);
  }
  return facts;
}

export function compareTitle(a: CatalogModel, b: CatalogModel): string {
  return `${a.name} vs ${b.name}`;
}

export function compareDescription(a: CatalogModel, b: CatalogModel, verdict: string): string {
  return `${a.name} 和 ${b.name} 哪个好？${verdict} 并排对比 API 价格、上下文、五个领域评测分、免费额度和国内可用性。`;
}

export function compareFaq(
  a: CatalogModel,
  b: CatalogModel,
  config: { verdict: string; pickA: string; pickB: string },
): { question: string; answer: string }[] {
  const faq = [
    { question: `${a.name} 和 ${b.name} 哪个好？`, answer: config.verdict },
    {
      question: `什么情况选 ${a.name}，什么情况选 ${b.name}？`,
      answer: `选 ${a.name}：${config.pickA} 选 ${b.name}：${config.pickB}`,
    },
  ];
  const pa = a.pricing;
  const pb = b.pricing;
  if (pa && pb && !pa.isFree && !pb.isFree) {
    faq.push({
      question: `${a.name} 和 ${b.name} API 价格差多少？`,
      answer: `按 OpenRouter 公开价格，${a.name} 输入 / 输出每百万 token ${formatUsd(pa.prompt)} / ${formatUsd(pa.completion)}，${b.name} 是 ${formatUsd(pb.prompt)} / ${formatUsd(pb.completion)}。官方直连价格可能不同，以官方价格页为准。`,
    });
  }
  return faq;
}
