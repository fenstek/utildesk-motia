#!/usr/bin/env node
import { readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import matter from "../site/node_modules/gray-matter/index.js";
import { buildPublishedRatgeberToolBacklinks } from "../site/shared/toolArticleEligibility.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const output = join(root, "site", "src", "data", "guide-backlinks.json");

async function collect(locale) {
  const directory = join(root, "content", ...(locale === "en" ? ["en", "ratgeber"] : ["ratgeber"]));
  const articles = [];
  for (const file of await readdir(directory)) {
    if (!file.endsWith(".md") || file.startsWith("_")) continue;
    const parsed = matter(await readFile(join(directory, file), "utf8"));
    const slug = String(parsed.data.slug || file.replace(/\.md$/, ""));
    articles.push({
      slug,
      locale,
      sourcePath: file,
      title: String(parsed.data.title || slug),
      excerpt: String(parsed.data.excerpt || ""),
      metadata: parsed.data,
    });
  }
  return buildPublishedRatgeberToolBacklinks(articles, locale);
}

const payload = { de: await collect("de"), en: await collect("en") };
await writeFile(output, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
console.log(`Wrote published-article tool backlinks for ${Object.keys(payload.de).length} DE and ${Object.keys(payload.en).length} EN tools`);
