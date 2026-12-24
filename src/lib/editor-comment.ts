/**
 * Some stored editor comments are raw JSON replies from the LLM
 * (`{ "text": "…`), often cut off. Hide them until the weekly backfill
 * (scripts/backfill-editor-comments.mjs) replaces them.
 */
export function visibleEditorComment(comment: string | null): string | null {
  return comment?.trimStart().startsWith("{") ? null : comment;
}
