# SKILL.md descriptions lost or unstorable (PR #123)

Scope: `scripts/lib/skill-description.mjs`, called by `parseSkillMd` in
`scripts/sync-curated-skills.mjs`.

## Invariants
1. LF and CRLF versions of one header give the same description.
2. An error in another field never drops or shortens a valid description.
3. The result is always storable as PostgreSQL text: no NUL, no lone surrogate.
4. Only the top-level `description` is read. Aliases are never resolved, and
   nested keys, lists and maps are never imported.
5. A description that is itself malformed keeps its legacy single-line value,
   but a bare block marker (`>-`, `|`) is never returned.

## Failure paths and minimal counterexamples
| Breaks | Input | Before | Expected | Path |
|--------|-------|--------|----------|------|
| 1 | `description: >-\r\n  one\r\n  two\r\nversion: "1"\r` | `""` | `one two` | The header regex stops before the last LF, so its CR stays and makes the last field malformed |
| 2 | `description: >-\n  one\n  two\nhint: [a] [b]` | `""` | `one two` | Any document error discarded every node; the fallback was only a marker |
| 2 | `description: one\n  two\nhint: [a] [b]` | `one` | `one two` | The fallback sees only the first physical line |
| 2 | `name: "x\ndescription: >-\n  one` | `""` | `one` | An unclosed quote can swallow the following fields, so error recovery on the whole document is not enough |
| 2 | `name: "\UFFFFFFFF"\ndescription: one` | may throw | `one` | An out-of-range code point can throw instead of being reported; the caller then skips the whole skill |
| 3 | `description: "a\0b"`, `description: "a\uD800b"` | NUL / lone surrogate | `a�b` | Double-quoted escapes are decoded after the file was read as valid UTF-8 |

## State transitions
1. Drop a CR that precedes LF or ends the header.
2. Whole header is valid: use its top-level scalar; any other node gives `""`.
3. Header is malformed: cut out the only column-0 `description:` entry with its
   continuation lines and parse that alone, with the same rules as step 2.
4. No such entry, more than one, or the entry is malformed: legacy value,
   or `""` for a block marker.
5. Every returned value passes through the storable-text replacement.

An empty result does not overwrite a stored description (`curatedRefresh`).

## Watch out
- In a malformed header, step 3 now applies YAML rules to a valid description:
  ` #` starts a comment, and `[a]` or `*alias` gives `""` instead of raw text.
- A malformed multi-line description still keeps only its first line.
- In a malformed header, a column-0 `description:` inside an unindented `{ ... }`
  cannot be told apart from a top-level one. This was already so before.
