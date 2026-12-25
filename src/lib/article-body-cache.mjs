/** Bodies saved by scripts/fetch-article-bodies.mjs, relative to the repo root. */
export const ARTICLE_BODY_DIR = ".cache/article-bodies";

/**
 * Body saved before the build, or null to read it from the database.
 * Only used while building: the folder does not exist in the Worker.
 * @param {string} slug
 * @returns {Promise<string | null>}
 */
export async function readSavedArticleBody(slug) {
  if (process.env.NEXT_PHASE !== "phase-production-build") return null;
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const { readFile } = await import("node:fs/promises");
  try {
    return await readFile(
      /* turbopackIgnore: true */ `${process.cwd()}/${ARTICLE_BODY_DIR}/${slug}.md`,
      "utf8",
    );
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
}
