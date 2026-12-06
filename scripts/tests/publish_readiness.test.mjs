import assert from "node:assert/strict";
import test from "node:test";

import {
  hasSpecificPublishTag,
  inspectPublishInputs,
  isOfficialUrlPresent,
  normalizePublishTags,
} from "../lib/publish_readiness.mjs";

test("official URL presence accepts a URL and rejects empty or placeholder values", () => {
  for (const value of ["", "  ", null, undefined, "NaN", "null", "undefined", "none", '""', "''"]) {
    assert.equal(isOfficialUrlPresent(value), false, `${String(value)} is missing`);
  }

  assert.equal(isOfficialUrlPresent(" https://example.test/tool "), true);
});

test("publish tags discard empty values, normalize case, and deduplicate", () => {
  assert.deepEqual(normalizePublishTags(" AI, Writing, writing, , VIDEO "), [
    "ai",
    "writing",
    "video",
  ]);
});

test("empty and generic-only tag fixtures fail the specific-tag gate", () => {
  for (const tags of [
    "",
    "ai",
    "AI, ai",
    "produktivität",
    "produktivitaet",
    "produktivitÃ¤t",
    "ai, produktivitÃ¤t",
  ]) {
    assert.equal(hasSpecificPublishTag(tags), false, `${tags || "empty"} is generic-only`);
  }
});

test("a specific tag makes the readiness fixture pass", () => {
  assert.equal(hasSpecificPublishTag("AI, Produktivität, workflow"), true);
  assert.deepEqual(inspectPublishInputs({
    officialUrl: "https://example.test/tool",
    tags: "AI, Produktivität, workflow",
  }), {
    inputsOk: true,
    officialUrlPresent: true,
    normalizedTags: ["ai", "produktivität", "workflow"],
    hasSpecificTag: true,
    reasons: [],
  });
});

test("the failing readiness fixture reports both independent gate reasons", () => {
  assert.deepEqual(inspectPublishInputs({
    officialUrl: "NaN",
    tags: "ai, produktivitÃ¤t",
  }), {
    inputsOk: false,
    officialUrlPresent: false,
    normalizedTags: ["ai", "produktivitã¤t"],
    hasSpecificTag: false,
    reasons: ["missing_official_url", "missing_specific_tag"],
  });
});
