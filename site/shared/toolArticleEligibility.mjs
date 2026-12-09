const SITE_ORIGIN = "https://tools.utildesk.de";

const articleMetadata = (article) => article?.metadata ?? article?.data ?? article ?? {};

export function toolSlugFromRatgeberHref(href) {
  const value = String(href ?? "").trim();
  if (!value) return null;

  let url;
  try {
    url = new URL(value, SITE_ORIGIN);
  } catch {
    return null;
  }
  if (url.origin !== SITE_ORIGIN) return null;

  const match = url.pathname.match(/^\/(?:en\/)?tools\/([^/]+)\/?$/i);
  if (!match) return null;
  let slug;
  try {
    slug = decodeURIComponent(match[1]).toLowerCase();
  } catch {
    return null;
  }
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? slug : null;
}

/** Derive card slugs from the already-public articles for one locale. */
export function buildPublishedRatgeberToolBacklinks(articles, locale) {
  const backlinks = Object.create(null);
  for (const article of articles ?? []) {
    if (article?.locale && article.locale !== locale) continue;
    const metadata = articleMetadata(article);
    const slug = String(article.slug ?? metadata.slug ?? "").trim();
    const title = String(article.title ?? metadata.title ?? slug).trim();
    if (!slug || !title) continue;

    const guide = { slug, title, excerpt: String(article.excerpt ?? metadata.excerpt ?? "") };
    for (const tool of Array.isArray(metadata.relatedTools) ? metadata.relatedTools : []) {
      const toolSlug = toolSlugFromRatgeberHref(tool?.href);
      if (toolSlug) (backlinks[toolSlug] ||= []).push(guide);
    }
  }
  return backlinks;
}

export function eligibleToolSlugsFromBacklinks(backlinks) {
  return new Set(Object.entries(backlinks ?? {})
    .filter(([, articles]) => Array.isArray(articles) && articles.length > 0)
    .map(([slug]) => slug));
}

export function filterToolsByPublishedArticleBacklinks(tools, backlinks) {
  const eligible = eligibleToolSlugsFromBacklinks(backlinks);
  return filterItemsByEligibleSlugs(tools, eligible);
}

export function filterToolsByPublishedRatgeberArticles(tools, articles, locale) {
  return filterToolsByPublishedArticleBacklinks(
    tools,
    buildPublishedRatgeberToolBacklinks(articles, locale),
  );
}

export function filterItemsByEligibleSlugs(items, eligibleSlugs) {
  return (items ?? []).filter((item) => eligibleSlugs?.has(String(item?.slug ?? "")));
}
