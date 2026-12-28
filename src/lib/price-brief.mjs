// Shared by the publisher, public pages, RSS and the brief API.
export function priceSection(date, history) {
  const point = history.find(h => h.to === date);
  const source = "OpenRouter · " + date + " 站内快照";
  const href = "/models";
  if (!point) return {title:"模型价格速览", href, source,
    summary:"缺少相邻日期的可比报价，暂不判断涨跌。请核对完整型号和计费单位。"};
  const n = point.changes.length;
  const title = n ? n + " 条模型报价有变化" : "可比模型报价未变";
  let summary = point.from + " 至 " + date + "，对比 " + point.compared + " 条相同 ID 的输入与输出单价。";
  if (n) {
    const {id,prices:[a,b,c,d]} = point.changes[0];
    const name = id.replace(/[^a-z0-9./:-]/gi,"");
    summary += name + " 每百万 Token 输入 $" + a + " → $" + c + "，输出 $" + b + " → $" + d + "。";
  }
  return {title,href,source,summary};
}

// The two pre-migration issues counted token-zero rows as free. Only correct
// the exact generated excerpt. Never rewrite published records or other text.
export function correctedBrief(brief, history) {
  const {brief_date:issue,content_md:md} = brief;
  if (!md?.startsWith("> 自动汇编 · ")) return brief;
  const priceDay = ({"2026-12-28":"2026-12-27","2026-12-27":"2026-12-26"})[issue];
  if (!priceDay) return brief;
  const s = priceSection(priceDay, history);
  const old = "本次收录 " + (issue === "2026-12-28" ? 182 : 183) + " 个模型条目，其中 3 个标为免费。试用前请核对限流和实际可用范围，价格页会随同步更新。";
  const link = "[模型价格速览](/models)";
  if (md === "> 自动汇编 · " + old + "\n\n## 🚀 头条\n\n### " + link + "\n\n*" + s.source + "*\n\n" + old) {
    return {...brief,title:s.title,summary:s.summary,
      content_md:"### [" + s.title + "](/models)\n\n*" + s.source + "*\n\n" + s.summary};
  }
  const suffix = "- " + link + " — " + s.source + " · " + old;
  return md.endsWith(suffix) ? {...brief,content_md:md.slice(0,-suffix.length) +
    "- [" + s.title + "](/models) — " + s.source + " · " + s.summary} : brief;
}
