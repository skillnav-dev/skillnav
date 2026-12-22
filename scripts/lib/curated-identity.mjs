/**
 * Curated skills share one repo, so dedup them by repo + skill folder.
 * Strips /tree/<ref> or /blob/<ref> and a trailing SKILL.md:
 *   github.com/o/r/blob/main/skills/foo/SKILL.md → https://github.com/o/r/skills/foo
 * Discovery sources keep repo-root dedup via normalizeGithubUrl.
 */
export function normalizeCuratedSkillUrl(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname !== "github.com") return null;
    const parts = u.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    let rest = parts.slice(2);
    if ((rest[0] === "tree" || rest[0] === "blob") && rest.length >= 2) rest = rest.slice(2);
    if (rest.length && /^skill\.md$/i.test(rest[rest.length - 1])) rest = rest.slice(0, -1);
    return [`https://github.com/${parts[0]}/${parts[1]}`.toLowerCase(), ...rest].join("/");
  } catch {
    return null;
  }
}

/**
 * anthropics/skills used to be stored as anthropic-<name>; the adapter now emits
 * anthropic--<name>. True if the legacy row exists for the same repo.
 */
export function hasLegacySlug(adapter, slug, existingSlugRepos) {
  if (!existingSlugRepos) return false;
  if (adapter.owner !== "anthropics" || adapter.repo !== "skills") return false;
  if (!slug.startsWith("anthropic--")) return false;
  const legacy = `anthropic-${slug.slice("anthropic--".length)}`;
  return existingSlugRepos.get(legacy)?.has("anthropics/skills") === true;
}

/**
 * Keep one candidate per slug: the one from the stored curated URL if present,
 * otherwise the first. This only picks a candidate; the caller's UPDATE must
 * still compare the source URL.
 * Invariants: docs/troubleshooting/2026-12-22-skill-sync-truncation-and-slug-conflict.md
 *
 * @param {Map<string, string>} [curatedUrlBySlug] github_url of stored curated rows
 */
export function dedupeSkills(allSkills, normalizeGithubUrl, log, curatedUrlBySlug = new Map()) {
  // Deduplicate by slug (primary) and github_url (secondary)
  const slugMap = new Map();
  const urlMap = new Map();
  const dedupedSkills = [];

  const matchesStored = (skill) =>
    skill.source === "curated" &&
    Boolean(skill.github_url) &&
    curatedUrlBySlug.get(skill.slug) === skill.github_url;
  const storedMatches = new Set(allSkills.filter(matchesStored).map((skill) => skill.slug));

  for (const skill of allSkills) {
    if (storedMatches.has(skill.slug) && !matchesStored(skill)) {
      log.warn(`Duplicate slug: ${skill.slug} (keeping stored source, dropping ${skill.github_url})`);
      continue;
    }

    // Check slug dedup
    if (slugMap.has(skill.slug)) {
      log.warn(`Duplicate slug: ${skill.slug} (keeping first)`);
      continue;
    }

    // Check github_url dedup: curated by repo + skill folder (siblings in one
    // repo are distinct), discovery by repo root (also blocked by curated repos).
    if (skill.github_url) {
      const isCurated = skill.source === "curated";
      const repoUrl = normalizeGithubUrl(skill.github_url);
      const normUrl = isCurated ? normalizeCuratedSkillUrl(skill.github_url) : repoUrl;
      const urlKey = normUrl && (isCurated ? `curated:${normUrl}` : normUrl);
      if (urlKey && urlMap.has(urlKey)) {
        log.warn(`Duplicate github_url: ${skill.github_url} (slug: ${skill.slug}, keeping first)`);
        continue;
      }
      if (urlKey) urlMap.set(urlKey, true);
      if (isCurated && repoUrl) urlMap.set(repoUrl, true);
    }

    slugMap.set(skill.slug, true);
    dedupedSkills.push(skill);
  }
  return dedupedSkills;
}

// A refresh is not a publication decision. Never send insert defaults or
// editorial fields to an existing row; the caller also checks the source URL.
export function curatedRefresh(row) {
  const patch = { last_synced_at: row.last_synced_at };
  if (row.content) patch.content = row.content;
  if (row.description) patch.description = row.description;
  return patch;
}

// Discovery records contain seed defaults, never authoritative updates.
// Separate sources because their sets of PostgREST columns differ.
export function planSkillWrites(rows, existingSlugs) {
  const inserts = new Map();
  const refresh = [];
  for (const row of rows) {
    if (existingSlugs.has(row.slug)) {
      if (row.source === "curated") refresh.push(row);
      continue;
    }
    if (!inserts.has(row.source)) inserts.set(row.source, []);
    inserts.get(row.source).push({ ...row, status: "draft" });
  }
  return { inserts, refresh };
}
