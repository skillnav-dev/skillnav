import crypto from "node:crypto";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { SignJWT, jwtVerify } from "jose";
import { siteConfig } from "@/lib/constants";

/**
 * Daily brief email subscription (ADR-010).
 *
 * Double opt-in without a database table: the confirm link carries a short-lived
 * HS256 JWT with the address. Only after the reader clicks it is the address
 * added as a Resend contact. Unsubscribing is handled by Resend Broadcasts.
 */

const RESEND_API = "https://api.resend.com";
const AUDIENCE = "skillnav-newsletter-confirm";
const KEY_CONTEXT = "skillnav-newsletter-confirm-v1";
export const CONFIRM_TTL_SECONDS = 60 * 60 * 48; // 48 hours

// Pragmatic check; Resend rejects anything it can't deliver to.
const EMAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,255}\.[a-z]{2,24}$/i;

type NewsletterEnv = {
  apiKey: string;
  segmentId: string;
  from: string;
  secret: string;
};

/** Read a secret from the Workers context first, then process.env (local dev). */
function readEnv(name: string): string | undefined {
  try {
    const ctx = getCloudflareContext();
    const value = (ctx.env as Record<string, unknown>)[name];
    if (typeof value === "string" && value) return value;
  } catch {
    // Not in Cloudflare runtime
  }
  return process.env[name] || undefined;
}

/** Returns null until every Resend setting is present (feature stays off). */
export function getNewsletterEnv(): NewsletterEnv | null {
  const apiKey = readEnv("RESEND_API_KEY");
  const segmentId = readEnv("RESEND_SEGMENT_ID");
  const from = readEnv("NEWSLETTER_FROM");
  const secret = readEnv("NEWSLETTER_SECRET");
  if (!apiKey || !segmentId || !from || !secret) return null;
  return { apiKey, segmentId, from, secret };
}

export function normalizeEmail(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const email = input.trim().toLowerCase();
  if (email.length > 320 || !EMAIL_RE.test(email)) return null;
  return email;
}

function signingKey(secret: string): Uint8Array {
  return new Uint8Array(
    crypto.createHmac("sha256", secret).update(KEY_CONTEXT).digest(),
  );
}

export async function createConfirmToken(
  email: string,
  source: string,
  secret: string,
): Promise<string> {
  return new SignJWT({ email, src: source })
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${CONFIRM_TTL_SECONDS}s`)
    .sign(signingKey(secret));
}

export async function verifyConfirmToken(
  token: string,
  secret: string,
): Promise<{ email: string; source: string } | null> {
  try {
    const { payload } = await jwtVerify(token, signingKey(secret), {
      algorithms: ["HS256"],
      audience: AUDIENCE,
    });
    const email = normalizeEmail(payload.email);
    if (!email) return null;
    const source = typeof payload.src === "string" ? payload.src : "unknown";
    return { email, source };
  } catch {
    return null;
  }
}

async function resend(
  env: NewsletterEnv,
  method: "POST" | "PATCH",
  path: string,
  body: unknown,
): Promise<Response> {
  return fetch(`${RESEND_API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${env.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

export async function sendConfirmEmail(
  env: NewsletterEnv,
  email: string,
  confirmUrl: string,
): Promise<boolean> {
  const html = `<div style="max-width:520px;margin:0 auto;padding:16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#333;line-height:1.7">
<p style="font-size:16px;font-weight:bold;color:#1a1a2e">确认订阅 SkillNav AI 日报</p>
<p style="font-size:15px">点下面的按钮完成订阅。确认后，每天会收到一封 AI 工具与模型动态精选，3 分钟读完。</p>
<p style="margin:24px 0"><a href="${confirmUrl}" style="display:inline-block;padding:10px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;font-weight:500">确认订阅</a></p>
<p style="font-size:13px;color:#999">链接 48 小时内有效。如果不是你本人操作，忽略这封邮件即可，你不会被加入列表。</p>
<p style="font-size:13px;color:#999">${siteConfig.url}</p>
</div>`;
  const text = `确认订阅 SkillNav AI 日报\n\n打开这个链接完成订阅（48 小时内有效）：\n${confirmUrl}\n\n如果不是你本人操作，忽略这封邮件即可。`;

  try {
    const res = await resend(env, "POST", "/emails", {
      from: env.from,
      to: [email],
      subject: "确认订阅 SkillNav AI 日报",
      html,
      text,
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Add a confirmed address to the segment. If Resend says the contact already
 * exists (for example someone who unsubscribed and is signing up again), flip
 * it back to subscribed; the confirm click is their fresh consent.
 */
export async function addConfirmedContact(
  env: NewsletterEnv,
  email: string,
): Promise<boolean> {
  try {
    const res = await resend(env, "POST", "/contacts", {
      email,
      unsubscribed: false,
      segments: [{ id: env.segmentId }],
    });
    if (res.ok) return true;
    if (res.status !== 409 && res.status !== 422) return false;
    const update = await resend(
      env,
      "PATCH",
      `/contacts/${encodeURIComponent(email)}`,
      { unsubscribed: false },
    );
    return update.ok;
  } catch {
    return false;
  }
}
