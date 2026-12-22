/**
 * Selection, batching and write rules for publish-whitelist.mjs. No env access
 * here and the client is passed in, so all of it can be tested with synthetic
 * rows and a fake client.
 *
 * Status is one of draft | published | hidden (CHECK constraint on both tables).
 * Skills: only drafts are published. A hidden skill was taken down on purpose, so
 * an editor has to move it back to draft (or publish it) in the admin first.
 * MCP servers: every row that is not yet published is eligible, hidden included.
 */

const BATCH_SIZE = 200;

const draftsOnly = (table) => table === "skills";

function repoKey(url) {
  const m = url?.match(/github\.com\/([^/]+)\/([^/#?]+)/i);
  return m ? `${m[1]}/${m[2].replace(/\.git$/, "")}`.toLowerCase() : null;
}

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
 * Match fetched rows to the whitelist (Set of lowercase owner/repo), drop the
 * excluded slugs (Set) and split the rest. `repos` keeps whitelist order and
 * includes repos without rows, for the report.
 */
export function selectRows(table, rows, { whitelist, excluded, allowMissingZh = false }) {
  const byRepo = new Map([...whitelist].map((r) => [r, []]));
  for (const row of rows) {
    const key = repoKey(row.github_url);
    if (key && byRepo.has(key) && !excluded.has(row.slug)) byRepo.get(key).push(row);
  }
  const repos = [...byRepo].map(([repo, repoRows]) => ({
    repo,
    rows: repoRows,
    ...planRepoRows(table, repoRows, { allowMissingZh }),
  }));
  return {
    repos,
    toPublish: repos.flatMap((r) => r.toPublish),
    missingZh: repos.flatMap((r) => r.missingZh),
    held: repos.flatMap((r) => r.held),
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

/**
 * Publish the selected rows in batches. Without `apply` (dry-run) the client is
 * never touched. A failed batch is reported through onBatchError(number, error)
 * and the remaining batches still run.
 * When applying, published + errors + changed === rows.length; `changed` counts
 * skills that were no longer draft at write time (always 0 for MCP servers).
 */
export async function publishRows(supabase, table, rows, { apply = false, onBatchError = () => {} } = {}) {
  const totals = { published: 0, errors: 0, changed: 0 };
  if (!apply) return totals;

  const slugs = rows.map((r) => r.slug);
  for (let i = 0; i < slugs.length; i += BATCH_SIZE) {
    const batch = slugs.slice(i, i + BATCH_SIZE);
    const { published, error } = await publishBatch(supabase, table, batch);
    if (error) {
      totals.errors += batch.length;
      onBatchError(i / BATCH_SIZE + 1, error);
    } else {
      totals.published += published;
      totals.changed += batch.length - published;
    }
  }
  return totals;
}
