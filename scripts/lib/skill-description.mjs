import { parseDocument } from "yaml";

// Read the top-level scalar only. Do not expand aliases or import nested metadata.
export function skillDescription(frontmatter, fallback = "") {
  const doc = parseDocument(frontmatter, { schema: "failsafe", logLevel: "silent" });
  if (!doc.errors.length) {
    const value = doc.get("description");
    return typeof value === "string" ? value.trim() : "";
  }
  // Keep legacy single-line text for malformed headers, never a block marker.
  return /^[>|][+\d-]*(?:\s+#.*)?$/.test(fallback) ? "" : fallback;
}
