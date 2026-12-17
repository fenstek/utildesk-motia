// Client-side Decision Desk enhancements:
// 1. Live Command Palette (⌘K) search across tools & guides
// 2. Compare 2-3 tools side-by-side + Shortlist (Merkliste) persisted in localStorage
// 3. Active filter chips in /tools/ inventory

type Locale = "de" | "en";

interface ToolApiItem {
  slug: string;
  title: string;
  category?: string | null;
  priceModel?: string | null;
  price_model?: string | null;
  tags?: string[];
  excerpt?: string;
  description?: string;
  editorialVerdict?: string | null;
}

interface GuideApiItem {
  slug: string;
  title: string;
  excerpt?: string;
  category?: string;
}

const locale: Locale = document.documentElement.lang?.toLowerCase().startsWith("en") ? "en" : "de";
const prefix = locale === "en" ? "/en" : "";

const COMPARE_KEY = "utildesk-desk-compare-v1";
const SHORTLIST_KEY = "utildesk-desk-shortlist-v1";
const MAX_COMPARE = 3;

const copy = locale === "en"
  ? {
      toolsGroup: "Tools",
      guidesGroup: "Guides",
      noMatches: "No direct matches. Press Enter to search the full index.",
      compare: "Compare",
      comparing: "Comparing",
      save: "Save",
      saved: "Saved",
      compareNow: "Compare now",
      shortlist: "Shortlist",
      copyMd: "Copy Markdown",
      copied: "Copied!",
      clear: "Clear",
      close: "Close",
      compareTitle: "Side-by-side comparison",
      shortlistTitle: "Your saved shortlist",
      colMetric: "Criterion",
      rowVerdict: "Verdict",
      rowCategory: "Category",
      rowPrice: "Pricing",
      rowTags: "Tags",
      rowSummary: "Summary",
      rowLink: "File",
      openFile: "Open file ↗",
      resetAll: "Reset all",
    }
  : {
      toolsGroup: "Tools",
      guidesGroup: "Ratgeber",
      noMatches: "Keine direkten Treffer. Enter durchsucht den gesamten Index.",
      compare: "Vergleichen",
      comparing: "Im Vergleich",
      save: "Merken",
      saved: "Gemerkt",
      compareNow: "Jetzt vergleichen",
      shortlist: "Merkliste",
      copyMd: "Markdown kopieren",
      copied: "Kopiert!",
      clear: "Leeren",
      close: "Schließen",
      compareTitle: "Direktvergleich",
      shortlistTitle: "Deine Merkliste",
      colMetric: "Kriterium",
      rowVerdict: "Verdikt",
      rowCategory: "Kategorie",
      rowPrice: "Preismodell",
      rowTags: "Tags",
      rowSummary: "Einordnung",
      rowLink: "Akte",
      openFile: "Akte öffnen ↗",
      resetAll: "Alle zurücksetzen",
    };

let catalogCache: Promise<{ tools: ToolApiItem[]; guides: GuideApiItem[] }> | null = null;

