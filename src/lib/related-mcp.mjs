// Related MCP servers for detail pages. Default: top of the same category.
// Pages listed in TASK_RELATED_REPOS use curated same-task repos instead,
// because a category can mix unrelated servers ("health" matches both
// monitoring and Apple Health).

const MAX_RELATED = 3;

/**
 * Detail page slug -> GitHub repos serving the same task, best match first.
 * Only list repos approved in scripts/catalog/mcp_servers-whitelist.json.
 * @type {Map<string, string[]>}
 */
const TASK_RELATED_REPOS = new Map([
  // Monitoring and troubleshooting: dashboards/alerts, metrics, crash dumps
  ["sentry", ["grafana/mcp-grafana", "pab1it0/prometheus-mcp-server", "svnscha/mcp-windbg"]],
]);

/**
 * @param {string | undefined} url
 * @returns {string | undefined} lowercase "owner/repo"
 */
function repoOf(url) {
  const match = url?.match(/^https?:\/\/(?:www\.)?github\.com\/([^/?#]+)\/([^/?#]+)/i);
  return match ? `${match[1]}/${match[2].replace(/\.git$/i, "")}`.toLowerCase() : undefined;
}

/**
 * Options for the single getMcpServers call that loads candidates.
 * @param {{ slug: string, category?: string }} server
 * @returns {{ category?: string, githubRepos?: string[], limit: number } | null}
 */
export function relatedMcpQuery(server) {
  const githubRepos = TASK_RELATED_REPOS.get(server.slug);
  // Leave room for duplicate registry rows of the same repo
  if (githubRepos) return { githubRepos, limit: 12 };
  return server.category ? { category: server.category, limit: MAX_RELATED + 1 } : null;
}

/**
 * Pick the servers to show. Returns fewer than three rather than padding.
 * @template {{ id: string, slug: string, githubUrl?: string }} T
 * @param {T} server
 * @param {T[]} candidates
 * @returns {T[]}
 */
export function selectRelatedMcp(server, candidates) {
  const others = candidates.filter((s) => s.id !== server.id);
  const repos = TASK_RELATED_REPOS.get(server.slug);
  if (!repos) return others.slice(0, MAX_RELATED);

  // One row per repo, in curated order
  return repos
    .flatMap((repo) => others.find((s) => repoOf(s.githubUrl) === repo) ?? [])
    .slice(0, MAX_RELATED);
}
