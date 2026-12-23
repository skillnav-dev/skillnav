import {
  createLoader,
  parseAsString,
  parseAsInteger,
} from "nuqs/server";

export const skillsSearchParams = {
  q: parseAsString.withDefault(""),
  category: parseAsString.withDefault(""),
  tab: parseAsString.withDefault(""),
  sort: parseAsString.withDefault(""),
  repo: parseAsString.withDefault(""),
  page: parseAsInteger.withDefault(1),
};

export const loadSkillsParams = createLoader(skillsSearchParams);

/**
 * Whether /skills shows the flat grid instead of a repo view (index or detail).
 * Shared by the page and its toolbar so the highlighted tab matches the list.
 */
export function isSkillsFlatView(
  params: Record<"q" | "category" | "tab" | "sort" | "repo", string>,
): boolean {
  const { q, category, tab, sort, repo } = params;
  return !repo && !!(q || category || tab || sort);
}

export const PAGE_SIZE = 24;
