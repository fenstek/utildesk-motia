import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import test, { after, before } from "node:test";
import guideBacklinks from "../../src/data/guide-backlinks.json" with { type: "json" };
import {
  filterItemsByEligibleSlugs,
  filterToolsByPublishedRatgeberArticles,
} from "../../shared/toolArticleEligibility.mjs";
import { selectSearchFocusTools } from "../../src/lib/searchFocus.mjs";

const siteRoot = fileURLToPath(new URL("../..", import.meta.url));
let vite;
let listDisplayTools;
let listCatalogDisplayTools;

before(async () => {
  vite = await createServer({
    root: siteRoot,
    configFile: false,
    server: { middlewareMode: true, hmr: false, ws: false },
    appType: "custom",
  });
  ({ listDisplayTools, listCatalogDisplayTools } = await vite.ssrLoadModule("/src/lib/toolDisplay.ts"));
});

after(async () => {
  await vite?.close();
});

test("generated localized backlink counts and visible card samples match the public article map", async () => {
  assert.equal(Object.keys(guideBacklinks.de).length, 84);
  assert.equal(Object.keys(guideBacklinks.en).length, 85);

  const [allDe, catalogDe, allEn, catalogEn] = await Promise.all([
    listDisplayTools("de"),
    listCatalogDisplayTools("de"),
    listDisplayTools("en"),
    listCatalogDisplayTools("en"),
  ]);

  for (const [locale, all, catalog] of [["de", allDe, catalogDe], ["en", allEn, catalogEn]]) {
    const allSlugs = new Set(all.map(({ slug }) => slug));
    const catalogSlugs = new Set(catalog.map(({ slug }) => slug));
    assert.ok(allSlugs.has("chatgpt"), `${locale} direct-card source contains ChatGPT`);
    assert.ok(allSlugs.has("ableton-live"), `${locale} direct-card source contains Ableton Live`);
    assert.ok(catalogSlugs.has("chatgpt"), `${locale} catalog keeps ChatGPT`);
    assert.ok(!catalogSlugs.has("ableton-live"), `${locale} catalog hides Ableton Live`);
    assert.equal(catalog.length, filterItemsByEligibleSlugs(all, new Set(Object.keys(guideBacklinks[locale]))).length);
  }
});

test("the locale guard requires a localized published article record", () => {
  const tools = [{ slug: "only-de" }, { slug: "en-card" }, { slug: "unlinked" }];
  const germanArticle = {
    slug: "german-guide",
    locale: "de",
    metadata: { relatedTools: [{ title: "Only DE", href: "/tools/only-de/" }] },
  };
  const englishArticle = {
    slug: "english-guide",
    locale: "en",
    metadata: { relatedTools: [{ title: "EN card", href: "/tools/en-card/" }] },
  };

  assert.deepEqual(
    filterToolsByPublishedRatgeberArticles(tools, [germanArticle], "en").map(({ slug }) => slug),
    [],
  );
  assert.deepEqual(
    filterToolsByPublishedRatgeberArticles(tools, [englishArticle], "en").map(({ slug }) => slug),
    ["en-card"],
  );
});

test("linked non-proof tools remain visible in filtered category rows", () => {
  const categoryTools = [
    { slug: "chatgpt", title: "ChatGPT", rawTags: ["AI Chatbots"] },
    { slug: "ableton-live", title: "Ableton Live", rawTags: ["Music"] },
  ];
  const linkedTools = filterToolsByPublishedRatgeberArticles(categoryTools, [{
    slug: "chatgpt-guide",
    locale: "de",
    metadata: { relatedTools: [{ title: "ChatGPT", href: "/tools/chatgpt/" }] },
  }], "de");
  const categoryRows = selectSearchFocusTools(linkedTools.filter((tool) => tool.rawTags.includes("AI Chatbots")), 24);

  assert.deepEqual(categoryRows.map(({ slug }) => slug), ["chatgpt"]);
});

test("backlink collection safely accepts a legal slug named constructor", () => {
  const tools = filterToolsByPublishedRatgeberArticles([{ slug: "constructor" }], [{
    slug: "constructor-guide",
    locale: "en",
    metadata: { relatedTools: [{ title: "Constructor", href: "/en/tools/constructor/" }] },
  }], "en");

  assert.deepEqual(tools.map(({ slug }) => slug), ["constructor"]);
});

test("inventory search expansion rejects hidden API rows before DOM injection", () => {
  const apiItems = [
    { slug: "chatgpt", title: "ChatGPT" },
    { slug: "ableton-live", title: "Ableton Live" },
  ];
  const allowedSlugs = new Set(["chatgpt"]);
  const injected = filterItemsByEligibleSlugs(apiItems, allowedSlugs);
  const query = "ableton";

  assert.deepEqual(injected.map(({ slug }) => slug), ["chatgpt"]);
  assert.equal(injected.filter(({ title }) => title.toLowerCase().includes(query)).length, 0);
});
