---
title: Utildesk agent playbook
---

# Agent playbook

## Check the owner before acting

- Trace a command to its implementation and caller. Confirm which files or services it reads and writes, and which options actually change behavior.
- For Google Sheets work, distinguish a read-only audit from a script's apply mode. Perform external writes only when the task calls for them and the chosen script exposes the intended operation.
- Treat publishing and deploy scripts as side-effecting workflows: they can update the Sheet, modify Git refs, or trigger publication. They are not validation commands.

## Use the right QC path

The standalone [Sheet QC wrapper](../02_data_pipeline/qc_pipeline_handoff.md) runs four checks. Its --focus and --proposer values are labels, and pass-through --apply can mutate the Sheet. Its [routing test](../../scripts/tests/sheet_qc_pipeline.test.mjs) stubs Node and does not validate live Sheet or URL behavior.

The scheduled tool publisher uses a different QC path. The current content and site relationship is summarized in the [system map](../01_architecture/system_map.md). Do not assume that a script named "pipeline" is the owner of the production flow; verify its caller in code.
