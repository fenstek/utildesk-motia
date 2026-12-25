---
name: Utildesk
description: An editorial decision desk and AI tool directory with a classic terminal design mode.
colors:
  decision-paper: "#f6f4ee"
  decision-paper-alt: "#eceae2"
  decision-parchment: "#e8e3d2"
  decision-ink: "#0c0c0a"
  decision-ink-soft: "#3a3a35"
  decision-ink-mid: "#6a6a62"
  decision-ink-dim: "#9a988e"
  decision-rule: "#d8d4c5"
  decision-rule-strong: "#b6b1a0"
  decision-accent: "#c5251c"
  decision-on-accent: "#ffffff"
  decision-green: "#0f6a3b"
  decision-amber: "#a86200"
  decision-ocean: "#0042b8"
  classic-dark-bg: "#0c0d0a"
  classic-dark-surface: "#131410"
  classic-dark-surface-raised: "#1a1c17"
  classic-dark-rule: "#2a2c25"
  classic-dark-rule-strong: "#3a3d33"
  classic-dark-ink: "#d8d6c8"
  classic-dark-ink-soft: "#9c9b8d"
  classic-dark-ink-muted: "#6b6a5d"
  classic-dark-accent: "#b8f36b"
  classic-dark-accent-strong: "#6fae3f"
  classic-dark-warning: "#e7a85a"
  classic-dark-success: "#84c267"
  classic-dark-error: "#d97070"
  classic-light-bg: "#fbfaf3"
  classic-light-surface: "#fffefa"
  classic-light-surface-raised: "#eeeadd"
  classic-light-rule: "#b5ad98"
  classic-light-rule-strong: "#8d856f"
  classic-light-ink: "#11140f"
  classic-light-ink-soft: "#303529"
  classic-light-ink-muted: "#5d6254"
  classic-light-accent: "#315f16"
  classic-light-accent-strong: "#23470e"
  classic-light-warning: "#7a4f12"
  classic-light-success: "#365f22"
  classic-light-error: "#822626"
typography:
  display:
    fontFamily: '"Source Serif 4", Georgia, serif'
    fontSize: "clamp(3.5rem, 6vw, 5.25rem)"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "-0.04em"
  body:
    fontFamily: '"Bricolage Grotesque", system-ui, sans-serif'
    fontSize: "15.8px"
    lineHeight: 1.58
  label:
    fontFamily: '"JetBrains Mono", ui-monospace, monospace'
    fontSize: "11px"
    lineHeight: 1.35
  classic-display:
    fontFamily: '"Space Grotesk", "JetBrains Mono", ui-sans-serif, sans-serif'
  classic-body:
    fontFamily: '"JetBrains Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace'
rounded:
  sm: "0px"
  md: "0px"
  lg: "0px"
  full: "999px"
spacing:
  step-1: "4px"
  step-2: "8px"
  step-3: "12px"
  step-4: "16px"
  step-5: "24px"
  step-6: "32px"
  step-7: "48px"
  step-8: "64px"
components:
  decision-primary-action:
    backgroundColor: "{colors.decision-accent}"
    textColor: "{colors.decision-on-accent}"
    rounded: "{rounded.sm}"
    padding: "6px 11px"
  classic-primary-action:
    backgroundColor: "var(--accent)"
    textColor: "var(--bg)"
    rounded: "{rounded.sm}"
    padding: "6px 11px"
  classic-tool-card:
    backgroundColor: "var(--bg-2)"
    textColor: "var(--fg)"
    rounded: "{rounded.md}"
    padding: "14px"
---

# Design System: Utildesk

## Overview

**Creative North Star: “Utildesk’s decision desk.”**

The default design is a paper editorial desk for comparing tools and reading practical guidance. Strong serif headlines, compact mono labels, warm paper surfaces, and ruled divisions make the reading order visible. Its tone is deliberate and informative; each accent or status color has a clear job.

The classic design remains a supported terminal-style mode. It uses the project’s existing mono-first typography, square bordered surfaces, and paired light and dark palettes. Keep each mode internally consistent: use the paper palette and serif-led hierarchy in decision mode, and the theme-aware terminal tokens in classic mode.

**Key Characteristics:**

- Default paper and ink editorial surface with vermilion decision accents.
- Classic terminal mode with explicit light and dark palettes.
- Serif display, sans-serif interface text, and mono labels in decision mode.
- Thin rules, mostly square corners, and content-led responsive layouts.

## Colors

Decision mode is a warm paper palette with near-black ink and a focused vermilion accent. Green, amber, and ocean colors mark distinct verdict and status roles. Classic mode maps the same semantic roles to separate light and dark palettes; use the variables `--bg`, `--bg-2`, `--bg-3`, `--fg`, `--fg-2`, `--fg-3`, `--line`, `--line-2`, `--accent`, `--accent-d`, `--warn`, `--ok`, and `--err` so the selected theme controls their values.

The canonical values above are extracted from `site/src/styles/global.css`. Its `--surface-*`, `--primary`, `--outline`, and text variables are semantic aliases over the same base palette and already have consumers. Use the existing variable whose role matches the component; do not create a second palette or another alias for a shared role.

Do not mix decision-paper colors into classic terminal components or classic theme colors into the decision masthead and editorial surfaces unless the component explicitly represents a cross-mode status.

## Typography

**Decision display:** Source Serif 4, with Georgia and serif fallbacks.
**Decision interface:** Bricolage Grotesque, with system sans-serif fallbacks.
**Utility labels:** JetBrains Mono, with platform monospace fallbacks.
**Classic mode:** Space Grotesk for display and JetBrains Mono for body and data.

