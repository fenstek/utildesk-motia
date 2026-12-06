import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";

const currentSource = fileURLToPath(new URL("../../src/lib/contentFreshness.ts", import.meta.url));

function assertWithinBudgets(result) {
  for (const scenario of result.scenarios) {
    assert.ok(
      scenario.manifestScans <= 1,
      `${scenario.id}: expected at most one manifest scan, got ${scenario.manifestScans}`,
    );
    assert.ok(
      scenario.formatterConstructions <= 3,
      `${scenario.id}: expected at most three formatters, got ${scenario.formatterConstructions}`,
    );
  }
}

test("content freshness uses native TypeScript loading and keeps bounded render work", async () => {
  const { runProbe } = await import("./content_freshness_probe.mjs");
  assertWithinBudgets(await runProbe(currentSource));
});
