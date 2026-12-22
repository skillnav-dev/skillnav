import { parseDocument } from "yaml";

// Invariants and counterexamples:
// docs/troubleshooting/2026-12-22-skill-description-frontmatter.md

// A column-0 "description:" line plus its blank, indented and comment lines.
// [^\n] instead of "." and "^": those also break at CR, U+2028 and U+2029.
const DESCRIPTION_ENTRY = /(?<![^\n])description:(?=[ \t\n]|$)[^\n]*(?:\n(?:[ \t#][^\n]*)?)*/g;

// Top-level scalar text, "" for any other node, null if the YAML is malformed.
function readDescription(yaml) {
  try {
    const doc = parseDocument(yaml, { schema: "failsafe", logLevel: "silent" });
    if (doc.errors.length) return null;
    const value = doc.get("description");
    return typeof value === "string" ? value.trim() : "";
  } catch {
    // Some malformed input (e.g. an out-of-range "\U" escape) can throw.
    return null;
  }
}

// PostgreSQL text rejects NUL and lone surrogates, which YAML escapes can produce.
function toStorableText(value) {
  return value.replaceAll("\0", "�").toWellFormed();
}

// Read the top-level scalar only. Do not expand aliases or import nested metadata.
export function skillDescription(frontmatter, fallback = "") {
  // The caller's header regex leaves a lone CR at the end of CRLF headers.
  const yaml = frontmatter.replace(/\r(?=\n|$)/g, "");
  let value = readDescription(yaml);

  if (value === null) {
    // Another field may be the malformed one, so retry the description alone.
    const entries = yaml.match(DESCRIPTION_ENTRY) ?? [];
    if (entries.length === 1) value = readDescription(entries[0]);
  }

  // Keep legacy single-line text for malformed descriptions, never a block marker.
  value ??= /^[>|][+\d-]*(?:\s+#.*)?$/.test(fallback) ? "" : fallback;
  return toStorableText(value);
}
