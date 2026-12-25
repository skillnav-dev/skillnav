/**
 * anthropics/skills was imported twice: first as `anthropic-<name>` (no
 * document, whole-repo install command), later as `anthropic--<name>`. The old
 * URLs redirect to the new ones and the old rows stay out of public lists.
 *
 * Only names that have a published `anthropic--` page belong here.
 */
const DUPLICATED_NAMES = [
  "algorithmic-art",
  "brand-guidelines",
  "canvas-design",
  "claude-api",
  "doc-coauthoring",
  "docx",
  "frontend-design",
  "internal-comms",
  "mcp-builder",
  "pdf",
  "pptx",
  "skill-creator",
  "slack-gif-creator",
  "theme-factory",
  "web-artifacts-builder",
  "webapp-testing",
  "xlsx",
];

export const LEGACY_SKILL_SLUGS = DUPLICATED_NAMES.map((name) => ({
  from: `anthropic-${name}`,
  to: `anthropic--${name}`,
}));

/** PostgREST list for `.not("slug", "in", LEGACY_SKILL_SLUG_LIST)`. */
export const LEGACY_SKILL_SLUG_LIST = `(${LEGACY_SKILL_SLUGS.map((s) => s.from).join(",")})`;
