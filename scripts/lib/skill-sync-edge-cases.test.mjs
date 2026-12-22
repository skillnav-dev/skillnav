// Offline review fixtures for PR #123. No network, database or environment access.
//
//   node --test scripts/lib/skill-sync-edge-cases.test.mjs            # known gaps shown as TODO, exit 0
//   STRICT=1 node --test scripts/lib/skill-sync-edge-cases.test.mjs   # known gaps fail
//
// [control]  expected to pass on 36bf61d
// [pr]       gap in code added by the PR
// [existing] gap that predates the PR
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { skillDescription } from "./skill-description.mjs";
import { dedupeSkills, curatedRefresh, planSkillWrites } from "./curated-identity.mjs";
import { findAdapter } from "./curated-adapters.mjs";
import { normalizeGithubUrl } from "./sources/awesome-skills.mjs";

const gap = (reason) => (process.env.STRICT === "1" ? {} : { todo: reason });

// The sync script runs main() on import, so evaluate only its real parser source.
const source = readFileSync(new URL("../sync-curated-skills.mjs", import.meta.url), "utf8");
const start = source.indexOf("function parseSkillMd(");
const end = source.indexOf("// ─── Slug generation");
assert.ok(start > 0 && end > start, "parser markers moved: update this fixture");
const loadParser = (describe) =>
  new Function("skillDescription", `${source.slice(start, end)}\nreturn parseSkillMd;`)(describe);

const parse = loadParser(skillDescription);
// Before the PR, the line-regex value was used as is.
const parseBefore = loadParser((_frontmatter, fallback) => fallback);

const md = (lines, body = "Body", eol = "\n") => ["---", ...lines, "---", "", body].join(eol);

// ─── YAML: controls ─────────────────────────────────────────────────

test("[control] block, quoted and plain multi-line descriptions are read in full", () => {
  const cases = [
    [["description: >-", "  one", "  two", "", "  three"], "one two\nthree"],
    [["description: |2-", "   one", "  two"], "one\ntwo"],
    [["description: > # note", "  one", "  two"], "one two"],
    [['description: "one', '  two"'], "one two"],
    [["description: one", "  two"], "one two"],
    [["description: 'it''s fine'"], "it's fine"],
  ];
  for (const [lines, expected] of cases) {
    assert.equal(parse(md(["name: x", ...lines])).description, expected, lines.join("\\n"));
  }
});

test("[control] nested, aliased and non-scalar descriptions are not imported", () => {
  assert.equal(parse(md(["metadata:", "  description: nested", "description: top"])).description, "top");
  assert.equal(parse(md(["description: [a, b]"])).description, "");
  assert.equal(parse(md(["description: {a: b}"])).description, "");
  const bomb = ["a: &a [x, x]"];
  for (let i = 1; i < 30; i++) bomb.push(`k${i}: &k${i} [*${i === 1 ? "a" : `k${i - 1}`}, *${i === 1 ? "a" : `k${i - 1}`}]`);
  assert.equal(parse(md([...bomb, "description: *k29"])).description, "");
});

test("[control] malformed single-line descriptions keep the previous value", () => {
  for (const line of [
    "description: Use when: the user asks",
    'description: "C:\\path"',
    "description: [Beta] Generate slides",
    "description: @scope helper",
  ]) {
    const text = md(["name: x", line]);
    assert.equal(parse(text).description, parseBefore(text).description, line);
    assert.ok(parse(text).description.length > 0, line);
  }
});

test("[control] behavior change: an unquoted space-hash starts a YAML comment", () => {
  const text = md(["description: Fix issue #123 quickly"]);
  assert.equal(parseBefore(text).description, "Fix issue #123 quickly");
  assert.equal(parse(text).description, "Fix issue");
});

test("[control] CRLF works when the last header line is a plain scalar", () => {
  const text = md(["description: >-", "  one", "  two", "name: x"], "Body", "\r\n");
  assert.equal(parse(text).description, "one two");
});

// ─── YAML: gaps in the added code ───────────────────────────────────

// The header regex leaves a lone CR at the end of the captured YAML.
for (const last of ['version: "1.0.0"', "allowed-tools: [Read, Grep]"]) {
  test(`[pr] CRLF header ending in ${last} keeps a block description`,
    gap("trailing CR makes the header malformed, so the description is dropped"), () => {
      const lines = ["name: x", "description: >-", "  one", "  two", last];
      assert.equal(parse(md(lines)).description, "one two"); // LF equivalent
      assert.equal(parse(md(lines, "Body", "\r\n")).description, "one two");
    });
}

