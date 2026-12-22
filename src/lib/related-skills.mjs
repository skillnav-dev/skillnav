// Related Skills for MCP detail pages. Default: top of the same category.
// Pages listed in TASK_RELATED_SKILLS use curated same-task Skills instead,
// because a category can mix Skills for unrelated tasks.

const MAX_RELATED = 3;

/**
 * MCP detail page slug -> Skill slugs serving the same task, best match first.
 * Only list single-task Skills from repos approved in
 * scripts/catalog/skills-whitelist.json. Unpublished slugs are simply not shown.
 * @type {Map<string, string[]>}
 */
const TASK_RELATED_SKILLS = new Map([
  // Troubleshooting: root-cause analysis, error recovery
  ["sentry", ["superpowers--systematic-debugging", "addy--debugging-and-error-recovery"]],
]);

/**
 * Options for the single getSkills call that loads candidates.
 * Servers without a category never triggered a request, so they still do not.
 * @param {{ slug: string, category?: string }} server
 * @returns {{ category?: string, slugs?: string[], limit: number } | null}
 */
export function relatedSkillsQuery(server) {
  if (!server.category) return null;
  const slugs = TASK_RELATED_SKILLS.get(server.slug);
  if (slugs) return { slugs, limit: slugs.length };
  return { category: server.category, limit: MAX_RELATED + 1 };
}

/**
 * Pick the Skills to show. Returns fewer than three rather than padding.
 * @template {{ slug: string }} T
 * @param {{ slug: string }} server
 * @param {T[]} candidates
 * @returns {T[]}
 */
export function selectRelatedSkills(server, candidates) {
  const slugs = TASK_RELATED_SKILLS.get(server.slug);
  if (!slugs) return candidates.slice(0, MAX_RELATED);

  // One row per slug, in curated order
  return slugs
    .flatMap((slug) => candidates.find((s) => s.slug === slug) ?? [])
    .slice(0, MAX_RELATED);
}
