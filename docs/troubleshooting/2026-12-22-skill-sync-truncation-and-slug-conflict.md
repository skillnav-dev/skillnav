# Curated sync: split emoji, uncapped bodies, blocked refresh (2026-12-22)

Scope: `scripts/sync-curated-skills.mjs`, `scripts/lib/curated-identity.mjs` (#115 B03).

## Invariants

Body truncation:

- T1. A body of at most 50000 UTF-16 units is stored unchanged.
- T2. A longer body becomes a prefix of at most 50000 units plus one marker.
- T3. The cut never falls inside a surrogate pair. If it would, the whole
  character is dropped, so the prefix is 49999 units.
- T4. T1–T3 hold with and without frontmatter.

Same-slug candidates:

- S1. If a curated candidate has the stored curated row's exact `github_url`,
  it is kept, whatever the candidate order.
- S2. If none matches, or the slug is not stored, the first candidate is kept.
- S3. Preference never permits a write. The UPDATE still filters on `slug`,
  `source = curated` and `github_url`, so a mismatched source changes 0 rows
  and is reported as "source mismatch".
- S4. One slug yields at most one candidate, and each dropped one is logged.

## Minimal repros

| Input | Before | After |
|-------|--------|-------|
| 49999 × `a` + `🚀 tail` | prefix ends in a lone `\uD83D` | 49999 × `a` + marker |
| `# Title` + 50001 × `a`, no frontmatter | whole body stored | 50000 × `a` + marker |
| stored `engineering/example`; candidates `engineering-team/example`, `engineering/example` | first kept, UPDATE matches 0 rows | stored folder kept and refreshed |

## Cause

- `slice(0, 50000)` counts UTF-16 units, and only the frontmatter branch used it.
- `dedupeSkills` kept the first row per slug without knowing the stored URL.
  A new folder that sorts earlier in the Git tree displaced the stored one.

## Fix

- `truncateBody()` is shared by both parser branches.
- `fetchExistingSkills()` returns `curatedUrlBySlug` (curated rows only), and
  `dedupeSkills()` takes it as an optional fourth argument.

## Watch out

- T3 protects code points, not grapheme clusters: a joined emoji sequence can
  still be cut between its parts. The result is valid text.
- A dry run does not read the database, so its preview still keeps the first.
- `--limit` cuts the path list before deduplication, so a limited run may not
  see the stored folder. S3 still prevents a wrong write.

Tests: `scripts/lib/skill-sync-invariants.test.mjs`.
