# Site instructions

Before changing rendered UI, read [`../DESIGN.md`](../DESIGN.md) and [`../skills/frontend-design/SKILL.md`](../skills/frontend-design/SKILL.md). When a general design workflow is useful, consult [`../.agents/skills/impeccable/SKILL.md`](../.agents/skills/impeccable/SKILL.md).

Read `src/styles/global.css` before changing shared styles. Reuse its semantic tokens by role, preserve the paper-based decision design and classic terminal light and dark themes, and keep route-specific editorial rules in their existing stylesheets.

For visual changes, run the local site when dependencies are available and capture and inspect actual rendered screenshots at 1440×1000 and 390×844. Include the default decision design and the classic theme affected by the change. Check page overflow, hierarchy, reading order, and keyboard focus.
