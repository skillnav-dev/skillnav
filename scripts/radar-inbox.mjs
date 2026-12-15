// Offline by default. Only --fetch may request a public article.
import { statSync, readdirSync, readFileSync, mkdirSync, writeFileSync, renameSync, unlinkSync } from "node:fs";
import { parseArgs } from "node:util";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { homedir } from "node:os";
import { pathToFileURL } from "node:url";
import { createInterface } from "node:readline";

const sources = JSON.parse(readFileSync(new URL("../config/radar.json", import.meta.url)));

export function canonical(raw) {
  const url = new URL(raw);
  if (!/^https?:$/.test(url.protocol) || url.username || url.password)
    throw Error("unsupported link");
  if ([...url.searchParams.keys()].some(
    key => /token|signature|api[_-]?key|secret|password|credential|^sig$|^auth$|^key$/i.test(key)
  )) throw Error("sensitive link");
  const source = sources.find(s => s.alias === url.hostname);
  if (source && /^\/blog(?:\/|$)/.test(url.pathname))
    url.hostname = new URL("https://" + source.home).hostname;
  for (const name of [...url.searchParams.keys()])
    if (/^(utm_.*|fbclid|gclid)$/i.test(name)) url.searchParams.delete(name);
  return url.href;
}

export function submit(line, root, lookup = () => [], article) {
  const [raw, ...words] = line.trim().split(/\s+/);
  const note = words.join(" ");
  const url = canonical(raw);
  const privateOnly = /只收藏|仅收藏|不发布|私密/.test(note);
  const folder = join(root, privateOnly ? "private" : "review");
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const file = join(folder, createHash("sha256").update(url).digest("hex") + ".json");
  const lock = file + ".lock";
  writeFileSync(lock, "", { flag: "wx", mode: 0o600 });
  try {
    return save(file, privateOnly, url, note, lookup, article);
  } finally {
    unlinkSync(lock);
  }
}

function save(file, privateOnly, url, note, lookup, article) {
  let card = { url, notes: [], created: new Date().toISOString() };
  let duplicate = false;
  try {
    card = JSON.parse(readFileSync(file, "utf8"));
    duplicate = true;
  } catch (e) { if (e.code !== "ENOENT") throw e; }
  if (note && !card.notes.includes(note)) card.notes.push(note);
  if (!privateOnly) {
    // Explicit grouping only. Independent counterevidence keeps its own URL.
    for (const token of note.split(" ")) {
      if (/^事件=[\p{L}\p{N}_-]{1,80}$/u.test(token)) card.event = token.slice(3);
      if (/^反馈=(采用|稍后看|忽略)$/.test(token)) card.feedback = token.slice(3);
    }
    const match = lookup().find(row => {
      try { return canonical(row.url) === url; }
      catch { return false; }
    });
    if (match && !card.excerpt) Object.assign(card, { title: match.title, date: match.date });
    if (article) {
      for (const field of ["title", "author", "date", "excerpt"]) {
        if (field === "date" && card.date) continue;
        if (article[field]) card[field] = article[field];
      }
    }
    card.priority = card.notes.some(x => /热点|紧急/.test(x)) ? "优先核实" : "常规";
    card.state = card.excerpt ? "待审 · 已提取正文" : card.title ? "待审 · 仅匹配元数据" : "待补原文";
  }
  writeFileSync(file + ".tmp", JSON.stringify(card, null, 2), { mode: 0o600 });
  renameSync(file + ".tmp", file);
  return privateOnly ? { state: "仅本地收藏", duplicate } : { ...card, duplicate };
}

// Save first so an unavailable source cannot discard the editor's note.
// The second locked read preserves concurrent feedback while extraction runs.
export async function receive(line, root, lookup, extract) {
  const receipt = submit(line, root, lookup);
  if (!receipt.url || !extract || receipt.excerpt || receipt.feedback === "忽略")
    return receipt;
  let article;
  try {
    article = await extract(receipt.url);
    if (!article?.excerpt?.trim()) throw Error("empty article");
  } catch {
    return { ...receipt, warning: "正文不可用，已保留链接，可补交本地 HTML" };
  }
  return { ...submit(receipt.url, root, undefined, article), duplicate: receipt.duplicate };
}

export function reviewCards(root) {
  const dir = join(root, "review");
  let files;
  try {
    files = readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    if (e.code === "ENOENT") return [];
    throw e;
  }
  return files.filter(f => f.isFile() && /^[a-f0-9]{64}\.json$/.test(f.name))
    .map(f => JSON.parse(readFileSync(join(dir, f.name), "utf8")));
}

async function main() {
  const root = join(homedir(), ".skillnav-radar");
  const { values, positionals } = parseArgs({
    options: { fetch: { type: "boolean" }, brief: { type: "boolean" }, html: { type: "string" } },
    allowPositionals: true,
  });
  if (values.html === "" || Object.keys(values).length > 1 || positionals.length > 1 ||
      (values.brief && positionals.length)) throw Error("incompatible options");
  if (values.brief) {
    const { renderBrief } = await import("./radar-brief.mjs");
    console.log(renderBrief(reviewCards(root)));
    return;
  }
  let snapshot;
  const lookup = () => positionals.length
    ? (snapshot ??= JSON.parse(readFileSync(positionals[0], "utf8")).results.flatMap(r => r.items))
    : [];
  const extract = values.fetch || values.html ? async url => {
    const { readArticle } = await import("./radar-article.mjs");
    if (values.html) {
      const file = statSync(values.html);
      if (!file.isFile() || file.size > 2_000_000) throw Error("invalid article file");
    }
    return readArticle(url, values.html ? { html: readFileSync(values.html, "utf8") } : {});
  } : undefined;
  for await (const line of createInterface({ input: process.stdin })) {
    if (!line.trim()) continue;
    try {
      const receipt = await receive(line, root, lookup, extract);
      delete receipt.notes;
      console.log(JSON.stringify(receipt));
    } catch {
      console.error("投递未完成，请检查链接、快照或本地目录");
      process.exitCode = 1;
    }
    if (values.html) break;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {
    console.error("请核对收件箱目录及参数：[快照路径] [--fetch | --html 文件] 或 --brief");
    process.exitCode = 1;
  });
}
