// Manual public-source probe. Never fetch links supplied by feeds or the inbox.
import { readFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";
import { load } from "cheerio";
import Parser from "rss-parser";

const sources = JSON.parse(readFileSync(new URL("../config/radar.json", import.meta.url)));
const parser = new Parser();

async function download(source) {
  const home = "https://" + source.home;
  const url = new URL(source.feed || home, home);
  const { stdout } = await promisify(execFile)("curl", [
    "-q", "-fsSL", "--proto", "=https", "--max-time", "25",
    "--retry", "1", "--retry-all-errors", "--max-redirs", "4", "--max-filesize", "6000000", url.href,
  ], { maxBuffer: 6000000 });
  return stdout;
}

export async function parse(source, body) {
  if (source.feed) return (await parser.parseString(body)).items;
  const $ = load(body);
  if (!source.list) {
    if (!$("title").text().trim()) throw Error("missing title");
    return [];
  }
  const human = source.list === "humanlayer";
  const items = [];
  $(human ? 'a[href^="/blog/"]' : 'a[href^="/research/"],a[href^="/engineering/"]').each((_, el) => {
    const a = $(el);
    const title = a.find("h2,h3").first().text().trim();
    const date = human ? a.text().split("·")[1] : a.parent().find("time").first().text();
    if (title && date) items.push({ title, isoDate: date.trim() + " UTC", link: a.attr("href") });
  });
  return items;
}

export async function probe(source, now, fetchBody = download) {
  const items = await parse(source, await fetchBody(source));
  const seen = new Map();
  for (const item of items) {
    const time = Date.parse(item.isoDate || item.pubDate);
    if (!item.link || !item.title || !Number.isFinite(time) || time > now) continue;
    let url;
    try { url = new URL(item.link, "https://" + source.home); } catch { continue; }
    if (!/^https?:$/.test(url.protocol) || url.username || url.password) continue;
    seen.set(url.href, { url: url.href, title: item.title.trim(), date: new Date(time).toISOString() });
  }
  if ((source.list || source.feed) && !seen.size) throw Error("no dated entries");
  const rows = [...seen.values()].sort((a,b) => b.date.localeCompare(a.date));
  const recent = rows.filter(x => now - Date.parse(x.date) <= 30 * 86400000);
  return {
    home: source.home, method: source.feed ? "feed" : source.list ? "list" : "homepage-only",
    dated: rows.length, latest: rows[0]?.date, recent: recent.length,
    items: source.core ? recent : [],
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const now = Date.now();
  const results = [];
  for (let i = 0; i < sources.length; i += 4) {
    results.push(...await Promise.all(sources.slice(i,i+4).map(async source => {
      try { return await probe(source, now); }
      catch (e) { return { home: source.home, error: String(e.message).slice(0,240), items: [] }; }
    })));
  }
  console.log(JSON.stringify({ asOf: new Date(now), results }, null, 2));
  if (results.some(r => r.error)) process.exitCode = 1;
}
