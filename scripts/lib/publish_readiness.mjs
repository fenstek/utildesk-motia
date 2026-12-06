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
  // Collapse accents and the legacy mojibake spelling of Produktivität.
  return value.normalize("NFKD").replace(/\p{M}/gu, "").replace(/¤/g, "");
}

function isOfficialUrlPresent(value) {
  const normalized = String(value ?? "").trim().toLowerCase();
  return !MISSING_URL_VALUES.has(normalized);
}

export function inspectPublishInputs({ officialUrl, tags } = {}) {
  const sourceTags = Array.isArray(tags) ? tags : String(tags ?? "").split(",");
  const seen = new Set();
  const normalizedTags = [];
  let hasSpecificTag = false;

  for (const rawTag of sourceTags) {
    const tag = String(rawTag ?? "").trim().toLowerCase();
    if (!tag || seen.has(tag)) continue;

    seen.add(tag);
    normalizedTags.push(tag);
    if (!GENERIC_TAGS.has(comparisonTag(tag))) hasSpecificTag = true;
  }

  return {
    officialUrlPresent: isOfficialUrlPresent(officialUrl),
    normalizedTags,
    hasSpecificTag,
  };
}
