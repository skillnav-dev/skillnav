#!/usr/bin/env node

/**
 * Send the daily brief to email subscribers as a Resend Broadcast (ADR-010).
 *
 * Picks the newest approved/published brief from the last 2 days that has not
 * been emailed yet, sends it once, and records channel "email" in
 * brief_publications so a re-run never sends the same brief twice.
 *
 * Usage:
 *   node scripts/send-daily-email.mjs                    # newest unsent brief
 *   node scripts/send-daily-email.mjs --date 2026-12-14  # a specific date
 *   node scripts/send-daily-email.mjs --dry-run          # write HTML preview, send nothing
 *
 * Needs RESEND_API_KEY, RESEND_SEGMENT_ID and NEWSLETTER_FROM to send.
 * Without them the run is skipped (exit 0), so the schedule can exist before setup.
 */

import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { createAdminClient } from "./lib/supabase-admin.mjs";
import { createLogger } from "./lib/logger.mjs";
import { runPipeline } from "./lib/run-pipeline.mjs";
import { validateEnv } from "./lib/validate-env.mjs";
import { markdownToWechatHtml } from "./lib/publishers/wechat.mjs";

const log = createLogger("email");
const SITE = "https://skillnav.dev";
const MAX_AGE_DAYS = 2;

function daysAgo(n) {
  const d = new Date(Date.now() - n * 86_400_000);
  return d.toISOString().slice(0, 10);
}

/** Escape raw HTML in LLM text; keep ">" so blockquote markdown still works. */
function escapeForEmail(markdown) {
  return markdown.replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

function buildFooter(date) {
  return `<div style="text-align:center;margin-top:32px;padding-top:16px;border-top:1px solid #eee">
<p style="font-size:13px;color:#666;margin:4px 0"><a style="color:#2563eb;text-decoration:none" href="${SITE}/daily/${date}">在网页上阅读</a> · <a style="color:#2563eb;text-decoration:none" href="${SITE}/daily">往期日报</a></p>
<p style="font-size:12px;color:#999;margin:8px 0 4px">你收到这封邮件，是因为在 skillnav.dev 订阅了 AI 日报。</p>
<p style="font-size:12px;color:#999;margin:4px 0"><a style="color:#999" href="{{{RESEND_UNSUBSCRIBE_URL}}}">一键退订</a></p>
</div>`;
}

function buildText(brief) {
  return `${brief.title}\n${brief.brief_date}\n\n${brief.content_md}\n\n---\n在网页上阅读：${SITE}/daily/${brief.brief_date}\n退订：{{{RESEND_UNSUBSCRIBE_URL}}}\n`;
}

async function findBrief(supabase, dateStr) {
  let query = supabase
    .from("daily_briefs")
    .select("id, brief_date, title, summary, content_md, status")
    .in("status", ["approved", "published"])
    .order("brief_date", { ascending: false })
    .limit(1);
  query = dateStr
    ? query.eq("brief_date", dateStr)
    : query.gte("brief_date", daysAgo(MAX_AGE_DAYS));
  const { data, error } = await query;
  if (error) throw new Error(`Query failed: ${error.message}`);
  return data?.[0] ?? null;
}

async function alreadySent(supabase, briefId) {
  const { data, error } = await supabase
    .from("brief_publications")
    .select("status")
    .eq("brief_id", briefId)
    .eq("channel", "email")
    .limit(1);
  if (error) throw new Error(`Publication lookup failed: ${error.message}`);
  return data?.[0]?.status === "published";
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const dateIdx = args.indexOf("--date");
  const dateStr = dateIdx !== -1 ? args[dateIdx + 1] : null;
  if (dateStr && !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { status: "failure", summary: {}, errorMsg: `Bad --date: ${dateStr}`, exitCode: 1 };
  }

  validateEnv(["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]);
  const resendKeys = ["RESEND_API_KEY", "RESEND_SEGMENT_ID", "NEWSLETTER_FROM"];
  const missing = resendKeys.filter((k) => !process.env[k]);
  if (!dryRun && missing.length) {
    log.warn(`Email not set up yet (missing ${missing.join(", ")}). Skipping.`);
    return { status: "skipped", summary: { reason: "not_configured" }, exitCode: 0 };
  }

  const supabase = createAdminClient();
  const brief = await findBrief(supabase, dateStr);
  if (!brief) {
    log.info(dateStr ? `No approved brief for ${dateStr}.` : "No approved brief in the last 2 days.");
    return { status: "skipped", summary: { date: dateStr, reason: "no_brief" }, exitCode: 0 };
  }
  if (await alreadySent(supabase, brief.id)) {
    log.info(`Brief ${brief.brief_date} was already emailed. Nothing to do.`);
    return { status: "skipped", summary: { date: brief.brief_date, reason: "already_sent" }, exitCode: 0 };
  }

  const html = markdownToWechatHtml(escapeForEmail(brief.content_md), {
    title: brief.title,
    date: brief.brief_date,
    footerHtml: buildFooter(brief.brief_date),
  });
  const text = buildText(brief);

  if (dryRun) {
    const out = join(process.cwd(), `daily-${brief.brief_date}-email.html`);
    writeFileSync(out, html, "utf-8");
    log.success(`[DRY RUN] Email HTML written to ${out}. Nothing sent.`);
    return { status: "success", summary: { date: brief.brief_date, dry_run: true }, exitCode: 0 };
  }

  const res = await fetch("https://api.resend.com/broadcasts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      segment_id: process.env.RESEND_SEGMENT_ID,
      from: process.env.NEWSLETTER_FROM,
      subject: brief.title,
      html,
      text,
      name: `daily-${brief.brief_date}`,
      send: true,
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = `Resend broadcast failed (${res.status}): ${body.message ?? JSON.stringify(body)}`;
    return { status: "failure", summary: { date: brief.brief_date }, errorMsg: msg, exitCode: 1 };
  }
  log.success(`Broadcast ${body.id} sent for ${brief.brief_date}.`);

  const { error: pubErr } = await supabase.from("brief_publications").upsert(
    {
      brief_id: brief.id,
      channel: "email",
      status: "published",
      published_at: new Date().toISOString(),
    },
    { onConflict: "brief_id,channel" },
  );
  if (pubErr) {
    // The email went out; a missing record risks a resend, so fail loudly.
    return {
      status: "partial",
      summary: { date: brief.brief_date, broadcast_id: body.id },
      errorMsg: `Sent, but recording failed: ${pubErr.message}. Insert brief_publications(email) by hand before the next run.`,
      exitCode: 1,
    };
  }

  return {
    status: "success",
    summary: { date: brief.brief_date, broadcast_id: body.id },
    exitCode: 0,
  };
}

runPipeline(main, { logger: log, defaultPipeline: "send-daily-email" });
