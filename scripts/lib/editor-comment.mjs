/**
 * Checks for the one-line editor comments (`editor_comment_zh`) an LLM writes.
 * The pages have a matching display guard in src/lib/editor-comment.ts.
 */

const MIN_LENGTH = 20;
const MAX_LENGTH = 200; // the prompt asks for 30-80 characters

/** True when the stored comment is missing or is a raw JSON reply. */
export function needsEditorComment(comment) {
  const text = comment?.trim();
  return !text || text.startsWith("{");
}

/**
 * Clean an LLM reply, or return null when it is not a finished sentence:
 * JSON, too short or long, or cut off before the closing punctuation.
 */
export function parseEditorComment(reply) {
  const text = (reply ?? "")
    .trim()
    .replace(/^```\w*\s*\n?/, "")
    .replace(/\n?```$/, "")
    .trim()
    .replace(/^["“「]([^"“”「」]*)["”」]$/, "$1")
    .trim();
  if (/^[{[]/.test(text)) return null;
  if (text.length < MIN_LENGTH || text.length > MAX_LENGTH) return null;
  return /[。！？!?…）)”」]$/.test(text) ? text : null;
}
