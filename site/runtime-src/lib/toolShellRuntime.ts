import { slugifyTag } from "../../src/lib/tagRoutes";
import type { RuntimeLocale } from "./runtimeContent";
import { listRuntimeShellEntries } from "./runtimeContent";
import { buildRuntimeDisplayTool, buildRuntimeHomeTool, buildRuntimeRatgeberPageEntry } from "./toolMachineRuntime";
import { filterToolsByPublishedRatgeberArticles } from "../../shared/toolArticleEligibility.mjs";

export async function getRuntimeToolShellData(locale: RuntimeLocale) {
  const [tools, ratgeber, primaryTools] = await Promise.all([
    listRuntimeShellEntries("tool", locale),
    listRuntimeShellEntries("ratgeber", locale),
    locale === "en" ? listRuntimeShellEntries("tool", "de") : Promise.resolve([]),
  ]);
  const primaryBySlug = new Map(primaryTools.map((entry) => [entry.slug, entry]));
  const eligibleEntries = filterToolsByPublishedRatgeberArticles(tools, ratgeber, locale);
  const tagLabels = [...new Set(tools.flatMap((entry) =>
    Array.isArray(entry.metadata.tags) ? entry.metadata.tags.map(String) : [],
  ))];
  return {
    displayTools: eligibleEntries.map((entry) => buildRuntimeDisplayTool(entry, locale, primaryBySlug.get(entry.slug) ?? entry)),
    homeTools: eligibleEntries.map((entry) => buildRuntimeHomeTool(entry, locale, primaryBySlug.get(entry.slug) ?? entry)),
    tagLabels,
    ratgeber: ratgeber.map(buildRuntimeRatgeberPageEntry),
  };
}

export function resolveRuntimeTag(tags: string[], slug: string) {
  return tags.find((tag) => slugifyTag(tag) === slug) ?? null;
}
