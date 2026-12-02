# Tool runtime release and rollback

Status: quota-safe runtime release runbook.

## Quota-safe validation contract

Live exhaustive validation is permanently disabled. The former pattern of a
2,456-route production capture followed by a 10,754-resource audit is forbidden:
cache hits still consume Worker/Pages Functions requests, and repeating that
pattern exhausted most of the free daily quota without adding proportional
release confidence.

Use only these three contracts:

```bash
# Run from the repository root and choose one evidence identifier.
RUN_ID=20260716T000000Z

# Exhaustive 2,456-route parity against localhost Miniflare/local D1.
npm --prefix site run gate:tool-runtime-local-full -- \
  --base-url http://127.0.0.1:8791 \
  --canonical-origin https://tools.utildesk.de \
  --baseline "$PWD/site/.runtime/audits/$RUN_ID/fresh-static/manifest.json" \
  --out "/tmp/utildesk-tool-runtime-$RUN_ID-local-full"

# Exactly one deterministic production canary, at most 24 slugs / 48 HTML GETs.
npm --prefix site run gate:tool-runtime-production-canary -- \
  --execute --max-live-requests 10000 \
  --ledger "$PWD/docs/04_operations/tool_runtime_live_request_ledger_2026-07.json" \
  --baseline "$PWD/site/.runtime/audits/$RUN_ID/fresh-static/manifest.json" \
  --out "/tmp/utildesk-tool-runtime-$RUN_ID-production-canary"

# Changed HTML/JSON/Markdown plus changed content-addressed assets only.
npm --prefix site run gate:tool-runtime-production-delta -- \
  --git-range <base>..<head> --execute --max-live-requests 10000 \
  --ledger "$PWD/docs/04_operations/tool_runtime_live_request_ledger_2026-07.json" \
  --out "/tmp/utildesk-tool-runtime-$RUN_ID-production-delta"
```

Production commands refuse `--all`, more than 24 canary slugs, a budget above
10,000, and any reservation that would put the UTC calendar day's recorded
worst-case total above 10,000. The ledger keeps older entries as history; only
entries whose `reservedAt` falls on the current UTC date count toward today's
limit. The `resetAt` field remains the original rollout execution gate and does
not define the daily window. The legacy capture and recursive resource-audit
scripts refuse every non-loopback origin. Reservations are written before the
first request and are never automatically reclaimed. There is no automatic
retry; one retry may be planned and ledgered only for a genuine transient
transport failure.
The explicit `$PWD` prefixes above are intentional: `npm --prefix site` runs the
Node command with `site/` as its working directory, while these evidence and
ledger paths are written from the repository root.
The request ledger is the only tracked path allowed to change while the
publisher verifies the production release commit. Any content, runtime,
configuration or unrelated documentation change still blocks publication.

## Retire or correct a tool

Retirement requires provider-maintained primary evidence that support has ended
or that the original project has been officially archived; a published EOL date,
when available, must have passed. A 403, DNS failure or single 404 is not
sufficient evidence. A rebrand or incorrect URL is a source URL correction, not
a retirement. Verify external URLs against the provider's primary source.
Determine published product URLs from a one-time D1 metadata/source
JSON snapshot; the intake Sheet URL is a cross-check and may be stale. This audit
identified 40 source-versus-Sheet URL mismatches, each checked separately. Match
a Sheet row by exact slug plus `DONE`; ignore duplicate `BLACKLIST` rows (for
example, Mimic row 391 is not the active row 971). Compare source and Sheet URLs
in both directions, but never copy a stale Sheet URL back into Git. Apply only
the final approved corrections, not every AGY recommendation. Do not crawl all
our production routes.

For a verified shutdown or unsupported project, find the active Sheet row by
exact slug plus `DONE`, record `DISABLED` in column G and put the reason, primary
evidence URL and checked date in column H. For a verified identity error, the
exact active `DONE` row may instead be changed to `BLACKLIST`; no pre-existing
blacklist row is required. If the correct row is already `BLACKLIST`, preserve
it. Ignore duplicate `BLACKLIST` rows when a matching `DONE` row exists, and do
not invent an end-of-life date for an invalid entity. Preserve the Sheet row,
both DE/EN Markdown files and their body; set their frontmatter to
`disabled: true` and `status: DISABLED`, with lifecycle evidence metadata.
Remove or replace internal links from active DE/EN alternatives and advice, then
prepare a bounded upsert allowlist containing only those active pairs. Add the
retired slug to the static
tombstone manifest and publish a D1 `tombstone` state for both locales. Do not
physically delete source or D1 rows. A static 410 carries
`X-Utildesk-Route-State: tombstone` for HTML, JSON and Markdown in both locales.

