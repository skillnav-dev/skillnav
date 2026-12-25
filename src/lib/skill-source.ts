/**
 * Registry source URLs that no longer resolve.
 *
 * The `openclaw/skills` GitHub repo (which backed ~9.2k ClawHub listings synced
 * before 2026-03-25) was deleted, and the legacy `clawhub.com/skills/{author}/{name}`
 * paths now 404 as well. Current ClawHub listings live at `clawhub.ai/skills/{slug}`.
 *
 * Rendering these URLs hands users install commands and links that are guaranteed
 * to fail, so callers should suppress them until the affected rows are resynced.
 */
const DEAD_SOURCE_PATTERNS = [
  "github.com/openclaw/skills",
  "clawhub.com/skills/",
];

/**
 * Skills removed from openai/codex on main (upstream commit 1813127). Only the
 * exact `main` tree/blob paths are dead; leave pinned refs unchanged.
 */
const REMOVED_CODEX_SKILL_PATH =
  /^\/([^/]+)\/([^/]+)\/(?:tree|blob)\/main\/\.codex\/skills\/(?:babysit-pr|test-tui)(?:\/SKILL\.md)?\/?$/;

function isRemovedCodexSkillUrl(url: string): boolean {
  try {
    const { hostname, pathname } = new URL(url);
    if (hostname !== "github.com") return false;
    const match = REMOVED_CODEX_SKILL_PATH.exec(pathname);
    return (
      !!match &&
      match[1].toLowerCase() === "openai" &&
      match[2].toLowerCase() === "codex"
    );
  } catch {
    return false;
  }
}

/**
 * vercel-labs/next-skills still exists but holds no skills any more (upstream
 * commit ae552b1): next-best-practices was folded into the docs bundled with
 * Next.js. As above, only the default branch is dead; pinned refs still work.
 */
const EMPTIED_NEXT_SKILLS_PATH =
  /^\/vercel-labs\/next-skills(?:\.git)?(?:\/(?:tree|blob)\/(?:main|HEAD)(?:\/.*)?)?\/?$/i;

function isEmptiedNextSkillsUrl(url: string): boolean {
  try {
    const { hostname, pathname } = new URL(url);
    return hostname === "github.com" && EMPTIED_NEXT_SKILLS_PATH.test(pathname);
  } catch {
    return false;
  }
}

export function isDeadSourceUrl(url?: string | null): boolean {
  if (!url) return false;
  return (
    DEAD_SOURCE_PATTERNS.some((pattern) => url.includes(pattern)) ||
    isRemovedCodexSkillUrl(url) ||
    isEmptiedNextSkillsUrl(url)
  );
}

/** Branch names treated as "latest"; the real default is not known offline. */
const DEFAULT_REFS = new Set(["main", "master", "HEAD"]);

const GITHUB_REF_PATH =
  /^\/[^/]+\/[^/]+\/(?:tree|blob|commit|releases\/tag)\/([^/]+)/;

/** True when a GitHub URL points at a tag, commit or non-default branch. */
export function isPinnedSourceUrl(url?: string | null): boolean {
  if (!url) return false;
  try {
    const { hostname, pathname } = new URL(url);
    if (hostname !== "github.com") return false;
    const ref = GITHUB_REF_PATH.exec(pathname)?.[1];
    return !!ref && !DEFAULT_REFS.has(ref);
  } catch {
    return false;
  }
}

/** Return the URL only when it still resolves, otherwise undefined. */
export function liveSourceUrl(url?: string | null): string | undefined {
  return url && !isDeadSourceUrl(url) ? url : undefined;
}