test("[pr] an error in another field does not drop a valid block description",
  gap("any document error discards the description node"), () => {
    const text = md(["description: >-", "  one", "  two", "argument-hint: [issue] [priority]"]);
    assert.equal(parseBefore(text).description, ">-");
    assert.equal(parse(text).description, "one two");
  });

test("[pr] an error in another field does not cut a plain description to its first line",
  gap("fallback only sees the first physical line; same output as before the PR"), () => {
    const text = md(["description: one", "  two", "argument-hint: [issue] [priority]"]);
    assert.equal(parse(text).description, "one two");
  });

test("[pr] decoded escapes stay storable as PostgreSQL text",
  gap("double-quoted escapes are now decoded to NUL or a lone surrogate"), () => {
    for (const escape of ["\\0", "\\uD800"]) {
      const text = md([`description: "a${escape}b"`]);
      assert.ok(!parseBefore(text).description.includes("\0"));
      const { description } = parse(text);
      assert.ok(!description.includes("\0"), `NUL from ${escape}`);
      assert.ok(description.isWellFormed(), `lone surrogate from ${escape}`);
    }
  });

// ─── Stored values ──────────────────────────────────────────────────

test("[control] a refresh with no description leaves an old marker in place", () => {
  const stored = { description: ">-" };
  const patch = curatedRefresh({ description: "", content: "new", last_synced_at: "now" });
  assert.equal({ ...stored, ...patch }.description, ">-");
});

// ─── Long bodies ────────────────────────────────────────────────────

const LIMIT = 50000;
const MARKER = "\n\n<!-- truncated -->";

test("[control] bodies are cut only above the limit, exactly as before the PR", () => {
  const at = md(["name: x"], "a".repeat(LIMIT));
  const over = md(["name: x"], "a".repeat(LIMIT + 1));
  assert.equal(parse(at).body, "a".repeat(LIMIT));
  assert.equal(parse(over).body, "a".repeat(LIMIT) + MARKER);
  assert.equal(parse(over).body, parseBefore(over).body);
});

test("[existing] truncation does not split an emoji",
  gap("slice() counts UTF-16 units and can leave a lone surrogate"), () => {
    const { body } = parse(md(["name: x"], "a".repeat(LIMIT - 1) + "🚀 tail"));
    assert.ok(body.endsWith(MARKER));
    assert.ok(body.isWellFormed());
  });

test("[existing] the limit also applies without frontmatter",
  gap("parseMarkdownOnly returns the whole body"), () => {
    const { body } = parse(`# Title\n\n${"a".repeat(LIMIT + 1)}`);
    assert.ok(body.length <= LIMIT + MARKER.length, `body length ${body.length}`);
  });

// ─── Same-name candidates ───────────────────────────────────────────

const adapter = findAdapter("alirezarezvani/claude-skills");
const candidate = (path) => ({
  slug: adapter.makeSlug(path),
  source: "curated",
  github_url: `https://github.com/alirezarezvani/claude-skills/tree/main/${path.replace("/SKILL.md", "")}`,
  description: path,
  content: path,
  last_synced_at: "now",
});
// Git tree order: "engineering-team" sorts before "engineering/".
const team = candidate("engineering-team/example/SKILL.md");
const core = candidate("engineering/example/SKILL.md");

test("[control] two accepted folders with one name collapse to the first, with a warning", () => {
  for (const path of ["engineering-team/example/SKILL.md", "engineering/example/SKILL.md"]) {
    assert.equal(adapter.shouldInclude(path), true);
  }
  assert.equal(team.slug, core.slug);
  assert.notEqual(team.github_url, core.github_url);
  const warnings = [];
  const kept = dedupeSkills([team, core], normalizeGithubUrl, { warn: (m) => warnings.push(m) });
  assert.deepEqual(kept, [team]);
  assert.equal(warnings.length, 1);
});

test("[existing] a new same-name folder does not block refresh of the stored one",
  gap("dedupe runs before the source URL is compared with the stored row"), () => {
    const stored = { slug: core.slug, source: "curated", github_url: core.github_url };
    const kept = dedupeSkills([team, core], normalizeGithubUrl, { warn() {} },
      new Map([[stored.slug, stored.github_url]]));
    const { refresh } = planSkillWrites(kept, new Set([stored.slug]));
    // Same filters as the UPDATE in sync-curated-skills.mjs.
    const matched = refresh.filter((r) =>
      r.slug === stored.slug && r.source === stored.source && r.github_url === stored.github_url);
    assert.equal(matched.length, 1);
  });
