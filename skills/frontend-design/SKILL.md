---
name: frontend-design
description: "Apply Utildesk's visual contract to interface changes, shared tokens, responsive hierarchy, accessibility, and rendered screenshot review."
---

# Utildesk frontend design

Before changing a rendered interface, read the root `DESIGN.md`. For site work, also follow `site/AGENTS.md`. When a general design workflow is useful, consult the existing `.agents/skills/impeccable/SKILL.md`; the Utildesk contract remains the project-specific authority.

Read `site/src/styles/global.css` before changing shared styles. Reuse the existing semantic token that matches each role; do not add a parallel palette or duplicate aliases. Preserve the paper-based decision design and the classic terminal design in both light and dark themes. Keep route-specific editorial rules in their existing scoped stylesheets and preserve their type scales and media proportions.

Build responsive layouts around available width while preserving reading order, hierarchy, and primary actions. Keep controls keyboard-accessible with visible focus, clear labels, and sufficient contrast. Prevent page-level horizontal overflow at narrow widths.

For visual changes, run the local site when dependencies are already available. Capture and inspect actual rendered screenshots at 1440×1000 and 390×844. Include the default decision design and the classic light or dark theme affected by the change. Check overflow, hierarchy, source order, and keyboard focus. If rendering is unavailable, state the concrete blocker and complete the checks that are available.