The static Pages policy returns 410 for HTML, JSON and Markdown routes, including
when the runtime is off. A source build refreshes the static API, search/catalog
surfaces and sitemap; the D1 tombstone removes the slug from active runtime
collections and search context, advances collection revisions and changes cache
identity. Runtime rendering also filters inactive alternatives. For production
verification, query/export a one-time bounded D1 metadata/source JSON snapshot,
compare it locally, then run only the separately ledgered changed-slug delta.
Use the external provider sources to validate product URLs; never use a full
production route crawl.

Recovery is reversible: restore the DE/EN public flags and Sheet status if the
product is again supported, remove its static tombstone, rebuild Pages, and use a
paired D1 upsert. The original content and D1 rows remain available for that
recovery.

The legacy `scripts/audit_repo_disable_by_sheet_status.mjs` is DE-only and renames
source files, so it is not a retirement workflow. `scripts/apply_sheet_patch.mjs`
currently imports missing `scripts/google_auth_lib.mjs` and
`scripts/sheet_snapshot_lib.mjs`; do not use it for this process. Use the
connected Sheets connector for approved Sheet updates.

The live-request guard sums worst-case reservations whose `reservedAt` timestamp
falls within the current UTC calendar day. It preserves all prior-day entries
for audit history without charging them against today's 10,000-request limit.
Every future operation still reserves its full estimate before it runs; the
guard never removes historical entries or automatically reclaims reservations.

## Invariants

- `content/tools` and `content/en/tools` are the editorial source. D1 is a derived read model.
- A tool upsert is one DE/EN release unit. Missing or non-public siblings stop the release.
- Upsert, deactivate, redirect and tombstone use a single D1 REST `batch` request. D1 batches are transactional: one failed statement rolls back the sequence.
- Two tool pairs share one statement (at most 100 bound parameters including the immutable asset key/hash). A 100-tool release is 50 statements; the current full 1,228-tool projection is 614 statements.
- There is no physical delete path. A removed route is `disabled`, `redirect` or `tombstone` first.
- Production requires a clean commit, an explicit confirmation string, a fresh non-empty D1 SQL export and an API lookup that matches the configured database name and UUID.
- Ratgeber continues to use its independent runtime, route proxy and kill switch.
- `TOOL_ASSETS` is optional in code but active in production. The binding points
  to the Standard/WEUR bucket `utildesk-tool-assets`; routine releases with new
  or changed illustrations must use `--asset-bucket utildesk-tool-assets`.
  `--allow-pages-fallback-assets` remains a recovery-only path for unchanged
  historical bytes and must never silently replace a hash.

Cloudflare contracts used by the publisher:

- D1 batch transaction: <https://developers.cloudflare.com/d1/worker-api/d1-database/#batch>
- D1 REST batch body: <https://developers.cloudflare.com/api/resources/d1/subresources/database/methods/query/>
- D1 limits: <https://developers.cloudflare.com/d1/platform/limits/>
- D1 export: <https://developers.cloudflare.com/d1/best-practices/import-export-data/#export-an-existing-d1-database>

## Local and dry-run gates

```bash
npm --prefix site run check:tool-public-state
npm --prefix site run test:tool-runtime

npm --prefix site run publish:runtime -- \
  --kind tool --slug chatgpt --dry-run

npm --prefix site run publish:runtime -- \
  --kind tool --slugs-file /path/to/slugs.txt --dry-run

npm --prefix site run publish:runtime -- \
  --kind tool --git-range <base>..<head> --dry-run
```

Dry-run output contains only keys, slugs, operation counts and validation results. It never includes Markdown bodies or credentials. A dirty source tree is reported and is a production blocker.

For the release wrapper, dry-run output must also report `astroBuild: false` and
`distUnchanged: true`. The wrapper fingerprints an existing `site/dist` before
and after preflight; it does not create `site/dist` when the directory is absent.
This is the required proof for a bounded text-only card release. For an ordinary
shell or design change, run the normal `npm --prefix site run build`: its
postbuild contract fails if even one active tool-detail HTML, JSON or Markdown
artifact is emitted. Only `build:frozen-tools` may emit those six artifacts per
active slug.

