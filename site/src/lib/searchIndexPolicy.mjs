import { classifyToolEntry } from "./toolQuality.mjs";

export const ROBOTS_INDEX_FOLLOW =
  "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1";

export const ROBOTS_NOINDEX_FOLLOW =
  "noindex,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1";

export const INDEXABLE_NEWEST_TOOL_LIMIT = 0;
export const MIN_EDITORIAL_BODY_WORDS = 450;
export const MIN_EDITORIAL_SECTION_MATCHES = 6;

// Temporary 6–8 week search recovery experiment. Roll back by setting this
// to false and restoring the previous proof lists below.
export const SEARCH_RECOVERY_MODE = true;
export const RECOVERY_PROOF_TOOL_SLUGS = new Set([
  "cloudconvert",
  "convertio",
  "smallpdf",
  "tesseract-ocr",
]);
export const RECOVERY_PROOF_RATGEBER_SLUGS = new Set([
  "ki-agenten-zwischen-nachrichten",
  "beste-ocr-apis-rechnungen-deutschland-2026",
  "open-source-ocr-pdfs-tesseract-ocrmypdf-paddleocr",
  "pdf-daten-extrahieren-ki-tools-apis-kosten-vergleich",
  "rechnungen-automatisch-aus-e-mails-auslesen-tools-workflows",
  "make-vs-n8n-vs-zapier-rechnungsautomatisierung",
]);
export const RECOVERY_PROOF_EN_RATGEBER_SLUGS = new Set([
  "ki-agenten-zwischen-nachrichten",
  "beste-ocr-apis-rechnungen-deutschland-2026",
  "open-source-ocr-pdfs-tesseract-ocrmypdf-paddleocr",
  "pdf-daten-extrahieren-ki-tools-apis-kosten-vergleich",
]);

const TRUE_VALUES = new Set(["1", "true", "yes", "index", "indexable"]);
const FALSE_VALUES = new Set(["0", "false", "no", "noindex", "hidden"]);
const EDITORIAL_SECTION_PATTERNS = [
  ["audience", /\b(?:fur wen|who is|who should|geeignet)\b/i],
  ["scenarios", /\b(?:einsatzszenarien|use cases|scenarios)\b/i],
  ["features", /\b(?:hauptfunktionen|funktionen|features|starken|strengths)\b/i],
  ["limits", /\b(?:vorteile|nachteile|grenzen|limits|pros|cons)\b/i],
  ["workflow", /\b(?:workflow|alltag|wirklich zahlt|really matters|praxis)\b/i],
  ["privacy", /\b(?:datenschutz|privacy|daten|data)\b/i],
  ["pricing", /\b(?:preise|kosten|pricing|plans)\b/i],
  ["alternatives", /\b(?:alternativen|alternatives)\b/i],
  ["verdict", /\b(?:redaktionelle|einschatzung|fazit|verdict|assessment)\b/i],
  ["faq", /\b(?:faq|haufige fragen|frequently asked)\b/i],
];
const OWNED_EDITORIAL_HEADING_PATTERN =
  /^(?:workflow-fit|workflow fit|redaktionelle einschatzung|editorial assessment|editorial verdict|was im alltag wirklich zahlt|worauf es wirklich ankommt|praxis-check)\b/i;

