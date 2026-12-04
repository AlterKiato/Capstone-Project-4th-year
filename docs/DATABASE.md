# ThesiSHS AI — Database and Migration Reference

Updated: 2026-12-04. Preview preparation and focused verification were offline only; no database connection, backup or mutation occurred. Source history is not applied-state evidence.

## Current schema and recorded installation

`db/schema/` and `db/migrations/meta/_journal.json` are schema/source authorities. Preserve all SQL history and Drizzle snapshots. The journal has 34 entries, 0000–0033.

| Target | Latest recorded state | Evidence |
| --- | --- | --- |
| Regular local development | 0033 / 34-entry ledger, installed and verified 2026-12-04 | [Pre-consolidation checkpoint](archive/checkpoints/CURRENT_2026-12-04_PRE_CONSOLIDATION.md#group-level-project-archiving-2026-12-04); 0032 [installation](REV_A_OFFICIAL_REVISION_FOUNDATION.md#regular-local-installation-2026-12-03) |
| Protected Preview | 0029 / 30 entries, owner-confirmed with runtime privileges | [Recorded Preview baseline](VERCEL_PREVIEW_BASELINE.md#current-progress-overlay-2026-11-30); not refreshed by this assignment |
| Production | No new installation/readiness evidence established | Separate isolated-resource and release approval gates |

Recent schema deltas: 0030 institutional Tracker templates/requirements/verification attempts; 0031 institutional announcements/targets and notification association; 0032 official group revision responses and Note reviewed-version/correction associations; 0033 nullable `research_papers.archived_at`. Tracker Excel/Draft-import refinements reuse the Tracker schema. Read the exact migration for a future operation, not this summary alone.

## Existing tooling and safe procedure

- `drizzle.config.ts` permits offline `check`, `generate`, `export` only. Do not use Kit push/migrate as a live fallback.
- `lib/db/config.ts` and `lib/db/identity.ts` validate environment, connection mode, approved endpoint/identity and hosted TLS. `scripts/database-operator.ts` never falls back to runtime credentials.
- Existing initializers and `scripts/preview-*.ts` operators intentionally pin historical schema/ledger states. They are not a generic latest-schema upgrader. Never replay an empty initializer against an existing database.
- Tracker backup/execution/source tooling now explicitly supports the reviewed 30→34-entry/0029→0033 cutover with `--through 0033`; the historical default remains exact 30→31 and refuses the expanded tree. `--prepare --through 0033` validates pinned SQL/journal/snapshot bytes and order without credentials or a connection. The [prepared procedure](DEPLOYMENT.md#prepared-0029-to-0033-procedure) reuses existing private backup, identity/TLS, atomic execution and independent readback gates. It is not a final application release pin or permission to execute.
- Regular-local 0032/0033 installation reused existing tooling under explicit authorization. Private backups and rollback/data-preservation receipts remain outside the repository; do not expose credentials or move backup artifacts into Git. Local restore execution was NOT TESTED.

For an authorized migration: confirm exact environment/identity and installed/source ledger; review additive SQL and runtime grants; take/verify a private backup; exclude incompatible writers; apply once through the approved exact-source procedure; independently verify durable ledger/catalog, preservation and essential rollback-only behavior. Keep the quiet window through compatible release. An uncertain result requires reconciliation, not automatic replay, restore, reset or ledger repair.

## Runtime privileges for the upcoming cutover

- Preserve 0030 runtime rights from `TRACKER_RIGHTS` in `scripts/preview-tracker-source.ts`: template SELECT/INSERT/UPDATE; requirement SELECT/INSERT/DELETE; attempt SELECT/INSERT/UPDATE; required sequence USAGE and existing milestone/audit/row-lock rights. Confirm current import/Draft-deletion paths against effective role privileges.
- 0031 requires SELECT/INSERT on announcements/targets, UPDATE only announcement title/message/updated_at/revision/archived_at, and USAGE on their two serial sequences. No runtime target UPDATE/DELETE or changes to immutable announcement identity/audience/publication fields; retain existing notification/activity/catalog/designation rights. See the [Announcement privilege contract](ANNOUNCEMENT_SYSTEM_HANDOFF.md) and reconcile broader inherited/default ACLs.
- 0032 adds `revision_group_responses`: runtime SELECT/INSERT/UPDATE and sequence USAGE on `revision_group_responses_id_seq`; no DELETE/TRUNCATE, sequence UPDATE, grant options or schema CREATE. Existing table-scoped `task_notes` rights cover the added associations; column-scoped grants must include `revision_submission_id` and `revision_item_id`. Preserve existing legacy-response freezing and audit rights, without unnecessary UPDATE on immutable corrections/feedback. Exact [privilege plan](REV_A_OFFICIAL_REVISION_FOUNDATION.md#migration-identities-and-minimum-privileges).
- 0033 adds a nullable paper column, not a new table/sequence. Existing table-scoped paper SELECT/UPDATE covers it; explicitly check `archived_at` for column-scoped roles. Existing activity/notification privileges remain required.
- Hosted runtime must not be the privileged operator. Verify effective ACLs and Data API exposure on the separately authorized target; local `postgres` exception evidence is not hosted least-privilege acceptance.

The range-aware operator grants the six new tables and six sequence-USAGE deltas above, including column-only announcement UPDATE; it verifies effective privileges, grant options, PUBLIC/anonymous exposure, existing row-lock/audit rights and added-column access. Existing table-level grants normally cover the new paper/Note/notification columns. Missing column-scoped rights or broader inherited/default ACLs cause refusal for a separately reviewed minimum correction; the operator does not silently revoke or broaden them. Exact catalog/default/constraint checks and old-column row/history fingerprints are retained. New tables must be empty and new associations/archive timestamps null at this cutover; no application records are seeded or rewritten.

## Activation and remaining boundaries

`lib/research-tracker-activation.ts` now binds the complete 34-entry/0033 hash/timestamp manifest. Reviewed 0032 adds official responses/Note associations and 0033 adds a nullable archive timestamp; neither changes template activation's schema contract. The exact regular-local identity, development-only explicit opt-in, default-off behavior and transaction-time server/Main authority checks remain. Offline tests verify compatibility and reject 31/32/33-entry or altered ledgers; no activation or new live identity/readiness check occurred.

All Vercel environments remain refused regardless of schema or flags. Hosted activation needs a separately approved policy/source change after verified hosted ledger/catalog/runtime grants, compatible application release and exclusion of older writers; manual Tracker operations also require compatible writers before release. Do not copy the local-only flag to Preview. Future migrations require another focused compatibility reconciliation, not automatic acceptance by count.

[DEPLOYMENT](DEPLOYMENT.md#release-preparation-checklist) owns the outstanding preparation checklist. [Detailed database reference](DATABASE%20%281%29.md) preserves schema explanations, identity/TLS/backup contracts and dated operations at their original anchors; old applied/pending statements are historical where superseded above.
