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
    if (u.hostname !== "github.com" && u.hostname !== "www.github.com") return null;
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
 * Index existing rows for dedup. Discovery repositories (urls) stay separate
 * from per-folder curated identities (curatedUrls).
 */
export function indexExistingSkills(rows, normalizeGithubUrl) {
  const slugs = new Set();
  const urls = new Set();
  const curatedUrls = new Set();
  const slugRepos = new Map();
  for (const row of rows) {
    slugs.add(row.slug);
    const repos = new Set();
    if (row.repo_source) repos.add(row.repo_source.toLowerCase());
    if (row.github_url) {
      const normalized = normalizeGithubUrl(row.github_url);
      if (normalized) {
        urls.add(normalized);
        repos.add(normalized.replace("https://github.com/", ""));
      }
      const curated = normalizeCuratedSkillUrl(row.github_url);
      if (curated) curatedUrls.add(curated);
    }
    slugRepos.set(row.slug, repos);
  }
  return { slugs, urls, curatedUrls, slugRepos };
}

/**
 * Drop SKILL.md paths that already have a row. Incremental skips known slugs;
 * both modes skip new slugs whose skill folder (or legacy anthropic-<name>
 * slug) already exists, so no duplicate row is created.
 */
export function selectCuratedPaths(adapter, paths, existing, incremental) {
  return paths.filter((p) => {
    const slug = adapter.makeSlug(p);
    if (existing.slugs.has(slug)) return !incremental;
    const url = normalizeCuratedSkillUrl(
      `https://github.com/${adapter.owner}/${adapter.repo}/tree/${adapter.ref}/${p}`
    );
    if (url && existing.curatedUrls.has(url)) return false;
    return !hasLegacySlug(adapter, slug, existing.slugRepos);
  });
}

export function dedupeSkills(allSkills, normalizeGithubUrl, log) {
  // Deduplicate by slug (primary) and github_url (secondary)
  const slugMap = new Map();
  const urlMap = new Map();
  const dedupedSkills = [];

  for (const skill of allSkills) {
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

/**
 * Compare planned writes with a snapshot of existing rows; writes nothing.
 * mismatched rows are ones the live update would refuse (source or URL differs).
 */
export function compareWithExisting(rows, existingRows) {
  const bySlug = new Map(existingRows.map((row) => [row.slug, row]));
  const { inserts, refresh } = planSkillWrites(rows, bySlug);
  const report = {
    inserts: [...inserts.values()].flat().map(({ slug, source, status }) => ({ slug, source, status })),
    refresh: [],
    mismatched: [],
  };
  for (const row of refresh) {
    const old = bySlug.get(row.slug);
    if (old.source !== "curated" || old.github_url !== row.github_url) {
      report.mismatched.push({ slug: row.slug, status: old.status, github_url: old.github_url });
      continue;
    }
    const patch = curatedRefresh(row);
    const fields = Object.keys(patch).filter((k) => k !== "last_synced_at" && patch[k] !== old[k]);
    report.refresh.push({ slug: row.slug, status: old.status, fields });
  }
  return report;
}
