import assert from "node:assert/strict";
import test from "node:test";

import { inspectPublishInputs } from "../lib/publish_readiness.mjs";

test("shared publish readiness contract normalizes tags and requires a specific tag", () => {
  assert.deepEqual(inspectPublishInputs({
    officialUrl: " https://example.test/tool ",
    tags: ["AI", "Writing", "writing", "Produktivität", "workflow"],
  }), {
    officialUrlPresent: true,
    normalizedTags: ["ai", "writing", "produktivität", "workflow"],
    hasSpecificTag: true,
  });
});

test("generic and legacy mojibake tags fail the shared specific-tag gate", () => {
  for (const tags of [
    "",
    "ai",
    "AI, ai",
    "produktivität",
    "produktivitaet",
    "produktivitÃ¤t",
    "ai, produktivitÃ¤t",
  ]) {
    assert.equal(inspectPublishInputs({ tags }).hasSpecificTag, false, `${tags || "empty"} is generic-only`);
  }
});

test("shared publish readiness contract rejects missing and placeholder URLs", () => {
  for (const officialUrl of ["", "  ", null, undefined, "NaN", "null", "undefined", "none", '""', "''"]) {
    assert.equal(inspectPublishInputs({ officialUrl, tags: "AI, writing" }).officialUrlPresent, false);
  }

  assert.deepEqual(inspectPublishInputs({ officialUrl: "NaN", tags: "ai, produktivitÃ¤t" }), {
    officialUrlPresent: false,
    normalizedTags: ["ai", "produktivitã¤t"],
    hasSpecificTag: false,
  });
});
