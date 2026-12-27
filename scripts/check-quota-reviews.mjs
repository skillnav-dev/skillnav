import { readFileSync } from "node:fs";
const read = name => JSON.parse(readFileSync(new URL("../src/data/" + name + ".json", import.meta.url)));
const rows = read("free-quota-reviews");
const ids = new Set(rows.map(row => row.id));
const candidates = read("free-tokens-synced").items.filter(row => !ids.has(row.id));
console.log("Unlisted upstream candidates (not proof of eligibility):", candidates.map(r => r.id).join(", "));
if (!rows.length || ids.size !== rows.length) throw Error("Empty or duplicate quota records");
for (const row of rows) {
  const stamp = Date.parse(row.lastVerified + "T00:00:00+08:00");
  if (!Number.isFinite(stamp) || stamp > Date.now() || row.tags.includes("按量付费") ||
      !row.quota || !row.termsUrl.startsWith("https://")) throw Error("Invalid review: " + row.id);
  if (Date.now() - stamp >= 23 * 86400000) {
    console.log("::warning::Recheck " + row.id + " " + row.termsUrl);
  }
}
