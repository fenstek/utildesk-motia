import assert from "node:assert/strict";
import test from "node:test";
import { hasOnlyToolHtmlTrackingParams, normalizeToolHtmlCacheKeyUrl } from "../../shared/toolHtmlCacheQuery.mjs";

test("tracking-only tool requests share one cache key across 697 query variants", () => {
  const cacheKeys = new Set();
  for (let index = 0; index < 697; index += 1) {
    const tracking = index % 2 === 0
      ? `utm_source=fixture-${index}`
      : `gclid=fixture-${index}&utm_campaign=fixture`;
    const requestUrl = new URL(`https://tools.utildesk.de/tools/chatgpt/?${tracking}`);
    assert.equal(hasOnlyToolHtmlTrackingParams(requestUrl), true);
    cacheKeys.add(normalizeToolHtmlCacheKeyUrl(requestUrl).href);
  }

  assert.equal(cacheKeys.size, 1);
  assert.equal([...cacheKeys][0], "https://tools.utildesk.de/tools/chatgpt/");
});

test("normalization leaves unknown query values and content revisions in the cache key", () => {
  const unknownQuery = new URL("https://runtime.test/tools/chatgpt/?utm_source=mail&variant=compact");
  assert.equal(hasOnlyToolHtmlTrackingParams(unknownQuery), false);
  assert.equal(normalizeToolHtmlCacheKeyUrl(unknownQuery).search, "?variant=compact");

  const revisionKey = normalizeToolHtmlCacheKeyUrl(new URL(
    "https://runtime.test/tools/chatgpt/?utm_medium=mail&__utildesk_content=7-fixture-hash&__utildesk_renderer=fixture",
  ));
  assert.equal(revisionKey.searchParams.get("__utildesk_content"), "7-fixture-hash");
  assert.equal(revisionKey.searchParams.get("__utildesk_renderer"), "fixture");
  assert.equal(revisionKey.searchParams.has("utm_medium"), false);
});
