---
title: Utildesk repository system map
---

# System map

Utildesk is a bilingual tools directory and guide site. The checked-in content is the site input; Google Sheets is used by tool intake and publishing scripts, not as the renderer's only source.

## Content and site

- German tool entries: content/tools/; English counterparts: content/en/tools/.
- Guides: content/ratgeber/ and content/en/ratgeber/; shared images: content/images/.
- The Astro application is in site/. Its content helpers read the repository directories, while its build hooks run editorial and translation checks and generate site manifests.
- .github/workflows/tool-quality.yml runs selected tool-card quality checks. It is not the Sheet publishing pipeline or a full repository test suite.

## Tool publishing

[cron_publish_push.sh](../../scripts/cron_publish_push.sh) is the scheduled tools publisher. It runs the publishing QC/orchestration path, generates and translates tool entries, checks the resulting files, and performs Git operations. Treat it as an external-side-effect workflow.

[run_sheet_qc_pipeline.sh](../../scripts/run_sheet_qc_pipeline.sh) is a separate four-check wrapper. It is not called by the publisher and does not propose or apply a patch by default. Its exact behavior and argument hazards are documented in the [QC handoff](../02_data_pipeline/qc_pipeline_handoff.md).
