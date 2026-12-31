/** Translated articles leave the sitemap this many days after publication. */
const TRANSLATED_LISTED_DAYS = 90;
const DAY = 86_400_000;

/**
 * Whether the sitemap lists an article. Old machine-translated pieces made up
 * most of the sitemap and crowded out the model selection pages. They stay
 * online, linked and indexable; only the sitemap entry goes.
 */
export function isListedInSitemap(
  article: { updatedAt: string; contentTier: string },
  now: number = Date.now(),
): boolean {
  if (article.contentTier !== "translated") return true;
  return now - Date.parse(article.updatedAt) < TRANSLATED_LISTED_DAYS * DAY;
}