const FORCE_INDEX_TOOL_SLUGS = new Set([
  "acapela-group",
  "adobe-enhance-speech",
  "adobe-firefly",
  "adobe-illustrator",
  "adobe-premiere-pro",
  "adobe-xd",
  "ahrefs-content-explorer",
  "airtable",
  "amazon-transcribe",
  "asana",
  "automation-anywhere",
  "aws-sagemaker",
  "azure-machine-learning",
  "beautiful-ai",
  "befunky",
  "blue-prism",
  "bolt-new",
  "canva",
  "chatgpt",
  "claude",
  "clickup",
  "cohere",
  "continue",
  "davinci-resolve",
  "deepinfra",
  "descript",
  "descript-studio-sound",
  "dialogflow",
  "dimensions",
  "elicit",
  "figma",
  "fotojet",
  "gemini",
  "genei",
  "github-copilot",
  "google-calendar",
  "google-gemini",
  "grammarly",
  "hemingway-editor",
  "hubspot",
  "jasper-ai",
  "jupyterlab",
  "kofax-rpa",
  "loom",
  "litmaps",
  "mailbird",
  "make",
  "mendix",
  "microsoft-copilot",
  "microsoft-azure-cognitive-services",
  "midjourney",
  "miro",
  "mural",
  "nintex",
  "notion",
  "nvidia-dgx-systeme",
  "openai-api",
  "opennlp",
  "obs-studio",
  "ourdream-ai",
  "paperpile",
  "perplexity",
  "pipedream",
  "pons",
  "power-bi",
  "poeditor",
  "runway",
  "salesforce-einstein",
  "semrush",
  "snappa",
  "speechify",
  "stable-diffusion",
  "storystream",
  "tableau",
  "tabnine",
  "uipath",
  "ukg-pro",
  "vivavideo",
  "wispr-flow",
  "workday-hcm",
  "youcanbook-me",
  "zapier",
  "zencastr",
  "zoho-crm",
]);

// A small, explicit proof set for Google. These cards have a completed
// editorial pass and represent strategic clusters, but their popularity or
// affiliate metadata is not reliable enough to qualify them automatically.
// Keep the set deliberately small; the long tail remains staged for Google.
const GOOGLE_PROOF_TOOL_SLUGS = new Set([
  "anthropic-api",
  "browser-use",
  "claude-tag",
  "figjam",
  "google-jules",
  "gradio",
  "hermes-agent",
  "litellm",
  "microsoft-agent-framework",
  "obsidian",
  "openai-codex",
  "openart-director",
  "roam-research",
  "servicenow",
  "streamlit",
]);

const normalizeBooleanLike = (value) => {
  if (typeof value === "boolean") return value;
  const normalized = String(value ?? "").trim().toLowerCase();
  if (TRUE_VALUES.has(normalized)) return true;
  if (FALSE_VALUES.has(normalized)) return false;
  return null;
};

const asNumber = (value) => {
  const number = Number(value || 0);
  return Number.isFinite(number) ? number : 0;
};