The full initial projection can be planned without changing D1:

```bash
npm --prefix site run publish:runtime -- \
  --kind tool --all --dry-run
```

Existing inactive alternative references are reported as migration-baseline warnings on `--all`; a targeted update to one of those cards is strict and must repair its inactive internal links before publication. Runtime rendering must still filter every alternative against the active D1 set, so warnings cannot become public 404 links.

## Reconcile

Offline against an exported query result:

```bash
npm --prefix site run publish:runtime -- \
  --kind tool --operation reconcile --all --dry-run \
  --d1-state /path/to/tool-state.json
```

Remote exhaustive reconcile is intentionally disabled under the permanent live-request budget. Export/query a bounded snapshot once, then reconcile locally:

```bash
source /path/to/existing/utildesk-env.sh
npm --prefix site run publish:runtime -- \
  --kind tool --operation reconcile --all --dry-run \
  --d1-state /private/snapshots/tool-state.json
```

Reconcile reports missing locale entries, extra active entries, expected routes in a non-active state, source-hash drift and asset-hash drift. It never mutates D1.

## Preview publication

Apply schema migrations before the first preview write, then take a preview backup if the database already contains data:

```bash
cd site
node_modules/.bin/wrangler d1 migrations apply utildesk-content-runtime-preview \
  --remote --config wrangler.hybrid.jsonc

node_modules/.bin/wrangler d1 export utildesk-content-runtime-preview \
  --remote --config wrangler.hybrid.jsonc \
  --output /private/backup/preview-before-tool-runtime.sql
```

Publish only after dry-run is green:

```bash
npm --prefix site run publish:runtime -- \
  --kind tool --slugs-file /path/to/slugs.txt --remote \
  --config wrangler.hybrid.jsonc \
  --database utildesk-content-runtime-preview
```

Build the isolated renderer and check the preview routes before any Pages proxy change:

```bash
npm --prefix site run build:runtime

curl -I https://<preview-worker>/runtime-preview/de/tools/chatgpt/
curl -I https://<preview-worker>/runtime-preview/en/tools/chatgpt/
```

Preview responses must be `noindex,nofollow,noarchive` while retaining the production self-canonical, DE/EN hreflang, JSON/Markdown alternates and JSON-LD. Canonical runtime routes are `/tools/<slug>/` and `/en/tools/<slug>/`. Active rows return `200`; `redirect` returns `301` to the stored `canonical_path`; `disabled` and unknown rows return `404`; `tombstone` returns `410`.

The tool cache key is `renderer version + D1 revision + source_hash`. Aggregate tool/shell routes use the monotonic `runtime_collection_revisions` identity from migration `0006`; it cannot collide when timestamps are equal. Required delivery evidence includes `X-Utildesk-Content-Runtime: tools-v1`, `X-Utildesk-Source-Revision` and `X-Utildesk-Source-Hash`. This cache identity is independent from the Ratgeber cluster.

## Content-addressed illustrations

The exporter hashes each referenced `/images/tools/*.webp` and projects `asset_key` plus `asset_hash` through migration `0003_tool_asset_projection.sql`. A rendered illustration uses `/tool-assets/<sha256>/<original-name>.webp`; this URL is immutable and the Worker verifies the bytes before returning them.

For routine remote production upserts containing new or replaced illustrations, the Worker's `TOOL_ASSETS` binding points to `utildesk-tool-assets`; pass the same bucket to the publisher:

```bash
npm --prefix site run publish:runtime -- \
  --kind tool --slugs-file /path/to/slugs.txt --remote --production \
  --confirm TOOL_RUNTIME_PRODUCTION --backup /private/backup/before.sql \
  --asset-bucket utildesk-tool-assets \
  --config wrangler.runtime.production.jsonc \
  --database utildesk-content-runtime-production
```

The publisher checks the local hash, uploads the content-addressed object first, downloads it to a private temporary directory, verifies the hash, and only then changes D1.

The initial pilot may use already-live static illustrations without enabling R2. This transitional mode is explicit:

```bash
npm --prefix site run publish:runtime -- \
  --kind tool --slugs-file /path/to/slugs.txt --remote --production \
  --confirm TOOL_RUNTIME_PRODUCTION --backup /private/backup/before.sql \
  --allow-pages-fallback-assets \
  --config wrangler.runtime.production.jsonc \
  --database utildesk-content-runtime-production
```

