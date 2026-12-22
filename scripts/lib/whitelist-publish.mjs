/**
 * Selection and write rules for publish-whitelist.mjs. No env or network access
 * here, so the rules can be tested with synthetic rows.
 *
 * Status is one of draft | published | hidden (CHECK constraint on both tables).
 * Skills: only drafts are published. A hidden skill was taken down on purpose, so
 * an editor has to move it back to draft (or publish it) in the admin first.
 * MCP servers: every row that is not yet published is eligible, hidden included.
 */

const draftsOnly = (table) => table === "skills";

/**
 * Split one repo's rows (slug excludes already removed).
 * `held` rows are never published, whatever the flags.
 */
export function planRepoRows(table, repoRows, { allowMissingZh = false } = {}) {
  const hasZh = (r) => Boolean(r.description_zh && (table === "mcp_servers" || r.name_zh));
  const isHeld = (r) => draftsOnly(table) && r.status !== "draft" && r.status !== "published";

  const held = repoRows.filter(isHeld);
  const eligible = repoRows.filter((r) => !isHeld(r));
  const ready = allowMissingZh ? eligible : eligible.filter(hasZh);
  return {
    toPublish: ready.filter((r) => r.status !== "published"),
    missingZh: eligible.filter((r) => !hasZh(r)),
    held,
  };
}

/**
 * Publish one batch of slugs. For skills the draft condition is repeated in the
 * UPDATE itself, so a row hidden after the fetch is not republished.
 * Returns the number of rows published.
 */
export async function publishBatch(supabase, table, slugs) {
  const query = supabase.from(table).update({ status: "published" }).in("slug", slugs);
  if (!draftsOnly(table)) {
    const { error } = await query;
    return { published: error ? 0 : slugs.length, error };
  }
  const { data, error } = await query.eq("status", "draft").select("slug");
  return { published: error ? 0 : data.length, error };
}