const normalizeSearchText = (value) =>
  String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\u00df/g, "ss")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const countMarkdownWords = (value) =>
  normalizeSearchText(value)
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[`*_>#()[\]{}.,;:!?/\\|+=~]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;

const countEditorialSectionMatches = (content) => {
  const headings = String(content ?? "").match(/^#{2,3}\s+(.+)$/gm) ?? [];
  const matched = new Set();

  for (const heading of headings) {
    const normalizedHeading = normalizeSearchText(heading.replace(/^#{2,3}\s+/, ""));
    for (const [section, pattern] of EDITORIAL_SECTION_PATTERNS) {
      if (pattern.test(normalizedHeading)) {
        matched.add(section);
      }
    }
  }

  return matched.size;
};

const hasOwnedEditorialHeading = (content) => {
  const headings = String(content ?? "").match(/^#{2,3}\s+(.+)$/gm) ?? [];
  return headings.some((heading) =>
    OWNED_EDITORIAL_HEADING_PATTERN.test(normalizeSearchText(heading.replace(/^#{2,3}\s+/, ""))),
  );
};

const hasSubstantialEditorialBody = (content) => {
  const wordCount = countMarkdownWords(content);
  if (wordCount < MIN_EDITORIAL_BODY_WORDS) return false;
  if (!hasOwnedEditorialHeading(content)) return false;
  return countEditorialSectionMatches(content) >= MIN_EDITORIAL_SECTION_MATCHES;
};

export const getToolSearchIndexDecision = (entry, options = {}) => {
  const slug = String(entry?.slug ?? entry?.data?.slug ?? "").trim();
  const data = entry?.data ?? {};
  const explicit =
    normalizeBooleanLike(data.search_index) ??
    normalizeBooleanLike(data.indexable) ??
    normalizeBooleanLike(data.index);

  if (explicit === false) {
    return {
      indexable: false,
      robots: ROBOTS_NOINDEX_FOLLOW,
      googlebotRobots: null,
      reason: "frontmatter_noindex",
    };
  }

  if (SEARCH_RECOVERY_MODE) {
    const indexable = RECOVERY_PROOF_TOOL_SLUGS.has(slug);
    return {
      indexable,
      robots: indexable ? ROBOTS_INDEX_FOLLOW : ROBOTS_NOINDEX_FOLLOW,
      googlebotRobots: null,
      reason: indexable ? "recovery_proof_tool" : "recovery_non_proof_tool",
    };
  }

  if (explicit === true) {
    return {
      indexable: true,
      robots: ROBOTS_INDEX_FOLLOW,
      googlebotRobots: null,
      reason: "frontmatter_index",
    };
  }

  if (GOOGLE_PROOF_TOOL_SLUGS.has(slug)) {
    return {
      indexable: true,
      robots: ROBOTS_INDEX_FOLLOW,
      googlebotRobots: null,
      reason: "google_proof_set",
    };
  }

  const popularity = asNumber(data.popularity);
  const addedAtRank = asNumber(options.addedAtRank);
  const hasAffiliate = Boolean(String(data.affiliate_url || "").trim());
  const quality = classifyToolEntry(entry);
  const tierDNoindex =
    quality.tier === "D" && (quality.bodyLen < 4000 || (!hasAffiliate && popularity <= 0));

  if (quality.tier === "A" || quality.tier === "B") {
    return {
      indexable: true,
      robots: ROBOTS_INDEX_FOLLOW,
      googlebotRobots: null,
      reason: "curated_tier",
    };
  }

  if (tierDNoindex) {
    // Keep non-Google crawlers indexable; Google staging is expressed only via googlebot.
    return {
      indexable: false,
      robots: ROBOTS_INDEX_FOLLOW,
      googlebotRobots: ROBOTS_NOINDEX_FOLLOW,
      reason: "tier_d_thin_or_unmonetized",
    };
  }

  const hasEditorialBody = hasSubstantialEditorialBody(entry?.content);

  const indexable =
    FORCE_INDEX_TOOL_SLUGS.has(slug) ||
    popularity > 0 ||
    hasAffiliate ||
    (addedAtRank > 0 && addedAtRank <= INDEXABLE_NEWEST_TOOL_LIMIT);

  const reason = FORCE_INDEX_TOOL_SLUGS.has(slug)
    ? "core_tool"
    : popularity > 0
      ? "popular_tool"
      : hasAffiliate
        ? "partner_tool"
        : addedAtRank > 0 && addedAtRank <= INDEXABLE_NEWEST_TOOL_LIMIT
          ? "newest_tool"
          : hasEditorialBody
            ? "editorial_body_unstaged"
            : "long_tail_tool";

  return {
    indexable,
    robots: ROBOTS_INDEX_FOLLOW,
    googlebotRobots: indexable ? null : ROBOTS_NOINDEX_FOLLOW,
    reason,
  };
};

export const getRecoveryPageRobots = (pathname) => {
  if (!SEARCH_RECOVERY_MODE) return null;
  const normalized = String(pathname || "").replace(/\/$/, "") || "/";
  if (normalized === "/" || normalized === "/tools" || normalized === "/methodologie") {
    return ROBOTS_INDEX_FOLLOW;
  }
  if (normalized === "/ratgeber") return ROBOTS_INDEX_FOLLOW;
  const match = normalized.match(/^\/ratgeber\/([^/]+)$/);
  if (match && RECOVERY_PROOF_RATGEBER_SLUGS.has(match[1])) {
    return ROBOTS_INDEX_FOLLOW;
  }
  const englishMatch = normalized.match(/^\/en\/ratgeber\/([^/]+)$/);
  if (englishMatch && RECOVERY_PROOF_EN_RATGEBER_SLUGS.has(englishMatch[1])) {
    return ROBOTS_INDEX_FOLLOW;
  }
  return ROBOTS_NOINDEX_FOLLOW;
};

export const createToolAddedAtRankMap = (manifest = {}) => {
  const rankMap = new Map();
  Object.entries(manifest)
    .map(([slug, value]) => [slug, asNumber(value)])
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), "en"))
    .forEach(([slug], index) => {
      rankMap.set(String(slug), index + 1);
    });
  return rankMap;
};