**Character:** The decision design pairs a literary display face with a practical sans and measured mono labels. Classic mode keeps the original terminal voice through a mono body and geometric display headings.

### Hierarchy

- **Masthead display** (Source Serif 4, 900, fluid 3.5–5.25rem, 1 line-height): the decision-desk title.
- **Editorial headline** (Source Serif 4, typically 68px in the compacted homepage hero): the leading guide or decision.
- **Body** (Bricolage Grotesque, 15.8px/1.58): supporting explanation and interface copy in decision mode.
- **Labels and metadata** (JetBrains Mono, commonly 10–11px): navigation metadata, kickers, table labels, and compact status text.
- **Classic headings** (Space Grotesk): hierarchy for the terminal-style interface; keep its values in its scoped rules.

Use the existing page-specific fluid type rules for long titles. Do not force article body copy into the mono face or replace a route’s editorial type scale with the homepage scale.

## Layout

The shared Astro shell is `BaseLayout.astro`: the edition navigation and masthead sit above a centered main content region, followed by the shared footer. Decision interiors use a maximum width of 1440px. The active decision homepage uses a paper frame up to 1440px and a separate surrounding canvas. Classic mode uses the shared `--container` width of 1480px.

The global spacing tokens in `global.css` run from 4px through 64px. Current explicit spacing-token consumers include the Ratgeber detail layout (`--space-4` through `--space-8`), while `--radius-full` is used for compact pills and `--radius-sm`, `--radius-md`, and `--radius-lg` for article media and frames. `--transition` supplies common state timing. Preserve the 1px rules, intrinsic icon/logo dimensions, and content-driven `clamp()`, `min()`, and `max()` values as local values; they describe different constraints from shared spacing tokens.

Use the established breakpoints by surface. The shared classic layout changes at 1280px, 1024px, and 760px. Decision-home rules use 1000px and 720px; editorial archives, articles, and inventory views keep their own content-driven breakpoints. Reduce columns or move supporting information below the main content as space narrows. Keep source order and primary actions available, and prevent wide tables or long strings from creating page-level horizontal overflow.

Material 3’s adaptive guidance is useful for choosing a composition from available width and content, including feed columns and list/detail relationships; it is not a request to impose app-style panes on every Utildesk page. Carbon’s spacing guidance supports using the existing stepped scale to create consistent relationships and hierarchy. [Material 3 canonical layouts](https://m3.material.io/foundations/layout/canonical-layouts) · [Material 3 grids and spacing](https://m3.material.io/m3/pages/grids-spacing) · [Carbon spacing](https://carbondesignsystem.com/building-blocks/foundations/spacing/overview/).

## Elevation & Depth

Classic surfaces are flat by default, with borders and tonal surface shifts carrying structure. The decision design also relies on rules and adjacent paper tones; an isolated page frame, hoverable archive card, preview, or disclosure can have a scoped shadow when that state or layer needs separation. Do not apply a generic shadow to every content card.

Establish grouping with paper tone, spacing, and a border first; reserve shadows for a specific overlay, frame, or interactive elevation already present in the design.

## Shapes

Shared radius tokens are square (`--radius-sm`, `--radius-md`, and `--radius-lg` resolve to zero). The full radius is reserved for small pill controls and tags. Editorial media, compact frames, and story components can use their local 2–4px radii where their existing styles call for them. Use 1px rules for borders and preserve image aspect ratios and intentional clipping.

## Components

### Navigation and masthead

The decision shell pairs a compact edition bar with the centered paper masthead and a double rule. Use mono for date, issue, and status metadata; keep the active route visibly marked. At compact widths, shorten labels and let the masthead stack while preserving the navigation targets.

### Actions and controls

Primary actions use the decision vermilion fill with high-contrast text. Classic actions use the current `--accent` and `--bg` theme roles. Secondary actions stay outlined or transparent. The shared focus-visible outline uses the active accent; preserve scoped two-pixel focus treatments where a component already defines them.

### Tool cards and inventory rows

Classic tool cards use a thin border, theme surface, and compact internal spacing. The inventory row carries the title and description first, with verdict, tags, category, price, and open affordance as supporting metadata. At narrow widths, let the row stack into a readable card while keeping its entire destination keyboard-accessible.

### Editorial and decision panels

Decision summaries use ruled paper panels, a clear verdict label, and one dominant decision statement. Ratgeber archives and article pages are editorial surfaces with their own scoped styles and image treatments; reuse the global semantic colors and spacing tokens when the intent matches, but keep their local type scale and media proportions.

### Search and filters

Search fields use the active surface, a visible rule, and an accent border on focus. Filter chips are compact, wrap naturally, and show selected state through both color and a non-color cue. Keep search and filter controls usable by keyboard and at mobile widths.

## Do's and Don'ts

### Do:

- **Do** read `site/src/styles/global.css` before adding or changing shared tokens; it is the token source of truth.
- **Do** preserve both supported design modes and the light/dark values of classic mode.
- **Do** use the existing spacing scale for repeated shared gaps and padding, while retaining intrinsic and fluid dimensions where they express a real component constraint.
- **Do** let available width determine columns, then stack supporting content without changing the reading order.
- **Do** keep component-specific art direction inside the existing Ratgeber, story, and decision scopes.

### Don't:

- **Don't** replace the established font families or introduce an unrelated color palette.
- **Don't** round shared cards or controls beyond the existing square and pill tokens.
- **Don't** use a large-screen table layout unchanged on mobile or hide primary actions to make it fit.
- **Don't** add new breakpoints or token names for a one-off measurement; keep local needs local.
- **Don't** duplicate a shared semantic color under a new alias when the existing token already represents the same role.
