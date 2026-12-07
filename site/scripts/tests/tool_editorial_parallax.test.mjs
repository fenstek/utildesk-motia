import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { getToolEditorialParallax, TOOL_EDITORIAL_PARALLAX_POSTERS } from "../../src/lib/toolEditorialParallax.mjs";

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

test("parallax is scoped to the three approved slugs and exact poster hashes", async () => {
  assert.deepEqual(Object.keys(TOOL_EDITORIAL_PARALLAX_POSTERS).sort(), [
    "anthropic-api",
    "nextcloud",
    "tynker",
  ]);

  for (const [slug, config] of Object.entries(TOOL_EDITORIAL_PARALLAX_POSTERS)) {
    assert.match(config.posterHash, /^[a-f0-9]{64}$/);
    assert.equal(getToolEditorialParallax(slug, config.posterHash)?.depthMap, config.depthMap);
    assert.ok(existsSync(path.join(siteRoot, "runtime-public", config.depthMap.slice(1))));
    const posterPath = path.resolve(siteRoot, "..", "content", "images", "tools", `${slug}-editorial.webp`);
    const posterHash = createHash("sha256").update(readFileSync(posterPath)).digest("hex");
    assert.equal(posterHash, config.posterHash, `${slug} poster hash`);
    assert.equal(getToolEditorialParallax(slug, "0".repeat(64)), null);
  }

  assert.equal(getToolEditorialParallax("obsidian", "bc50e33797f2eb43c905e6fe772ebe68762ce90d01da8dac546c04a575a48e95"), null);
  assert.equal(existsSync(path.join(siteRoot, "runtime-public", "runtime-assets/depth-maps/tool-editorial/obsidian.png")), false);
  assert.equal(getToolEditorialParallax("claude", "b40efb0586746c5729e971ce95145dceac524a827a6afb66e802e508834d7e33"), null);
});
