// Local-only. Input URLs are identifiers, never network destinations.
import { readFileSync, mkdirSync, writeFileSync, renameSync, unlinkSync } from "node:fs";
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
  const source = sources.find(s => s.alias === url.hostname);
  if (source && /^\/blog(?:\/|$)/.test(url.pathname))
    url.hostname = new URL("https://" + source.home).hostname;
  for (const name of [...url.searchParams.keys()])
    if (/^(utm_.*|fbclid|gclid)$/i.test(name)) url.searchParams.delete(name);
  return url.href;
}

export function submit(line, root, lookup = () => []) {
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
    return save(file, privateOnly, url, note, lookup);
  } finally {
    unlinkSync(lock);
  }
}

function save(file, privateOnly, url, note, lookup) {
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
    const match = lookup().find(row => canonical(row.url) === url);
    if (match) Object.assign(card, { title: match.title, date: match.date });
    card.priority = card.notes.some(x => /热点|紧急/.test(x)) ? "优先核实" : "常规";
    card.state = card.title ? "待审 · 仅匹配元数据" : "待补原文";
  }
  writeFileSync(file + ".tmp", JSON.stringify(card, null, 2), { mode: 0o600 });
  renameSync(file + ".tmp", file);
  return privateOnly ? { state: "仅本地收藏", duplicate } : { ...card, duplicate };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = join(homedir(), ".skillnav-radar");
  const lookup = () => process.argv[2]
    ? JSON.parse(readFileSync(process.argv[2], "utf8")).results.flatMap(r => r.items)
    : [];
  for await (const line of createInterface({ input: process.stdin })) {
    if (!line.trim()) continue;
    try { console.log(JSON.stringify(submit(line, root, lookup))); }
    catch { console.error("未保存，请检查链接、快照或本地目录"); process.exitCode = 1; }
  }
}