const loadCatalog = () => {
  if (catalogCache) return catalogCache;
  catalogCache = Promise.all([
    fetch(`${prefix}/api/tools.json`, { headers: { Accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .catch(() => ({ items: [] })),
    fetch(`${prefix}/api/ratgeber.json`, { headers: { Accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .catch(() => ({ items: [] })),
  ]).then(([toolsPayload, guidesPayload]) => ({
    tools: Array.isArray(toolsPayload?.items) ? (toolsPayload.items as ToolApiItem[]) : [],
    guides: Array.isArray(guidesPayload?.items) ? (guidesPayload.items as GuideApiItem[]) : [],
  }));
  return catalogCache;
};

const readList = (key: string): string[] => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
};

const writeList = (key: string, items: string[]) => {
  try {
    localStorage.setItem(key, JSON.stringify([...new Set(items)]));
  } catch {
    // ignore storage errors
  }
};

const verdictLabel = (verdict?: string | null) => {
  const map: Record<string, string> = locale === "en"
    ? {
        recommend: "✓ Recommend",
        caution: "◐ With caveat",
        overrated: "⊘ Overrated",
        reject: "× Not recommended",
      }
    : {
        recommend: "✓ Empfehlen",
        caution: "◐ Mit Vorbehalt",
        overrated: "⊘ Überbewertet",
        reject: "× Nicht empfehlen",
      };
  return (verdict && map[verdict]) || (locale === "en" ? "— Pending" : "— Offen");
};

// ---------------------------------------------------------------------------
// 1. Live Command Palette (⌘K)
// ---------------------------------------------------------------------------
const initCommandPalette = () => {
  const dialog = document.getElementById("site-command");
  if (!(dialog instanceof HTMLDialogElement)) return;
  const input = dialog.querySelector<HTMLInputElement>("[data-command-input]");
  const resultsEl = dialog.querySelector<HTMLElement>("[data-command-results]");
  if (!input || !resultsEl) return;

  let activeIndex = -1;

  const setActive = (index: number) => {
    const links = Array.from(resultsEl.querySelectorAll<HTMLAnchorElement>(".site-command-result-item"));
    if (links.length === 0) {
      activeIndex = -1;
      return;
    }
    activeIndex = (index + links.length) % links.length;
    links.forEach((link, idx) => {
      link.setAttribute("aria-selected", String(idx === activeIndex));
      if (idx === activeIndex) link.scrollIntoView({ block: "nearest" });
    });
  };

  const renderResults = async (rawQuery: string) => {
    const q = rawQuery.trim().toLowerCase();
    if (q.length < 2) {
      resultsEl.hidden = true;
      resultsEl.innerHTML = "";
      activeIndex = -1;
      return;
    }

    const { tools, guides } = await loadCatalog();
    const matchedTools = tools
      .filter((item) => {
        const hay = [item.title, item.slug, item.category, ...(item.tags || []), item.excerpt, item.description]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);

    const matchedGuides = guides
      .filter((item) => {
        const hay = [item.title, item.slug, item.category, item.excerpt].filter(Boolean).join(" ").toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 3);

    resultsEl.innerHTML = "";
    resultsEl.hidden = false;
    activeIndex = -1;

    if (matchedTools.length === 0 && matchedGuides.length === 0) {
      const empty = document.createElement("p");
      empty.className = "site-command-empty";
      empty.textContent = copy.noMatches;
      resultsEl.append(empty);
      return;
    }

    if (matchedTools.length > 0) {
      const group = document.createElement("div");
      group.className = "site-command-group-label";
      group.textContent = `${copy.toolsGroup} (${matchedTools.length})`;
      resultsEl.append(group);

      matchedTools.forEach((tool) => {
        const a = document.createElement("a");
        a.className = "site-command-result-item";
        a.href = `${prefix}/tools/${encodeURIComponent(tool.slug)}/`;
        a.setAttribute("role", "option");
        a.setAttribute("aria-selected", "false");

        const title = document.createElement("span");
        title.className = "site-command-result-title";
        title.textContent = tool.title;

        const meta = document.createElement("span");
        meta.className = "site-command-result-meta";
        meta.textContent = [verdictLabel(tool.editorialVerdict), tool.category].filter(Boolean).join(" · ");

        const desc = document.createElement("p");
        desc.className = "site-command-result-desc";
        desc.textContent = tool.excerpt || tool.description || "";

        a.append(title, meta, desc);
        resultsEl.append(a);
      });
    }

    if (matchedGuides.length > 0) {
      const group = document.createElement("div");
      group.className = "site-command-group-label";
      group.textContent = `${copy.guidesGroup} (${matchedGuides.length})`;
      resultsEl.append(group);

      matchedGuides.forEach((guide) => {
        const a = document.createElement("a");
        a.className = "site-command-result-item";
        a.href = `${prefix}/ratgeber/${encodeURIComponent(guide.slug)}/`;
        a.setAttribute("role", "option");
        a.setAttribute("aria-selected", "false");

        const title = document.createElement("span");
        title.className = "site-command-result-title";
        title.textContent = guide.title;

        const meta = document.createElement("span");
        meta.className = "site-command-result-meta";
        meta.textContent = guide.category || copy.guidesGroup;

        const desc = document.createElement("p");
        desc.className = "site-command-result-desc";
        desc.textContent = guide.excerpt || "";

        a.append(title, meta, desc);
        resultsEl.append(a);
      });
    }
  };

  input.addEventListener("focus", () => {
    void loadCatalog();
  });
  input.addEventListener("input", () => {
    void renderResults(input.value);
  });
  input.addEventListener("keydown", (event) => {
    const links = Array.from(resultsEl.querySelectorAll<HTMLAnchorElement>(".site-command-result-item"));
    if (links.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(activeIndex + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(activeIndex <= 0 ? links.length - 1 : activeIndex - 1);
    } else if (event.key === "Enter" && activeIndex >= 0 && links[activeIndex]) {
      event.preventDefault();
      window.location.href = links[activeIndex].href;
    }
  });
};

// ---------------------------------------------------------------------------
// 2. Compare & Shortlist (Merkliste)
// ---------------------------------------------------------------------------
const initCompareAndShortlist = () => {
  const getCompare = () => readList(COMPARE_KEY).slice(0, MAX_COMPARE);
  const getShortlist = () => readList(SHORTLIST_KEY);

  let tray = document.querySelector<HTMLElement>("[data-desk-tray]");
  if (!tray) {
    tray = document.createElement("aside");
    tray.className = "desk-tray";
    tray.dataset.deskTray = "true";
    tray.hidden = true;
    tray.setAttribute("aria-label", copy.compareTitle);
    document.body.append(tray);
  }

  let modal = document.querySelector<HTMLDialogElement>("[data-desk-dialog]");
  if (!modal) {
    modal = document.createElement("dialog");
    modal.className = "desk-compare-dialog";
    modal.dataset.deskDialog = "true";
    document.body.append(modal);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) modal?.close();
    });
  }

  const openTableModal = async (mode: "compare" | "shortlist") => {
    if (!modal) return;
    const slugs = mode === "compare" ? getCompare() : getShortlist();
    if (slugs.length === 0) return;

    const { tools } = await loadCatalog();
    const bySlug = new Map(tools.map((item) => [item.slug, item]));
    const selected = slugs.map((slug) => bySlug.get(slug) ?? { slug, title: slug });

    const markdownLines = [
      `| ${copy.colMetric} | ${selected.map((t) => t.title).join(" | ")} |`,
      `| --- | ${selected.map(() => "---").join(" | ")} |`,
      `| ${copy.rowVerdict} | ${selected.map((t) => verdictLabel(t.editorialVerdict)).join(" | ")} |`,
      `| ${copy.rowCategory} | ${selected.map((t) => t.category || "—").join(" | ")} |`,
      `| ${copy.rowPrice} | ${selected.map((t) => t.priceModel || t.price_model || "—").join(" | ")} |`,
      `| ${copy.rowTags} | ${selected.map((t) => (t.tags || []).slice(0, 3).map((tag) => `#${tag}`).join(", ") || "—").join(" | ")} |`,
      `| ${copy.rowLink} | ${selected.map((t) => `https://tools.utildesk.de${prefix}/tools/${t.slug}/`).join(" | ")} |`,
    ].join("\n");

    modal.innerHTML = "";
    const inner = document.createElement("div");
    inner.className = "desk-compare-inner";

    const head = document.createElement("div");
    head.className = "site-command-head";

    const titleWrap = document.createElement("div");
    const kicker = document.createElement("p");
    kicker.className = "site-command-kicker";
    kicker.textContent = "UTILDESK · DECISION DESK";
    const h2 = document.createElement("h2");
    h2.textContent = mode === "compare" ? copy.compareTitle : copy.shortlistTitle;
    titleWrap.append(kicker, h2);

    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.gap = "8px";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "desk-mini-btn";
    copyBtn.textContent = copy.copyMd;
    copyBtn.addEventListener("click", () => {
      navigator.clipboard?.writeText(markdownLines).then(() => {
        copyBtn.textContent = copy.copied;
        window.setTimeout(() => {
          copyBtn.textContent = copy.copyMd;
        }, 1600);
      });
    });

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "site-command-close";
    closeBtn.textContent = "×";
    closeBtn.setAttribute("aria-label", copy.close);
    closeBtn.addEventListener("click", () => modal?.close());

    actions.append(copyBtn, closeBtn);
    head.append(titleWrap, actions);

    const wrap = document.createElement("div");
    wrap.className = "desk-compare-table-wrap";
    const table = document.createElement("table");
    table.className = "desk-compare-table";

    const thead = document.createElement("thead");
    const trHead = document.createElement("tr");
    const th0 = document.createElement("th");
    th0.textContent = copy.colMetric;
    trHead.append(th0);
    selected.forEach((tool) => {
      const th = document.createElement("th");
      th.textContent = tool.title;
      trHead.append(th);
    });
    thead.append(trHead);

    const tbody = document.createElement("tbody");
    const addRow = (label: string, values: (string | HTMLElement)[]) => {
      const tr = document.createElement("tr");
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = label;
      tr.append(th);
      values.forEach((val) => {
        const td = document.createElement("td");
        if (typeof val === "string") td.textContent = val;
        else td.append(val);
        tr.append(td);
      });
      tbody.append(tr);
    };

    addRow(copy.rowVerdict, selected.map((t) => verdictLabel(t.editorialVerdict)));
    addRow(copy.rowCategory, selected.map((t) => t.category || "—"));
    addRow(copy.rowPrice, selected.map((t) => t.priceModel || t.price_model || "—"));
    addRow(copy.rowTags, selected.map((t) => (t.tags || []).slice(0, 4).map((tag) => `#${tag}`).join(" ") || "—"));
    addRow(copy.rowSummary, selected.map((t) => t.excerpt || t.description || "—"));
    addRow(
      copy.rowLink,
      selected.map((t) => {
        const a = document.createElement("a");
        a.href = `${prefix}/tools/${encodeURIComponent(t.slug)}/`;
        a.textContent = copy.openFile;
        return a;
      }),
    );

    table.append(thead, tbody);
    wrap.append(table);
    inner.append(head, wrap);
    modal.append(inner);
    modal.showModal();
  };

  const syncButtonsAndTray = () => {
    const compare = new Set(getCompare());
    const shortlist = new Set(getShortlist());

    document.querySelectorAll<HTMLButtonElement>("[data-desk-compare]").forEach((btn) => {
      const slug = btn.dataset.deskCompare || "";
      const active = compare.has(slug);
      btn.setAttribute("aria-pressed", String(active));
      btn.textContent = active ? `✓ ${copy.comparing}` : `⇄ ${copy.compare}`;
    });

    document.querySelectorAll<HTMLButtonElement>("[data-desk-save]").forEach((btn) => {
      const slug = btn.dataset.deskSave || "";
      const active = shortlist.has(slug);
      btn.setAttribute("aria-pressed", String(active));
      btn.textContent = active ? `★ ${copy.saved}` : `☆ ${copy.save}`;
    });

    if (!tray) return;
    if (compare.size === 0 && shortlist.size === 0) {
      tray.hidden = true;
      return;
    }

    tray.hidden = false;
    tray.innerHTML = "";

    if (compare.size > 0) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "desk-tray-btn desk-tray-btn-primary";
      btn.textContent = `${copy.compareNow} (${compare.size}/${MAX_COMPARE})`;
      btn.addEventListener("click", () => void openTableModal("compare"));
      tray.append(btn);
    }

    if (shortlist.size > 0) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "desk-tray-btn";
      btn.textContent = `★ ${copy.shortlist} (${shortlist.size})`;
      btn.addEventListener("click", () => void openTableModal("shortlist"));
      tray.append(btn);
    }

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "desk-tray-btn";
    clearBtn.textContent = copy.clear;
    clearBtn.addEventListener("click", () => {
      writeList(COMPARE_KEY, []);
      writeList(SHORTLIST_KEY, []);
      syncButtonsAndTray();
    });
    tray.append(clearBtn);
  };

  const toggleCompare = (slug: string) => {
    const current = getCompare();
    const next = current.includes(slug)
      ? current.filter((item) => item !== slug)
      : [...current.slice(-(MAX_COMPARE - 1)), slug];
    writeList(COMPARE_KEY, next);
    syncButtonsAndTray();
  };

  const toggleShortlist = (slug: string) => {
    const current = getShortlist();
    const next = current.includes(slug)
      ? current.filter((item) => item !== slug)
      : [...current, slug];
    writeList(SHORTLIST_KEY, next);
    syncButtonsAndTray();
  };

  const enhanceToolCards = () => {
    document.querySelectorAll<HTMLElement>("#tools-grid .tool-card[data-slug]").forEach((card) => {
      if (card.dataset.deskEnhanced === "true") return;
      const slug = card.dataset.slug;
      if (!slug) return;
      card.dataset.deskEnhanced = "true";

      const info = card.querySelector(".tool-info") || card;
      const actions = document.createElement("div");
      actions.className = "desk-row-actions";

      const compareBtn = document.createElement("button");
      compareBtn.type = "button";
      compareBtn.className = "desk-mini-btn";
      compareBtn.dataset.deskCompare = slug;

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "desk-mini-btn";
      saveBtn.dataset.deskSave = slug;

      actions.append(compareBtn, saveBtn);
      info.append(actions);
    });
    syncButtonsAndTray();
  };

  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const compareBtn = target?.closest<HTMLButtonElement>("[data-desk-compare]");
    if (compareBtn) {
      event.preventDefault();
      event.stopPropagation();
      const slug = compareBtn.dataset.deskCompare;
      if (slug) toggleCompare(slug);
      return;
    }
    const saveBtn = target?.closest<HTMLButtonElement>("[data-desk-save]");
    if (saveBtn) {
      event.preventDefault();
      event.stopPropagation();
      const slug = saveBtn.dataset.deskSave;
      if (slug) toggleShortlist(slug);
    }
  });

  const enhanceDetailActions = () => {
    const match = window.location.pathname.match(/^\/(?:en\/)?tools\/([^/]+)\/?$/);
    if (!match || match[1] === "tag") return;
    const slug = decodeURIComponent(match[1]);
    const actions = document.querySelector<HTMLElement>(".akte-actions");
    if (!actions || actions.querySelector("[data-desk-compare]")) return;

    const compareBtn = document.createElement("button");
    compareBtn.type = "button";
    compareBtn.className = "akte-action akte-action-ghost desk-detail-btn";
    compareBtn.dataset.deskCompare = slug;
    compareBtn.setAttribute("aria-pressed", "false");

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "akte-action akte-action-ghost desk-detail-btn";
    saveBtn.dataset.deskSave = slug;
    saveBtn.setAttribute("aria-pressed", "false");

    actions.append(compareBtn, saveBtn);
  };

  enhanceDetailActions();
  enhanceToolCards();
  window.addEventListener("utildesk:inventory-ready", enhanceToolCards);
};

// ---------------------------------------------------------------------------
// 3. Active filter chips bar in /tools/
// ---------------------------------------------------------------------------
const initActiveFilterChips = () => {
  const container = document.getElementById("active-filters");
  const searchInput = document.getElementById("search-input") as HTMLInputElement | null;
  if (!container || !searchInput) return;

  const renderChips = () => {
    const chips: Array<{ label: string; clear: () => void }> = [];

    if (searchInput.value.trim()) {
      chips.push({
        label: `${locale === "en" ? "Search" : "Suche"}: "${searchInput.value.trim()}"`,
        clear: () => {
          searchInput.value = "";
          searchInput.dispatchEvent(new Event("input", { bubbles: true }));
        },
      });
    }

    document.querySelectorAll<HTMLElement>("[data-filter-type].active, [data-filter-type][aria-pressed='true']").forEach((btn) => {
      const value = btn.dataset.filterValue || btn.textContent?.trim() || "";
      if (!value || value === "all") return;
      chips.push({
        label: value,
        clear: () => btn.click(),
      });
    });

    const activeLetter = document.querySelector<HTMLElement>("[data-jump-letter].active, [data-jump-letter][aria-current='true']");
    if (activeLetter?.dataset.jumpLetter) {
      chips.push({
        label: `${locale === "en" ? "Letter" : "Buchstabe"}: ${activeLetter.dataset.jumpLetter}`,
        clear: () => activeLetter.click(),
      });
    }

    container.innerHTML = "";
    if (chips.length === 0) {
      container.hidden = true;
      return;
    }

    container.hidden = false;
    chips.forEach((chip) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "inv-filter-chip";
      btn.textContent = `${chip.label} ×`;
      btn.addEventListener("click", () => {
        chip.clear();
        window.setTimeout(renderChips, 30);
      });
      container.append(btn);
    });

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "inv-filter-chip inv-filter-chip-reset";
    resetBtn.textContent = copy.resetAll;
    resetBtn.addEventListener("click", () => {
      const existingReset = document.getElementById("clear-filter-btn");
      if (existingReset) existingReset.click();
      else chips.forEach((chip) => chip.clear());
      window.setTimeout(renderChips, 30);
    });
    container.append(resetBtn);
  };

  searchInput.addEventListener("input", () => window.setTimeout(renderChips, 30));
  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("[data-filter-type], [data-jump-letter], #clear-filter-btn")) {
      window.setTimeout(renderChips, 30);
    }
  });
  window.addEventListener("utildesk:inventory-ready", () => window.setTimeout(renderChips, 30));
  window.setTimeout(renderChips, 80);
};

