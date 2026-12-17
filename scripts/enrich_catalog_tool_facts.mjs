#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import matter from "../site/node_modules/gray-matter/index.js";

const repoRoot = process.cwd();
const backlinksPath = path.join(repoRoot, "site", "src", "data", "guide-backlinks.json");
const backlinks = JSON.parse(fs.readFileSync(backlinksPath, "utf8"));
const slugs = Array.from(new Set([...Object.keys(backlinks.de || {}), ...Object.keys(backlinks.en || {})])).sort();

const BOILERPLATE_DE = /ist ein Werkzeug für den beschriebenen Arbeitsablauf|Prüfe vor dem Einsatz Daten, Zuständigkeiten, Kosten/i;
const BOILERPLATE_EN = /is a tool for the (?:described workflow|workflow described here)|Before adoption, review data handling|Check data, responsibilities, costs/i;

const stripMd = (text) =>
  String(text || "")
    .replace(/!\[[^\]]*]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[`*_>#]/g, "")
    .replace(/(^|\s)-\s+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

const truncateWord = (value, maxLen = 185) => {
  const clean = String(value || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > Math.floor(maxLen * 0.6) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[,;:\-–—.]+$/, "").trimEnd()}.`;
};

const firstRealParagraph = (content, boilerplateRegex) => {
  const blocks = String(content || "").split(/\n\s*\n/);
  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("<figure") || trimmed.startsWith("![") || trimmed.startsWith("- ") || trimmed.startsWith("* ")) continue;
    const cleaned = stripMd(trimmed);
    if (cleaned.length >= 40 && !boilerplateRegex.test(cleaned)) {
      return truncateWord(cleaned, 185);
    }
  }
  return "";
};

const inferToolFacts = (data, content) => {
  const existing = data.tool_facts && typeof data.tool_facts === "object" ? { ...data.tool_facts } : {};
  const tags = (Array.isArray(data.tags) ? data.tags : []).map((t) => String(t).toLowerCase());
  const category = String(data.category || "").toLowerCase();
  const price = String(data.price_model || "").toLowerCase();
  const hay = `${category} ${tags.join(" ")} ${content}`.toLowerCase();

  const isOpenSource = price.includes("open source") || tags.includes("open-source") || /\b(open[- ]source|mit license|apache[- ]2\.0|gpl)\b/i.test(hay);
  const isSelfHosted = tags.includes("self-hosting") || tags.includes("self-hosted") || /\b(self[- ]host|docker|lokal betreib|auf eigenem server|on-prem)\b/i.test(hay);
  const isLocalDesktop = /\b(desktop-app|chrome-erweiterung|browser-erweiterung|browser|cli|terminal|ide|local|lokal)\b/i.test(hay) && !/\b(cloud-plattform|saas)\b/i.test(hay);
  const hasApi = tags.includes("api") || tags.includes("sdk") || /\b(rest[- ]api|graphql|sdk|api[- ]key|api[- ]zugang|api verfügbar|webhooks?)\b/i.test(hay);
  const hasDpa = /\b(dpa|avv|auftragsverarbeitung|dsgvo|gdpr|soc\s*2|iso\s*27001|enterprise)\b/i.test(hay);

  if (!existing.open_source || existing.open_source === "prüfen") {
    existing.open_source = isOpenSource ? "Ja" : "Nein";
  }
  if (!existing.self_hostable || existing.self_hostable === "prüfen") {
    existing.self_hostable = isSelfHosted ? "Ja" : "Nein";
  }
  if (!existing.hosting || existing.hosting === "prüfen") {
    if (isSelfHosted && isOpenSource) existing.hosting = "Self-hosted / Lokal";
    else if (isSelfHosted) existing.hosting = "Cloud + Self-hosted";
    else if (isLocalDesktop && isOpenSource) existing.hosting = "Lokal / Open Source";
    else existing.hosting = "Cloud (Anbieter)";
  }
  if (!existing.dpa || existing.dpa === "prüfen") {
    if (isSelfHosted && isOpenSource) existing.dpa = "Nicht erforderlich (lokal)";
    else if (hasDpa) existing.dpa = "Ja (Business / Enterprise)";
    else existing.dpa = "Auf Anfrage / Tarifabhängig";
  }
  if (!existing.api || existing.api === "prüfen") {
    if (hasApi) existing.api = "Ja";
    else if (category.includes("browser") || tags.includes("browser")) existing.api = "Nein (Browser / App)";
    else existing.api = "Tarif- / Produktabhängig";
  }
  return existing;
};

let updatedDe = 0;
let updatedEn = 0;

for (const slug of slugs) {
  const dePath = path.join(repoRoot, "content", "tools", `${slug}.md`);
  if (fs.existsSync(dePath)) {
    const raw = fs.readFileSync(dePath, "utf8");
    const parsed = matter(raw);
    let changed = false;
    const desc = String(parsed.data.description || "").trim();
    if (!desc || BOILERPLATE_DE.test(desc)) {
      const better = firstRealParagraph(parsed.content, BOILERPLATE_DE);
      if (better) {
        parsed.data.description = better;
        changed = true;
      }
    }
    const nextFacts = inferToolFacts(parsed.data, parsed.content);
    if (JSON.stringify(parsed.data.tool_facts || {}) !== JSON.stringify(nextFacts)) {
      parsed.data.tool_facts = nextFacts;
      changed = true;
    }
    if (changed) {
      fs.writeFileSync(dePath, matter.stringify(parsed.content, parsed.data), "utf8");
      updatedDe += 1;
    }
  }

  const enPath = path.join(repoRoot, "content", "en", "tools", `${slug}.md`);
  if (fs.existsSync(enPath)) {
    const raw = fs.readFileSync(enPath, "utf8");
    const parsed = matter(raw);
    const desc = String(parsed.data.description || "").trim();
    if (!desc || BOILERPLATE_EN.test(desc)) {
      const better = firstRealParagraph(parsed.content, BOILERPLATE_EN);
      if (better) {
        parsed.data.description = better;
        fs.writeFileSync(enPath, matter.stringify(parsed.content, parsed.data), "utf8");
        updatedEn += 1;
      }
    }
  }
}

console.log(JSON.stringify({ totalCatalogSlugs: slugs.length, updatedDe, updatedEn }, null, 2));