Before changing D1, `--allow-pages-fallback-assets` fetches every projected `/images/tools/*.webp` from the live Pages origin, requires `image/webp`, and verifies an exact SHA-256 match with the committed local file. It therefore cannot publish a new or replaced illustration that is not already live. R2 remains required for normal delta publishing of new image bytes.

Old Pages `/images/tools/*` files remain a read-only fallback: if the R2 binding or object is absent, the asset endpoint fetches the old Pages file and serves it only when its SHA-256 matches. Do not delete old Pages or R2 objects during this migration.

The bucket begins as a delta store. The 1,146 historical illustration objects remain safely available from the frozen/Pages fallback and are not bulk-copied during a content release. Every new or replaced image is uploaded content-addressed to R2 before its paired D1 update.

## Single content-only delta command

The normal 1-100 card flow is the wrapper below. It performs changed-slug discovery, strict DE/EN/public-state validation, content-addressed asset publication, one paired D1 transaction, post-write source-hash verification, bounded live HTML/JSON/Markdown/asset validation, and IndexNow for only the changed DE/EN canonical HTML URLs:

```bash
npm --prefix site run release:tool-runtime -- \
  --git-range <base>..<head> --operation upsert \
  --asset-bucket utildesk-tool-assets \
  --ledger "$PWD/docs/04_operations/tool_runtime_live_request_ledger_2026-07.json" \
  --max-live-requests 10000

# After inspecting the deterministic preflight and committing a clean release:
npm --prefix site run release:tool-runtime -- \
  --git-range <base>..<head> --operation upsert \
  --asset-bucket utildesk-tool-assets \
  --backup /private/backup/before.sql \
  --ledger "$PWD/docs/04_operations/tool_runtime_live_request_ledger_2026-07.json" \
  --max-live-requests 10000 --production --execute
```

The wrapper never invokes Astro and fingerprints `site/dist` before/after execution. It refuses `--all`, refuses a complete worst-case estimate beyond the remaining ledger, and reserves publisher, delta-validation and two IndexNow submissions before their respective live commands. With the four-attempt catalog CAS allowance, a fully focused ten-card release with ten changed assets is budgeted at up to 131 requests.

Each tool content publish also refreshes both public JSON catalogs before the publisher returns. This step reads one D1 snapshot per locale, uploads the content-addressed DE and EN JSON objects to the existing `TOOL_ASSETS` R2 bucket, reads both back and verifies SHA-256, then updates both manifest rows in one D1 CAS batch. The CAS requires the captured DE and EN collection revisions to remain current. EN's manifest additionally records the DE revision because EN cards merge DE popularity, verdict, URL, tags and image metadata. A DE-only D1 write therefore hides the prior EN object immediately, before refresh.

If an R2 write fails before the content D1 batch, the old catalog remains current. If D1 has advanced but upload/CAS has not published the new pair, revision matching hides the old pointers and runtime serves the current legacy D1 renderer; Pages retains the full legacy JSON retirement filter. Retry with `refresh:tool-catalogs`, passing the same explicit `--preview` or `--production` target and config. The operation is idempotent: objects are content-addressed, and a retry snapshots current D1 before attempting the pair CAS again. At most four CAS attempts are made. The standalone worst-case reservation is 14 D1 requests and 20 R2 requests; the release estimate uses the same retry maximum.

The catalog JSON stays at `/api/tools.json` and `/en/api/tools.json`, with its existing fields, sorting, locale merge, redirects/tombstones, noindex and conditional response behavior. ETags now include the JSON body hash; EN also carries the DE collection revision. Legacy fallback EN ETags use the current DE revision and response body, so a DE-only update cannot receive a false 304.

Cloudflare D1 limits a row/string/BLOB to 2,000,000 bytes. Current source-derived catalog JSON is about 2,140,706 bytes for DE and 2,122,196 for EN (1,110 active entries each), so full JSON is stored in R2; D1 stores only each compact pointer and revision pair. Pages skips parsing a ready precomputed response only when its route-policy hash matches the current Pages policy. Responses without that trusted marker, including responses from an older Worker, still use the full JSON retirement filter.

### First isolated preview bootstrap

Use a private QA Wrangler config at `site/.runtime/wrangler.tool-catalog-qa.jsonc`, with only the supplied QA Worker name, QA D1 ID/name under `UTILDESK_CONTENT`, and the supplied small QA Standard bucket under `TOOL_ASSETS`. Set `migrations_dir` to `../runtime/migrations`. Do not copy the production D1 ID, production R2 bucket, or the shared `RATGEBER_REVIEW` KV binding into this file. The preview publisher accepts a custom QA database name only under `--preview` and refuses the production database ID/name or Worker name.

