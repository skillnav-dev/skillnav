// Regression tests for docs/troubleshooting/2026-12-22-skill-description-frontmatter.md
// node --test scripts/lib/skill-description-recovery.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { skillDescription } from "./skill-description.mjs";

const BAD_FIELD = "argument-hint: [issue] [priority]";
const BLOCK = "description: >-\n  one\n  two";

test("CRLF and LF headers give the same description", () => {
  for (const last of ['version: "1.0.0"', "tools: [Read, Grep]", "name: x", BAD_FIELD]) {
    const lf = `${BLOCK}\n\n  three\n${last}`;
    // The caller's header regex keeps the final CR but not the final LF.
    const crlf = `${lf}\n`.replaceAll("\n", "\r\n").slice(0, -1);
    assert.equal(skillDescription(lf, ">-"), "one two\nthree", last);
    assert.equal(skillDescription(crlf, ">-"), "one two\nthree", `CRLF ${last}`);
  }
  assert.equal(skillDescription('description: "one"\r', "one"), "one");
});

test("a malformed field before or after a valid description does not affect it", () => {
  const badFields = [BAD_FIELD, 'name: "unclosed', "name: [", "name: a: b", "name: @x", 'name: "\\UFFFFFFFF"'];
  const descriptions = [
    [BLOCK, ">-", "one two"],
    ["description: |\n  one\n\n  two", "|", "one\n\ntwo"],
    ["description: one\n  two", "one", "one two"],
    ['description: "one\n  two"', '"one', "one two"],
    ["description:\n  one", undefined, "one"],
    ["description: one two", "one two", "one two"],
  ];
  for (const bad of badFields) {
    for (const [entry, fallback, expected] of descriptions) {
      assert.equal(skillDescription(`${bad}\n${entry}`, fallback), expected, `${bad} / ${entry}`);
      assert.equal(skillDescription(`${entry}\n${bad}`, fallback), expected, `${entry} / ${bad}`);
    }
  }
});

test("recovery does not import nested, aliased or non-scalar descriptions", () => {
  assert.equal(skillDescription(`meta:\n  description: nested\n${BAD_FIELD}`), "");
  assert.equal(skillDescription(`meta:\n  description: nested\n${BLOCK}\n${BAD_FIELD}`, ">-"), "one two");
  assert.equal(skillDescription(`description:\n  description: nested\n${BAD_FIELD}`), "");
  assert.equal(skillDescription(`name: &a x\ndescription: *a\n${BAD_FIELD}`, "*a"), "");
  assert.equal(skillDescription(`description: [a, b]\n${BAD_FIELD}`, "[a, b]"), "");
});

test("a malformed or repeated description keeps the legacy value, never a marker", () => {
  const own = "Use when: the user asks";
  assert.equal(skillDescription(`description: ${own}\n${BAD_FIELD}`, own), own);
  assert.equal(skillDescription("description: one\ndescription: two", "two"), "two");
  assert.equal(skillDescription(`description: one\n${BLOCK}`, ">-"), "");
});

test("the result is storable text and valid escapes survive", () => {
  assert.equal(skillDescription('description: "a\\0b"'), "a�b");
  assert.equal(skillDescription('description: "a\\x00b"'), "a�b");
  assert.equal(skillDescription('description: "a\\uD800b"'), "a�b");
  assert.equal(skillDescription('description: "a\\uDC00b"'), "a�b");
  assert.equal(skillDescription(`description: "a\\0b"\n${BAD_FIELD}`, "a\\0b"), "a�b");
  assert.equal(skillDescription("name: [", "a\0b"), "a�b");
  assert.equal(skillDescription('description: "\\uD83D\\uDE80 \\u4E2D"'), "🚀 中");
});
