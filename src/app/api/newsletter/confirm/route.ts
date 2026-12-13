import { NextRequest, NextResponse } from "next/server";
import { siteConfig } from "@/lib/constants";
import {
  addConfirmedContact,
  getNewsletterEnv,
  verifyConfirmToken,
} from "@/lib/newsletter";

/**
 * GET /api/newsletter/confirm?token=… — step 2 of double opt-in (ADR-010).
 * Adds the address to the Resend segment, then sends the reader to /newsletter
 * with a status the page explains (confirmed / expired / error).
 */
export const dynamic = "force-dynamic";

function redirectTo(status: string, source?: string) {
  const url = new URL("/newsletter", siteConfig.url);
  url.searchParams.set("status", status);
  if (source) url.searchParams.set("from", source);
  return NextResponse.redirect(url, 303);
}

export async function GET(request: NextRequest) {
  const env = getNewsletterEnv();
  if (!env) return redirectTo("error");

  const token = request.nextUrl.searchParams.get("token") ?? "";
  const claim = token ? await verifyConfirmToken(token, env.secret) : null;
  if (!claim) return redirectTo("expired");

  const ok = await addConfirmedContact(env, claim.email);
  return ok ? redirectTo("confirmed", claim.source) : redirectTo("error");
}
