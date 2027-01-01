/**
 * Which pages get the scarce manual push quota (Baidu gives new sites about 10
 * URLs a day). Selection pages answer a concrete question and earn the
 * outbound clicks, so they go first instead of the newest translated articles.
 */

const PRIORITY = [
  /^\/$/,
  /^\/models(\/(free|coding-plans|leaderboard|best|compare|alternatives|monthly))?$/,
  /^\/tools\/[^/]+$/,
  /^\/models\/providers\/[^/]+$/,
  /^\/topics(\/[^/]+)?$/,
  /^\/models\/(best|alternatives)\/[^/]+$/,
  /^\/models\/compare\/[^/]+$/,
  /^\/models\/[^/]+$/,
];

const DAY = 86_400_000;
const CST = 8 * 3_600_000;

/** Priority URLs found in the sitemap, hubs first, in a stable order. */
export function priorityUrls(entries) {
  const rank = (loc) => PRIORITY.findIndex((re) => re.test(new URL(loc).pathname.replace(/(.)\/$/, "$1")));
  return entries
    .map(({ loc }) => ({ loc, rank: rank(loc) }))
    .filter((e) => e.rank >= 0)
    .sort((a, b) => a.rank - b.rank || (a.loc < b.loc ? -1 : 1))
    .map((e) => e.loc);
}

/**
 * The batch for one Beijing day. Walks through all priority pages and starts
 * over, so two runs on the same day pick the same URLs.
 */
export function dailyBatch(entries, limit, now = Date.now()) {
  const urls = priorityUrls(entries);
  if (urls.length <= limit) return urls;
  const day = Math.floor((now + CST) / DAY);
  const batches = Math.ceil(urls.length / limit);
  const start = (day % batches) * limit;
  return urls.slice(start, start + limit);
}
