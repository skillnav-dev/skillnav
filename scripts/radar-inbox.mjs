// Offline by default. Only --fetch may request a public article.
import { statSync, readdirSync, readFileSync, mkdirSync, writeFileSync, renameSync, unlinkSync } from "node:fs";
import { parseArgs } from "node:util";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { homedir } from "node:os";
import { pathToFileURL } from "node:url";
import { createInterface } from "node:readline";

const sources = JSON.parse(readFileSync(new URL("../config/radar.json", import.meta.url)));

const SENSITIVE_KEY = /token|signature|api[_-]?key|secret|password|credential|^sig$|^auth$|^key$/i;
const keysOf = query => [...new URLSearchParams(query).keys()];

// Only key=value pairs count, so a plain heading anchor such as #token-budget stays valid.
function fragmentKeys(hash) {
  return hash.slice(1).split(/[?&;#]/).filter(part => /=./.test(part)).flatMap(keysOf);
}

export function canonical(raw) {
  const url = new URL(raw);
  if (!/^https?:$/.test(url.protocol) || url.username || url.password)
    throw Error("unsupported link");
  if ([...url.searchParams.keys(), ...fragmentKeys(url.hash)].some(key => SENSITIVE_KEY.test(key)))
    throw Error("sensitive link");
  const source = sources.find(s => s.alias === url.hostname);
  if (source && /^\/blog(?:\/|$)/.test(url.pathname))
    url.hostname = new URL("https://" + source.home).hostname;
  // Filter the raw query: searchParams.delete() would re-encode the remaining values.
  const parts = url.search.slice(1).split("&");
  const kept = parts.filter(part => !keysOf(part).some(name => /^(utm_.*|fbclid|gclid)$/i.test(name)));
  if (kept.length < parts.length) url.search = kept.join("&");
  // Anchors point into one page. Hash routes (#/x, #!/x) identify different pages.
  if (!/^#!?\//.test(url.hash)) url.hash = "";
  return url.href;
}

const NEGATION = "无|没有|没发现|没找到|未发现|未找到|未见|不是|并非|不算|不存在|不成立";
const NEGATED_BEFORE = new RegExp(`(?:${NEGATION})$`);
const NEGATED_AFTER = new RegExp(`^(?:暂|尚)?(?:${NEGATION})[，,。；;]?$`);

// Single reader for editor notes, shared with the brief. Counterevidence needs a
// standalone marker; any other wording is a mention for the editor to resolve.
export function readNote(note) {
  const found = { event: "", feedback: "", counter: false, mention: false, invalid: [] };
  const words = [];
  for (const token of note.split(/\s+/)) {
    if (/^事件=[\p{L}\p{N}_.-]{1,80}$/u.test(token)) found.event = token.slice(3);
    else if (/^反馈=(采用|稍后看|忽略)$/.test(token)) found.feedback = token.slice(3);
    else {
      const tag = /^(事件|反馈)([=＝:：])/.exec(token);
      if (tag) found.invalid.push(tag[1]);
      if (tag?.[2] !== "=") words.push(token);
    }
  }
  words.forEach((word, i) => {
    if (!word.includes("反证")) return;
    const marked = /^反证[，,。；;、！!]?$/.test(word) &&
      !NEGATED_BEFORE.test(words[i - 1] ?? "") && !NEGATED_AFTER.test(words[i + 1] ?? "");
    found[marked ? "counter" : "mention"] = true;
  });
  return found;
}

function warningsFor(read, card) {
  const list = [];
  if (read.invalid.includes("事件"))
    list.push("事件标签未生效，请写成 事件=名称，仅限文字、数字、点、下划线和连字符，最多 80 字");
  if (read.invalid.includes("反馈")) list.push("反馈未生效，仅支持 反馈=采用、反馈=稍后看、反馈=忽略");
  if (read.mention && !read.counter) list.push("备注提到反证但未标记，确为反证时请单独写 反证");
  if (read.counter && card.feedback === "忽略")
    list.push("该链接仍为忽略，简报只提示反证数量，恢复展示请补交 反馈=稍后看");
  return list.join("；");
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
  let warning = "";
  try {
    card = JSON.parse(readFileSync(file, "utf8"));
    duplicate = true;
  } catch (e) { if (e.code !== "ENOENT") throw e; }
  if (note && !card.notes.includes(note)) card.notes.push(note);
  if (!privateOnly) {
    // Explicit grouping only. Independent counterevidence keeps its own URL.
    const read = readNote(note);
    if (read.event) card.event = read.event;
    if (read.feedback) card.feedback = read.feedback;
    warning = warningsFor(read, card);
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
  if (privateOnly) return { state: "仅本地收藏", duplicate };
  return { ...card, duplicate, ...(warning && { warning }) };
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
    const warning = [receipt.warning, "正文不可用，已保留链接，可补交本地 HTML"].filter(Boolean).join("；");
    return { ...receipt, warning };
  }
  return {
    ...submit(receipt.url, root, undefined, article), duplicate: receipt.duplicate,
    ...(receipt.warning && { warning: receipt.warning }),
  };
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