After the QA resources exist, bootstrap them in this order. The fixture is a local QA seed with one DE/EN pair and no production content:

```bash
cd site
QA_CONFIG=.runtime/wrangler.tool-catalog-qa.jsonc
QA_DB=utildesk-content-runtime-qa
QA_BUCKET=utildesk-tool-catalog-qa

node_modules/.bin/wrangler d1 migrations apply "$QA_DB" --remote --config "$QA_CONFIG"
node_modules/.bin/wrangler d1 execute "$QA_DB" --remote --config "$QA_CONFIG" \
  --file runtime/fixtures/tool_catalog_cache_seed.sql

# Build the runtime against the private QA bindings, then check its deploy bundle.
UTILDESK_RUNTIME_WRANGLER_CONFIG="$QA_CONFIG" npm run build:hybrid
npm run check:runtime-deploy-bundle
node_modules/.bin/wrangler deploy --config dist-runtime/server/wrangler.json

# Bootstrap both catalog objects and their atomic D1 pointers before Pages preview.
npm run refresh:tool-catalogs -- --execute --remote --preview \
  --config "$QA_CONFIG" --database "$QA_DB" --catalog-bucket "$QA_BUCKET" \
  --confirm TOOL_RUNTIME_PREVIEW_CATALOGS --ledger /tmp/utildesk-qa-ledger.json
```

The Worker code must be available at the supplied QA origin before Pages preview is tested. Pages preview variables are runtime inputs:

```text
UTILDESK_RUNTIME_MODE=preview
UTILDESK_RUNTIME_ORIGIN=https://<qa-worker>.workers.dev
UTILDESK_TOOL_RUNTIME_PREVIEW_ENABLED=on
UTILDESK_TOOL_HTML_CACHE=on
UTILDESK_TOOL_HTML_CACHE_NAMESPACE=qa-<unique-preview-id>
```

Use only the separate QA Worker origin and QA state. Missing origin fails closed to the Pages static route; the exact production Worker origin is rejected in preview mode. Preview flags bypass the `RATGEBER_REVIEW` KV binding, so omit that shared binding entirely from the Pages QA deployment. The HTML cache is opt-in and can be disabled immediately with `UTILDESK_TOOL_HTML_CACHE=off`.

The Pages Cache API key includes the incoming host, path, slug, format and an explicit environment namespace. Tracking-only query parameters (`utm_*`, `gclid`, `dclid`, `gbraid`, `wbraid`, `msclkid`, `fbclid`, `ttclid`) share the same HTML cache entry; the original query is still forwarded on a miss. Other query-bearing requests go upstream unchanged. The Worker HTML cache uses the same normalization while retaining renderer and D1 content revisions in its key. Static redirects and tombstones run before cache lookup. Only final successful public HTML with no `Vary` or `Vary: Accept-Encoding` is stored; HEAD, conditional, no-cache, unknown-query, cookie, authorization, private, Set-Cookie, error, fallback and redirect responses bypass Pages storage. The upstream SEO/cache headers are restored unchanged downstream.