// ---------------------------------------------------------------------------
// 4. Interactive Task Decision Finder on Homepage
// ---------------------------------------------------------------------------
const initTaskFinder = () => {
  const root = document.querySelector<HTMLElement>("[data-task-finder]");
  if (!root) return;
  const output = root.querySelector<HTMLElement>("[data-task-finder-output]");
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-task-preset]"));
  if (!output || buttons.length === 0) return;

  const presets: Record<string, Array<{ role: string; title: string; href: string; note: string }>> = locale === "en"
    ? {
        code: [
          { role: "1 · Editor's pick", title: "Claude", href: "/en/tools/claude/", note: "Strongest context discipline for reviews and complex refactors." },
          { role: "2 · Alternative", title: "Cursor", href: "/en/tools/cursor/", note: "Use with bounded tasks, automated tests and diff review." },
          { role: "3 · Avoid blindly", title: "Unscoped autonomous agents", href: "/en/ratgeber/ki-code-ohne-kontrolle-der-neue-engpass-liegt-nicht-im-schreiben-sondern-im-verstehen/", note: "Never grant broad repo write access without a review gate." },
        ],
        privacy: [
          { role: "1 · Editor's pick", title: "OpenClaw", href: "/en/tools/openclaw/", note: "Self-hosted open-source agent with local control over data and skills." },
          { role: "2 · Alternative", title: "DeepL", href: "/en/tools/deepl/", note: "Clear EU privacy posture on paid Pro plans for translation." },
          { role: "3 · Avoid blindly", title: "No-login free wrappers", href: "/en/ratgeber/ki-tools-ohne-anmeldung-bequem-aber-selten-wirklich-privat/", note: "No account does not equal no logging or retention." },
        ],
        automation: [
          { role: "1 · Editor's pick", title: "n8n", href: "/en/tools/n8n/", note: "Self-hostable workflow automation with transparent execution logs." },
          { role: "2 · Alternative", title: "Zapier", href: "/en/tools/zapier/", note: "Fastest cloud setup when teams need standard SaaS connectors." },
          { role: "3 · Avoid blindly", title: "Unmonitored write-loops", href: "/en/category/automatisierung/", note: "Always add rate limits, audit logs and rollback paths." },
        ],
        research: [
          { role: "1 · Editor's pick", title: "Perplexity", href: "/en/tools/perplexity/", note: "Fast source landscape and screening — always verify primary links." },
          { role: "2 · Alternative", title: "ChatGPT", href: "/en/tools/chatgpt/", note: "Strong project workspace for bundling PDFs, notes and synthesis." },
          { role: "3 · Avoid blindly", title: "Uncited summaries", href: "/en/ratgeber/perplexity-alternativen-das-ende-der-linkliste-und-der-aufstieg-spezialisierter/", note: "Never treat AI answers as primary evidence for decisions." },
        ],
        design: [
          { role: "1 · Editor's pick", title: "Figma", href: "/en/tools/figma/", note: "Best shared workspace for design systems, prototypes and dev handoff." },
          { role: "2 · Alternative", title: "Wispr Flow", href: "/en/tools/wispr-flow/", note: "Speed up specs, copy and review notes via voice dictation." },
          { role: "3 · Avoid blindly", title: "AI-only UI generation", href: "/en/ratgeber/webdesign-herbst-2026/", note: "Screens without tokens, states and accessibility fail in handoff." },
        ],
      }
    : {
        code: [
          { role: "1 · Wahl der Redaktion", title: "Claude", href: "/tools/claude/", note: "Stärkste Kontext-Disziplin für Reviews, Architektur und Refactoring." },
          { role: "2 · Alternative", title: "Cursor", href: "/tools/cursor/", note: "Stark im Pilot mit engen Aufgaben, Tests und klarem Diff-Review." },
          { role: "3 · Nicht blind nutzen", title: "Autonome Repo-Agenten", href: "/ratgeber/ki-code-ohne-kontrolle-der-neue-engpass-liegt-nicht-im-schreiben-sondern-im-verstehen/", note: "Keine breiten Schreibrechte ohne Review-Owner und Test-Gate." },
        ],
        privacy: [
          { role: "1 · Wahl der Redaktion", title: "OpenClaw", href: "/tools/openclaw/", note: "Selbst betriebener Open-Source-Agent mit lokaler Datenkontrolle." },
          { role: "2 · Alternative", title: "DeepL", href: "/tools/deepl/", note: "Klare EU-Datenschutzregeln in Pro-Tarifen für Text- und Übersetzungsarbeit." },
          { role: "3 · Nicht blind nutzen", title: "No-Login-Wrapper", href: "/ratgeber/ki-tools-ohne-anmeldung-bequem-aber-selten-wirklich-privat/", note: "Ohne Konto heißt nicht ohne Logging oder Training." },
        ],
        automation: [
          { role: "1 · Wahl der Redaktion", title: "n8n", href: "/tools/n8n/", note: "Self-hostable Workflow-Automatisierung mit klaren Logs und Kontrolle." },
          { role: "2 · Alternative", title: "Zapier", href: "/tools/zapier/", note: "Schnellster Cloud-Start für Standard-SaaS-Konnektoren im Team." },
          { role: "3 · Nicht blind nutzen", title: "Ungebremste Agenten-Loops", href: "/category/automatisierung/", note: "Ohne Limits, Logs und Rollback werden Fehler sofort skaliert." },
        ],
        research: [
          { role: "1 · Wahl der Redaktion", title: "Perplexity", href: "/tools/perplexity/", note: "Schnelles Quellen-Screening — Originalquellen aber immer gegenprüfen." },
          { role: "2 · Alternative", title: "ChatGPT", href: "/tools/chatgpt/", note: "Stark als Projekt-Werkbank für PDFs, Notizen und Briefings." },
          { role: "3 · Nicht blind nutzen", title: "Unbelegte KI-Antworten", href: "/ratgeber/perplexity-alternativen-das-ende-der-linkliste-und-der-aufstieg-spezialisierter/", note: "Nie als fertige Entscheidungsvorlage ohne Primärquelle nutzen." },
        ],
        design: [
          { role: "1 · Wahl der Redaktion", title: "Figma", href: "/tools/figma/", note: "Bester gemeinsamer Arbeitsraum für Designsysteme, Prototypen und Handoff." },
          { role: "2 · Alternative", title: "Wispr Flow", href: "/tools/wispr-flow/", note: "Schnellere Specs, Briefings und Review-Notizen direkt per Stimme." },
          { role: "3 · Nicht blind nutzen", title: "Reine Prompt-Screens", href: "/ratgeber/webdesign-herbst-2026/", note: "Ohne Komponenten, States und mobile Prüfung scheitert die Übergabe." },
        ],
      };

  const renderPreset = (key: string) => {
    const items = presets[key];
    if (!items) return;
    buttons.forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.taskPreset === key)));
    output.innerHTML = "";
    output.hidden = false;
    items.forEach((item) => {
      const a = document.createElement("a");
      a.className = "ds-task-pick";
      a.href = item.href;
      const role = document.createElement("span");
      role.className = "ds-task-pick-role";
      role.textContent = item.role;
      const strong = document.createElement("strong");
      strong.textContent = item.title;
      const p = document.createElement("p");
      p.textContent = item.note;
      a.append(role, strong, p);
      output.append(a);
    });
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.taskPreset || "";
      if (btn.getAttribute("aria-pressed") === "true") {
        btn.setAttribute("aria-pressed", "false");
        output.hidden = true;
        return;
      }
      renderPreset(key);
    });
  });
};

initCommandPalette();
initCompareAndShortlist();
initActiveFilterChips();
initTaskFinder();
