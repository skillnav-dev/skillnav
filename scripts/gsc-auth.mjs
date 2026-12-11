#!/usr/bin/env node
/**
 * One-time Google OAuth for the traffic baseline's Search Console access.
 *
 * Usage (on your own machine):
 *   node scripts/gsc-auth.mjs ~/Downloads/client_secret_xxx.json \
 *     | gh secret set GSC_OAUTH_JSON -R skillnav-dev/skillnav
 *
 * The argument is the "Desktop app" OAuth client file from Google Cloud.
 * Opens a browser for consent, catches the redirect on 127.0.0.1, and writes
 * one line of JSON { client_id, client_secret, refresh_token } to stdout.
 * Everything else goes to stderr so the pipe only carries the credential.
 */

import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { exec } from "node:child_process";
import { randomBytes } from "node:crypto";

const SCOPE = "https://www.googleapis.com/auth/webmasters";
const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/gsc-auth.mjs <client_secret.json>");
  process.exit(1);
}

const json = JSON.parse(readFileSync(file, "utf8"));
const client = json.installed ?? json.web;
if (!client?.client_id) {
  console.error("Not an OAuth client file. Create one with type 'Desktop app'.");
  process.exit(1);
}

const state = randomBytes(16).toString("hex");

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  const code = url.searchParams.get("code");
  if (!code || url.searchParams.get("state") !== state) {
    res.end("Waiting for Google sign-in…");
    return;
  }
  try {
    const token = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        code,
        client_id: client.client_id,
        client_secret: client.client_secret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    }).then((r) => r.json());
    if (!token.refresh_token) throw new Error(JSON.stringify(token));
    process.stdout.write(
      JSON.stringify({
        client_id: client.client_id,
        client_secret: client.client_secret,
        refresh_token: token.refresh_token,
      }),
    );
    res.end("Done. You can close this tab and return to the terminal.");
    console.error("\n✓ Got refresh token.");
  } catch (err) {
    res.end("Failed, see terminal.");
    console.error(`✗ Token exchange failed: ${err.message}`);
    process.exitCode = 1;
  }
  server.close();
});

let redirectUri = "";
server.listen(0, "127.0.0.1", () => {
  redirectUri = `http://127.0.0.1:${server.address().port}`;
  const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  auth.search = new URLSearchParams({
    client_id: client.client_id,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    prompt: "consent",
    state,
  }).toString();
  console.error(`Opening browser. If it does not open, visit:\n${auth}\n`);
  const opener = process.platform === "darwin" ? "open" : "xdg-open";
  exec(`${opener} "${auth}"`);
});
