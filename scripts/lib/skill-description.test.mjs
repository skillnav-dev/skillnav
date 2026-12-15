import test from "node:test";
import assert from "node:assert/strict";
import { skillDescription } from "./skill-description.mjs";

test("folds paragraphs and preserves literal line breaks", () => {
  assert.equal(skillDescription("description: >-\n  Generate\n  slides"), "Generate slides");
  assert.equal(skillDescription("description: |\n  A\n  B"), "A\nB");
});

test("uses only top-level text without expanding aliases", () => {
  assert.equal(skillDescription('description: "A: B" # note\nmeta:\n  description: nested'), "A: B");
  assert.equal(skillDescription("meta:\n  description: nested", "nested"), "");
  assert.equal(skillDescription("name: &a example\ndescription: *a"), "");
});

test("malformed YAML cannot replace an existing description with a marker", () => {
  assert.equal(skillDescription("name: [", ">-"), "");
  assert.equal(skillDescription("name: [", "Plain text"), "Plain text");
});
