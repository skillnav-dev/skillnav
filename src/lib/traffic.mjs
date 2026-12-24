const agents = [
  ["ai", "OpenAI", /GPTBot|OAI-SearchBot|ChatGPT-User/i],
  ["ai", "Anthropic", /ClaudeBot|Claude-SearchBot|Claude-User|anthropic-ai/i],
  ["ai", "Bytespider", /Bytespider/i],
  ["ai", "PetalBot", /PetalBot/i],
  ["ai", "Perplexity", /PerplexityBot|Perplexity-User/i],
  ["ai", "Amazonbot", /Amazonbot/i],
  ["search", "Sogou", /Sogou.*(?:spider|web|pic)/i],
  ["search", "Google", /Googlebot|GoogleOther|Google-InspectionTool/i],
  ["search", "Bing", /bingbot|bingpreview/i],
  ["search", "Baidu", /Baiduspider/i],
  ["search", "OtherSearch", /YandexBot|DuckDuckBot|360Spider|Applebot/i],
];

export function classify(ua, internal = false) {
  if (internal || /SkillNav-(?:Test|Monitor|CI|Smoke|Probe)\b/i.test(ua)) return ["internal", "marked"];
  for (const [kind, name, pattern] of agents) {
    if (pattern.test(ua)) return [kind, name];
  }
  if (/bot\b|spider|crawler|headless|playwright|puppeteer|selenium|lighthouse|uptime|monitor|curl\/|wget\/|python|node-fetch|httpclient|scrapy|go-http|axios|undici/i.test(ua))
    return ["automation", "signature"];
  if (/Mozilla\/5\.0.*(?:Chrome|Safari|Firefox|Edg|CriOS|FxiOS)\//i.test(ua))
    return ["browser", "unresolved"];
  return ["unresolved", "other"];
}

export function isInternal(headers) {
  return headers.get("x-skillnav-internal") === "1" ||
    /(?:^|;\s*)sn_internal=1(?:;|$)/.test(headers.get("cookie") || "") ||
    classify(headers.get("user-agent") || "")[0] === "internal";
}

export function trafficEvent(req, response, signal = false) {
  const url = new URL(req.url);
  if (url.hostname !== "skillnav.dev") return;
  const h = req.headers;
  const internal = isInternal(h);
  const [kind, name] = classify(h.get("user-agent") || "", internal);
  if (signal) {
    if (req.method !== "POST" || h.get("origin") !== url.origin ||
        h.get("sec-fetch-site") !== "same-origin" || kind !== "browser") return;
    return ["engaged", "tab"];
  }
  if (req.method !== "GET" || response.status !== 200 ||
      !/^text\/html\b/i.test(response.headers.get("content-type") || "") ||
      /^\/(?:admin|api|_next|cdn-cgi)(?:\/|$)/.test(url.pathname) ||
      h.has("rsc") || h.has("next-router-prefetch") ||
      /prefetch|prerender/i.test([h.get("purpose"), h.get("sec-purpose")].join(" "))) return;
  return [kind, name];
}
