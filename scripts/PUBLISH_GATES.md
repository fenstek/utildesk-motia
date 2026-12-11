# Publish gates and operator recovery

The scripts are the source of truth for executable publish checks. This page
keeps the operator actions needed to review or recover blocked rows.

| Stage | Implementation | Operator outcome |
|---|---|---|
| Autogen | `sheet_ai_autogen_9_strict_v2.mjs` with `lib/url_policy.mjs` and `lib/publish_readiness.mjs` | Invalid or incomplete candidates go to `NEEDS_REVIEW`. |
| Publish | `test_run_9_full.mjs` with `lib/publish_readiness.mjs` | Rejected `NEW` rows are moved to `NEEDS_REVIEW` and skipped before markdown generation. |
| Pre-publish QC | `qc_before_publish.mjs` and `audit_new_inprogress_qc.mjs` | Review the report and resolve blocked rows before restarting the publish run. |
| Wikidata entity check | Autogen's Wikidata guard | Discarded candidates are not written to the Sheet. |

Run the shared readiness and URL-policy regression checks with:

```bash
npm run test:publish-readiness
```

The fixtures cover the public helper contract and URL suspicion policy. Keep
the implementation and tests authoritative; do not copy their complete domain,
substring, tag, or placeholder lists into this runbook.

## URL and entity judgment

URL validation and final redirect classification live in
`lib/url_policy.mjs`, `lib/url_suspicion.mjs`, and
`lib/entity_disambiguation.mjs`. A hostname mismatch is advisory; a suspicious
final destination can require manual review even when the submitted URL looked
plausible. Review the resolved destination and product identity before
returning a row to `NEW`.

The Prisma override is a deliberate identity decision: [Prisma Labs](https://prisma-ai.com/)
is the photo/art app, while [Prisma](https://prisma.io/) is the developer ORM.
The Hugging Face platform-root exception for [`https://huggingface.co/`](https://huggingface.co/)
is specific to the `hugging-face` row; it does not make generic platform roots
valid for other tools.

## Recovering a blocked publish run

The cron pre-publish helper cleans the queue and stops generation when QC
reports rows moved to `NEEDS_REVIEW` or returns an error. Read the helper's JSON
and the publish log, then inspect the affected Sheet rows and their resolved
URLs. Do not retry by changing a status until the URL and entity have been
reviewed.

Use the pre-flight audit to find invalid `NEW` rows before resuming cron:

```bash
node scripts/audit_publish_preflight.mjs
node scripts/audit_publish_preflight.mjs --apply
node scripts/audit_publish_preflight.mjs --apply --only=chatgpt,claude
node scripts/audit_publish_preflight.mjs --apply --limit=50
```

The first command reports only. Review its output before using an `--apply`
form; apply moves invalid rows to `NEEDS_REVIEW`.

For `DONE` rows with a missing official URL, use the separate repair audit.
It may consult Wikidata, DDG, or GPT and can update both the Sheet and markdown
when applied:

```bash
node scripts/audit_done_missing_official_url.mjs
node scripts/audit_done_missing_official_url.mjs --apply=1
node scripts/audit_done_missing_official_url.mjs --apply=1 --only=uipath,claude
```

If the URL remains unknown, leave the row for manual investigation instead of
releasing it with an empty destination.

## Repository audit for published pages

`audit_repo_tools_missing_official_url.mjs` checks tool-page frontmatter. It
does not change Sheet status; underscore-prefixed templates are skipped.

| Situation | Command |
|---|---|
| Before re-enabling cron | `node scripts/audit_repo_tools_missing_official_url.mjs --apply=1` |
| After a bulk import or manual page creation | `node scripts/audit_repo_tools_missing_official_url.mjs --apply=1` |
| Periodic health check or after a large merge | `node scripts/audit_repo_tools_missing_official_url.mjs` |

If a URL is still missing in the Sheet, the repository page is left unchanged.
Use `audit_done_missing_official_url.mjs` for a Sheet repair or investigate the
row manually. Autogen and publish summaries include `blocked_missing_url`,
`blocked_missing_tags`, `publish_blocked_missing_url`, and
`publish_blocked_missing_tags`; check those counters alongside the row-level
notes when diagnosing a blocked batch.
