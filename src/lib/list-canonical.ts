import { siteConfig } from "@/lib/constants";

type Params = Record<string, string | number | null | undefined>;

/**
 * Canonical URL of a paginated list. Later pages list different items, so each
 * one points to itself; search and filter variants point to the plain list.
 *
 * `kept` holds parameters a later page needs to show the same items.
 */
export function listCanonical(
  path: string,
  { page, filters = {}, kept = {} }: { page: number; filters?: Params; kept?: Params },
): string {
  const base = `${siteConfig.url}${path}`;
  if (page <= 1 || Object.values(filters).some(Boolean)) return base;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(kept)) {
    if (value) params.set(key, String(value));
  }
  params.set("page", String(page));
  return `${base}?${params}`;
}
