const MISSING_URL_VALUES = new Set([
  "",
  "nan",
  "null",
  "undefined",
  "none",
  '""',
  "''",
]);

const GENERIC_TAGS = new Set([
  "ai",
  "produktivitat",
  "produktivitaet",
]);

function comparisonTag(value) {
  // Also collapse the legacy mojibake spelling of the generic productivity tag.
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/¤/g, "");
}

export function isOfficialUrlPresent(value) {
  const normalized = String(value ?? "").trim().toLowerCase();
  return !MISSING_URL_VALUES.has(normalized);
}

export function normalizePublishTags(value) {
  const source = Array.isArray(value) ? value : String(value ?? "").split(",");
  const seen = new Set();
  const tags = [];

  for (const rawTag of source) {
    const tag = String(rawTag ?? "").trim().toLowerCase();
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
  }

  return tags;
}

export function hasSpecificPublishTag(value) {
  return normalizePublishTags(value).some((tag) => !GENERIC_TAGS.has(comparisonTag(tag)));
}

export function inspectPublishInputs({ officialUrl, tags } = {}) {
  const normalizedTags = normalizePublishTags(tags);
  const officialUrlPresent = isOfficialUrlPresent(officialUrl);
  const hasSpecificTag = normalizedTags.some((tag) => !GENERIC_TAGS.has(comparisonTag(tag)));
  const reasons = [];

  if (!officialUrlPresent) reasons.push("missing_official_url");
  if (!hasSpecificTag) reasons.push("missing_specific_tag");

  return {
    inputsOk: reasons.length === 0,
    officialUrlPresent,
    normalizedTags,
    hasSpecificTag,
    reasons,
  };
}
