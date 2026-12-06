import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { checkDisabledTools } from "../checks/disabled_tools.mjs";

function withFixture(run) {
  const root = mkdtempSync(path.join(os.tmpdir(), "utildesk-agent-check-"));
  try {
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function fixtureConfig(root) {
  const sitemapPath = path.join(root, "sitemap.xml");
  const distDir = path.join(root, "dist");
  mkdirSync(distDir);
  return {
    disabledSlugs: ["kreator", "suno"],
    sitemapPath,
    distDirs: [distDir],
  };
}

test("disabled-tool guard passes when sitemap and artifacts omit disabled slugs", () => {
  withFixture((root) => {
    const config = fixtureConfig(root);
    writeFileSync(config.sitemapPath, "<urlset><loc>https://example.test/tools/active/</loc></urlset>");
    writeFileSync(path.join(config.distDirs[0], "index.html"), "<a href='/tools/active/'>Active</a>");

    const result = checkDisabledTools(config);
    assert.equal(result.ok, true);
    assert.deepEqual(result.reasons, undefined);
    assert.deepEqual(result.checkedDirs, [config.distDirs[0]]);
  });
});

test("disabled-tool guard fails when a disabled slug appears in the sitemap", () => {
  withFixture((root) => {
    const config = fixtureConfig(root);
    writeFileSync(config.sitemapPath, "<loc>https://example.test/tools/suno/</loc>");

    const result = checkDisabledTools(config);
    assert.equal(result.ok, false);
    assert.deepEqual(result.reasons, [`FOUND in ${config.sitemapPath}: /tools/suno/`]);
  });
});

test("disabled-tool guard fails when a disabled slug appears in a built artifact", () => {
  withFixture((root) => {
    const config = fixtureConfig(root);
    writeFileSync(config.sitemapPath, "<urlset />");
    writeFileSync(path.join(config.distDirs[0], "catalog.json"), '{"href":"/tools/kreator/"}');

    const result = checkDisabledTools(config);
    assert.equal(result.ok, false);
    assert.deepEqual(result.reasons, [
      `FOUND in ${path.join(config.distDirs[0], "catalog.json")}: /tools/kreator/`,
    ]);
  });
});

test("disabled-tool guard reports a missing sitemap as a failure", () => {
  withFixture((root) => {
    const result = checkDisabledTools({
      disabledSlugs: ["suno"],
      sitemapPath: path.join(root, "missing-sitemap.xml"),
      distDirs: [],
    });

    assert.equal(result.ok, false);
    assert.match(result.reasons[0], /Missing sitemap/);
  });
});
