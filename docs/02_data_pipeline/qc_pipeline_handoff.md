---
title: Sheet QC wrapper handoff
---

# Sheet QC wrapper

This document covers [run_sheet_qc_pipeline.sh](../../scripts/run_sheet_qc_pipeline.sh), a fail-fast audit wrapper. It is separate from the scheduled publishing path; it does not propose or apply patches as a pipeline stage.

## What the wrapper runs

In order, it invokes:

1. [audit_sheet_snapshot.mjs](../../scripts/audit_sheet_snapshot.mjs), a compatibility launcher for [audit_publish_preflight.mjs](../../scripts/audit_publish_preflight.mjs). The preflight reads the Sheet and is dry-run by default.
2. [audit_new_inprogress_qc.mjs](../../scripts/audit_new_inprogress_qc.mjs) with --json. This reads the Sheet and checks URL reachability; it is dry-run because the wrapper does not pass --apply.
3. [check_duplicates.mjs](../../scripts/check_duplicates.mjs), which reads content/tools/*.md and checks filename/frontmatter slug agreement and duplicate slugs.
4. [qc_before_publish.mjs](../../scripts/qc_before_publish.mjs) with --self-test, a local self-test of the helper's output contract, not the publishing QC apply path.

The shell uses set -euo pipefail: a failed check stops the sequence and its exit code is returned. With real Node, the first two checks can contact Google Sheets and URL hosts; the wrapper is not an offline command.

## Argument behavior

--focus VALUE and --proposer VALUE are consumed only to print a status line. They do not select checks or a proposer. Other arguments go only to audit_sheet_snapshot.mjs and then to its preflight. In particular, --apply reaches the preflight and can write blocked row statuses and notes to Google Sheets. Do not pass it unless that Sheet mutation is explicitly intended.

The [offline behavior test](../../scripts/tests/sheet_qc_pipeline.test.mjs) replaces node through a temporary, local PATH stub, so no child script or external service is contacted:

    node --test scripts/tests/sheet_qc_pipeline.test.mjs

The production publisher is different: [cron_publish_push.sh](../../scripts/cron_publish_push.sh) calls qc_before_publish.mjs without --self-test; that path runs audit_new_inprogress_qc.mjs with --apply=1 before generation and publishing. Do not use the audit wrapper as a substitute for that workflow.
