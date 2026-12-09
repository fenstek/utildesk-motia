import guideBacklinks from "../data/guide-backlinks.json";
import { filterToolsByPublishedArticleBacklinks } from "../../shared/toolArticleEligibility.mjs";

export type ToolArticleLocale = "de" | "en";

export function filterStaticToolsByPublishedArticles<T extends { slug: string }>(
  tools: T[],
  locale: ToolArticleLocale,
) {
  return filterToolsByPublishedArticleBacklinks(tools, guideBacklinks[locale]);
}