The cache TTL is 30 seconds, with no stale extension. A hot cache entry in one Cloudflare data center may serve the prior active card until its TTL expires; a D1-only redirect or tombstone then becomes visible on the next miss, at most 30 seconds after the write. Cache API entries are local to a data center, so there is no reliable global immediate purge from the separate runtime account. Release verification sends `Cache-Control: no-cache` and bypasses this grace. Cache API is supported for Pages Functions on `*.pages.dev`; see [Cloudflare Cache API limitations](https://developers.cloudflare.com/workers/runtime-apis/cache/).

To verify a content-only QA update without an Astro/Pages build, first refresh a paired card from a bounded QA slug file:

```bash
npm --prefix site run publish:runtime -- \
  --kind tool --operation upsert --slugs-file /tmp/utildesk-qa-changed-slugs.txt \
  --remote --config .runtime/wrangler.tool-catalog-qa.jsonc \
  --database utildesk-content-runtime-qa --catalog-bucket utildesk-tool-catalog-qa \
  --asset-bucket utildesk-tool-catalog-qa \
  --ledger /tmp/utildesk-qa-ledger.json --max-live-requests 10000
```

That publisher refreshes both catalogs after its paired D1 write and source-hash check; it does not build Astro or Pages. Confirm the DE and EN catalog ETags/JSON at the QA origin, then repeat with a DE-only popularity or metadata update: EN's prepared pointer must be unavailable between the D1 mutation and refresh, and its ETag must change after refresh. Use `Cache-Control: no-cache` for the immediate HTML freshness check; a regular cached GET may show the former successful HTML for up to 30 seconds.

## Runtime shell switch

Homepage, Tool Index, category and tag routes use a separate opt-in key:

- `content-runtime:tool-shell=off|on`
- delivery header `X-Utildesk-Content-Runtime: tool-shell-v1`

Missing/malformed KV state is `off`; a Worker 404/5xx/exception falls through to the Pages shell. This key does not alter `content-runtime:tools` or `content-runtime:ratgeber`. The admin endpoint is `/admin/ratgeber/api/tool-shell-runtime` and accepts only explicit `on`/`off` JSON.

Renderer deployments must use `npm --prefix site run deploy:runtime`. The
generated `dist-runtime/server/wrangler.json` owns both the Worker entry and its
`ASSETS` directory. A direct `wrangler deploy dist-runtime/server/entry.mjs`
command is forbidden because it omits the shared runtime stylesheet and client
scripts.

Disabled/tombstoned rows carry `X-Utildesk-Route-State`, so Pages does not accidentally resurrect an intentionally retired tool from the frozen fallback. A genuinely missing D1 row still fails open to frozen static.

## Deactivate, redirect and tombstone

```bash
npm --prefix site run publish:runtime -- \
  --kind tool --operation deactivate --slug old-tool --dry-run

npm --prefix site run publish:runtime -- \
  --kind tool --operation redirect --slug old-tool --to-slug replacement --dry-run

npm --prefix site run publish:runtime -- \
  --kind tool --operation tombstone --slug removed-tool --dry-run
```

Multiple redirects use a JSON object such as `{ "old-a": "new-a", "old-b": "new-b" }` with `--redirects-file`, plus the corresponding `--slugs-file`.

## Production gate

Do not run this section until local-full HTML, machine, shell, resource, visual and build-graph gates are green.

1. Verify the configured account, production database UUID, Pages project and Worker.
2. Export production D1 to a private path outside Git.
3. Verify the export is non-empty and recent.
4. Verify the release commit is clean and contains the intended source hash.
5. Run dry-run, then the same command with `--remote --production`.

```bash
cd site
node_modules/.bin/wrangler d1 export utildesk-content-runtime-production \
  --remote --config wrangler.runtime.production.jsonc \
  --output /private/backup/tool-runtime-production-before-<release>.sql
cd ..

npm --prefix site run publish:runtime -- \
  --kind tool --slugs-file /path/to/allowlist.txt \
  --remote --production --confirm TOOL_RUNTIME_PRODUCTION \
  --backup /private/backup/tool-runtime-production-before-<release>.sql \
  --config wrangler.runtime.production.jsonc \
  --database utildesk-content-runtime-production
```

The publisher performs a live database lookup and schema-v2 check before its transactional batch. A wrong account, database name/UUID, missing column, old backup or dirty worktree is a hard stop.

## Rollback

One card: check out or otherwise prepare its previous committed DE/EN Markdown revision in a clean rollback worktree, then publish that pair. The previous `source_hash` creates a new D1 revision without rebuilding the site.

Route state: publish the previous active pair to reverse a deactivate, redirect or tombstone.

Database: do not improvise a bulk restore. First turn the tool runtime kill switch off, verify static/frozen fallback, preserve a second incident-time export, then use the Cloudflare D1 restore procedure or the verified SQL backup.

Renderer: roll the Worker back to its recorded deployment. This does not change Ratgeber's independent proxy setting.

Whole tool cluster: set only `content-runtime:tools=off` in the Pages runtime-control binding. The Ratgeber key remains unchanged. Verify canonical tool URLs against the frozen Pages origin before investigating D1/Worker.

Frozen static baseline for this migration is identified by Git tag
`tool-runtime-fallback-20260714` at `f0f280e7`. The retained local archive is
`site/.runtime/backups/20260715T140213Z/pages-frozen-7a4190c4.tar.zst`, SHA-256
`8b292e374ef8b7af740ed72f7b2569ee86b7b3e748436a5aac75ec104b1ac511`.
It is intentionally ignored and must not be added to Git; verify the checksum
before a restore drill.
