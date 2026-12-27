// Build a website-only index of already public material. Never promote drafts.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { createAdminClient } from "./lib/supabase-admin.mjs";

const day = (d) => new Date(+new Date(d) + 8 * 3600000).toISOString().slice(0, 10);
const clean = (text) => String(text ?? "").replace(/[<>\[\]()*_`\\#~|&]/g, " ").replace(/\s+/g, " ").trim();

export function buildDigest(now, articles, snapshot) {
  const date = day(now);
  const previous = day(+now - 86400000);
  const earliest = day(+now - 3 * 86400000);
  const entries = articles.filter(a => a.status === "published" &&
    day(a.published_at) >= earliest && day(a.published_at) <= previous && /^[a-z0-9_-]+$/i.test(a.slug) &&
    clean(a.title_zh) && clean(a.summary_zh)).slice(0, 5);
  const sections = entries.map(a => ({
    title: clean(a.title_zh).slice(0, 100),
    href: "/articles/" + a.slug,
    source: "SkillNav 已发布资讯 · " + day(a.published_at),
    summary: clean(a.summary_zh).slice(0, 240),
  }));
  if (snapshot.models?.length && [previous, date].includes(day(snapshot.updatedAt)) &&
      new Date(snapshot.updatedAt) <= now) {
    const models = snapshot.models.filter(m => m.isFree === true);
    sections.push({
      title: "模型价格速览",
      href: "/models",
      source: "OpenRouter · " + day(snapshot.updatedAt) + " 站内快照",
      summary: "本次收录 " + snapshot.models.length + " 个模型条目，其中 " + models.length +
        " 个标为免费。试用前请核对限流和实际可用范围，价格页会随同步更新。",
    });
  }
  if (!sections.length) return null;
  const title = sections[0].title;
  const summary = entries.length ? "近三个完整自然日中尚未收录的资讯 " + entries.length + " 条" +
    (sections.length > entries.length ? "，附模型价格快照" : "") + "。" : sections[0].summary;
  return {
    brief_date: date, status: "published", title, summary,
    article_ids: entries.map(a => a.id),
    content_md: ["> 自动汇编 · " + summary, "## 🚀 头条", ...sections.slice(0,1).map(
      s => "### [" + s.title + "](" + s.href + ")\n\n*" + s.source + "*\n\n" + s.summary
    ) , ...(sections.length > 1 ? ["## 📋 值得关注", sections.slice(1).map(s =>
      "- [" + s.title + "](" + s.href + ") — " + s.source + " · " + s.summary
    ).join("\n")] : [])].join("\n\n"),
  };
}

// Match both public states used by the daily pages. Never overwrite editorial work.
async function alreadyPublic(client, date) {
  const { data, error } = await client.from("daily_briefs")
    .select("status").eq("brief_date", date).maybeSingle();
  if (error) throw error;
  if (!data) return false;
  if (!["published", "approved"].includes(data.status)) {
    throw Error("Editorial review pending for " + date);
  }
  console.log("Already public", date, data.status);
  return true;
}

export async function publishOnce(client, date, build) {
  // Resolve the date before requiring any fresh material.
  if (await alreadyPublic(client, date)) return;
  const digest = await build();
  if (!digest || digest.brief_date !== date) throw Error("Missing or mismatched digest for " + date);
  const { error } = await client.from("daily_briefs").insert(digest);
  // Someone may have published or started a draft since the initial read.
  if (error?.code === "23505" && await alreadyPublic(client, date)) return;
  if (error) throw error;
  console.log("Published website digest", date, digest.summary);
}

async function loadDigest(client, now, date) {
  const {data, error} = await client.from("articles")
    .select("id,slug,status,title_zh,summary_zh,published_at")
    .eq("status","published")
    .gte("published_at", day(+now - 3 * 86400000) + "T00:00:00+08:00")
    .lt("published_at", date + "T00:00:00+08:00")
    .order("published_at", {ascending:false}).limit(50);
  if (error) throw error;
  const {data: prior, error: priorError} = await client.from("daily_briefs")
    .select("article_ids").in("status",["published","approved"])
    .gte("brief_date",day(+now - 3 * 86400000)).lt("brief_date",date);
  if (priorError) throw priorError;
  const seen = new Set(prior.flatMap(row => row.article_ids ?? []));
  const digest = buildDigest(now, data.filter(a => !seen.has(a.id)), JSON.parse(readFileSync(
    new URL("../src/data/models-pricing.json",import.meta.url),"utf8")));
  if (!digest) throw Error("No timely public material. Check article and pricing sync.");
  return digest;
}

async function main() {
  const now = new Date();
  const client = createAdminClient();
  const date = day(now);
  const build = () => loadDigest(client, now, date);
  if (!process.argv.includes("--publish")) return console.log(JSON.stringify(await build()));
  await publishOnce(client, date, build);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
