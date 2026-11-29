# E1P-P4A: Guarded Preview evaluation operator preparation

## Current WP4 execution preparation (2026-11-29)

**READY FOR OWNER REVIEW — bounded executor implemented and verified offline; actual hosted upgrade NOT AUTHORIZED / NOT TESTED.** This section supersedes the initial inspection-only limitation and pending executor preparation below. It reuses the successful live 0023 inspection; no hosted connection, backup, migration, grant or provider/configuration operation was performed in this execution-preparation checkpoint. HEAD remains `f522365c28ad3fdee346f9b0a069d9ea9caf8689`; index empty. Incoming five operator paths were retained and extended, not reset or staged.

### Cumulative exact files and readiness

Modified tracked files: `scripts/preview-migration-source.ts`, `scripts/initialize-preview-database.ts`, `scripts/preview-schema.ts`, `scripts/preview-catalog-contract.ts`, and this handoff. New files: `scripts/preview-wp4.ts`, `scripts/migrate-preview-wp4.ts`, `scripts/preview-wp4-execution.ts`, `tests/preview-wp4.unit.cjs`, `tests/preview-wp4-execution.unit.cjs`. **Ten cumulative pending paths**, five carried from initial preparation. No application, existing migration/journal/snapshot, environment, dependency or unrelated documentation changes.

The existing Drizzle/savepoint adapter now has one explicit WP4 mode: exact source-matching **24-entry predecessor → 30-entry installation**, submitting only migrations 0024–0029. Unknown, partial, duplicate, reordered or divergent histories are refused. Execution from 30 refuses replay; read-only inspection recognizes either complete state. All legacy digests/ranges and execution procedures retain their original bounds.

Installed-catalog checking reuses the existing SELECT-only exact snapshot verifier, adding the source-defined 0029 tables/columns/constraints/indexes/defaults while retaining ownership, RLS, expression-binding, index-health, routine/trigger and role boundaries. Ten new CHECK representations come from the retained local `test-results/wp4g3b-local/migration-result.json` catalog receipt; no runtime dependency on ignored evidence exists. They are **local PostgreSQL deparser evidence, not hosted PostgreSQL 17 acceptance**. A different representation fails closed inside the transaction; do not normalize or bypass it during execution.

The CLI requires interactive execution, exact target/source/archive confirmations, the private backup receipt, `--confirm-data-api-disabled yes` and `--confirm-quiet-window yes`. It revalidates the existing private profile, session route, CA/hostname TLS, native cluster, operator/runtime separation and current catalog. Before DDL it takes the established advisory lock `(1296388937,15)`, ledger SHARE ROW EXCLUSIVE lock and sorted SHARE locks on all 29 predecessor tables, then rechecks current state and the fresh backup. There is one write attempt and an independently opened READ ONLY durable inspection; failure/uncertain acknowledgement never retries, restores or repairs history automatically.

### Exact migration, grants and preservation

Apply `0024_group_leadership` → `0025_group_messages` → `0026_group_message_read_states` → `0027_google_auth` → `0028_student_institution_confirmation` → `0029_academic_sections`, without changing their bytes or digests. Source remains `40507033e232ffc0bc76ffa657ba97aac5d382a57fa0a13466cb2d4abc677ac9`.

Only five reviewed grant statements are issued: SELECT/INSERT on group_messages; SELECT/INSERT/UPDATE/DELETE on group_message_read_states and google_auth_attempts; SELECT/INSERT/UPDATE on academic_sections; USAGE on group_messages_id_seq and academic_sections_id_seq; UPDATE(can_manage_tasks,can_submit_pdfs,can_send_messages) on group_members. Exact table/sequence/column names are checked against pinned source. Effective readback rejects missing/excess rights, grant options, PUBLIC/anon/authenticated exposure, table-wide membership UPDATE and unexpected column rights. Existing table permissions and row-lock grants are retained.

Preservation compares all predecessor rows, old relation ACLs/owners, original column ACLs, old sequences and the exact ledger prefix including IDs. Only source-derived new columns/constraints/indexes/new objects are excluded. Separate transition checks require every pre-existing group to remain Legacy with no leader; new delegation flags false; new Google/institutional/academic fields null; messages/Google attempts/sections empty; new sequences unused. The reader-state backfill is compared in both directions against the exact pinned 0026 SELECT, with null watermarks because 0025 starts empty. Existing evaluation routines/triggers and history remain verified. After commit, durable catalog/data/ACL/ledger verification must match the in-transaction result.

### Private backup requirements and proposed commands — NOT EXECUTED

Retain section 6's private custom-format procedure and recovery safeguards. The WP4 scope is `preview-wp4-0024-0029-backup`, with exact predecessor target/ledger/catalog/data/source and `oldColumnAcl` binding. Receipt fields are version/scope/projectRef/database/databaseOid/cluster/source/target/catalog/preservedData/oldColumnAcl/archivePath/archiveSha256/tables/verifiedAt, plus true inventoryVerified/fullArchiveDecoded/privateStorageVerified/ledgerIncluded/sequencesIncluded/privilegesRecorded/ownershipVerified attestations. Attest only after the actual checks pass. The loader independently checks private paths, 64-KiB receipt limit, 64-MiB archive limit, PGDMP header/nontrivial size, SHA-256, exact table inventory, target/state/source binding, and at-most-15-minute freshness before connection and under lock. Never renew timestamps without actual revalidation.

Prerequisites for a future approved backup: verify compatible/pinned pg_dump and pg_restore clients; create a new private directory outside Git with owner/SYSTEM/Administrators-only access; derive a private libpq service `thesishs_preview_wp4` and temporary password file from the already guarded Preview operator profile. The service must use the same verified session endpoint/role/database, `sslmode=verify-full`, approved public CA and read-only sessions. Keep credentials out of arguments/output. Set `PGSERVICEFILE`/`PGPASSFILE` only in that authorized private terminal/child environment; remove temporary password material reliably. These profile/client/path preparations have not been performed here.

After owner approval and quiet-window confirmation, obtain the current receipt bindings (private output path placeholder):

```powershell
node --import tsx scripts/migrate-preview-wp4.ts --inspect --profile "C:\ThesiSHS-Private\Connections\preview-operator.env" > '<private-backup-directory>\preflight-before.json'
```

Build the exact allowlist from the pinned 0023 source, including all serial sequences and the Drizzle ledger/sequence. Run the dump using the separately validated client/private-service setup; replace only the private directory/client placeholders:

```powershell
$wp4PgBin = '<verified-compatible-pg-bin>'
$wp4Archive = '<private-backup-directory>\preview-wp4.custom'
$wp4Selection = @(
@'
const {coEvaluationMigrationSource}=require('./scripts/preview-migration-source.ts');
for(const t of Object.values(coEvaluationMigrationSource().snapshot.tables)) {
  console.log('--table=public.'+t.name);
  for(const c of Object.values(t.columns)) if(c.type==='serial') console.log('--table=public.'+t.name+'_'+c.name+'_seq');
}
console.log('--table=drizzle.__drizzle_migrations');
console.log('--table=drizzle.__drizzle_migrations_id_seq');
'@ | node --import tsx
)
if ($LASTEXITCODE -ne 0) { throw 'Pinned backup allowlist refused' }
& "$wp4PgBin\pg_dump.exe" --dbname=service=thesishs_preview_wp4 --format=custom --quote-all-identifiers --strict-names --lock-wait-timeout=3s --file=$wp4Archive @wp4Selection
if ($LASTEXITCODE -ne 0) { throw 'Backup failed' }
& "$wp4PgBin\pg_restore.exe" --list $wp4Archive > '<private-backup-directory>\inventory.txt'
if ($LASTEXITCODE -ne 0) { throw 'Archive inventory failed' }
& "$wp4PgBin\pg_restore.exe" --file=NUL $wp4Archive
if ($LASTEXITCODE -ne 0) { throw 'Full archive decode failed' }
& "$wp4PgBin\pg_restore.exe" --schema-only --file='<private-backup-directory>\schema-recovery.sql' $wp4Archive
if ($LASTEXITCODE -ne 0) { throw 'Recovery schema decode failed' }
Get-FileHash -LiteralPath $wp4Archive -Algorithm SHA256
```

The decode commands have no `--dbname` and do not restore to a database. Verify the exact inventory: 29 public tables plus ledger; 21 public sequences plus ledger sequence; every table's data, sequence values, constraints/indexes and ACLs; no unapproved provider schemas/objects. Independently verify private ACLs and record role/schema/extension and immutable-function restoration prerequisites: a table allowlist is not a complete provider/global-role/Storage backup. `verifyWp4BackupOwnership(schemaText)` now validates exactly 30 table and 22 sequence owner bindings with supported quoted/unquoted semantics, denying missing/duplicate/extra/wrong-case/wrong-owner or appended statements. Use it on the decoded private recovery schema before setting ownershipVerified. Record its result and hashes privately. Offline decode is **not a restore test**.

Run the same guarded inspection after the dump and require unchanged target/catalog/preservedData/oldColumnAcl and predecessor ledger before writing the WP4 receipt. The archive uses one consistent pg_dump snapshot; the quiet window and matching before/after/locked state bind it to the reviewed predecessor. The receipt must be current at invocation and under lock. A changed state/failed validation requires a bounded stop, not an attestation or automatic repair.

### Proposed hosted sequence and execution command — separate approval required

1. Owner confirms Vercel project/Preview targeting, protection and disabled Supabase Data API. Reuse the accepted project/resource mapping; this task performs no new Dashboard audit.
2. Begin the quiet write window before backup and hold it through migration and the new application deployment Ready. Old code ignores leader-managed authority while 0024 changes defaults for subsequently created groups; 0026 also snapshots reader eligibility under locks. Stop relevant test-user workflow writes, without automatically terminating sessions or changing protection.
3. Create/verify the private backup above, capture recovery prerequisites, obtain fresh unchanged read-only preflight and complete the correctly bound receipt.
4. After exact hosted execution authorization, run once from a private interactive terminal, substituting only current inspection/archive confirmations:

```powershell
node --import tsx scripts/migrate-preview-wp4.ts --execute --profile "C:\ThesiSHS-Private\Connections\preview-operator.env" --confirm-target <fresh-target-fingerprint> --confirm-source 40507033e232ffc0bc76ffa657ba97aac5d382a57fa0a13466cb2d4abc677ac9 --confirm-data-api-disabled yes --confirm-quiet-window yes --backup-evidence "<absolute-private-wp4-receipt.json>" --confirm-backup <verified-archive-sha256>
```

5. Require the command's independent durable 30-entry/catalog/grant/preservation verification. If an acknowledgement is uncertain or any guard fails, stop and inspect durable state; never retry the write blindly. Installed `--inspect` verifies the complete catalog/grants but does not require the initial new tables to remain empty after later approved workflows.
6. Separately approve the operator checkpoint/local commit if desired, then pin the reviewed application/publication SHA and authorize one normal fast-forward push to feature/development. Schema/grants must pass first. Follow the existing playbook; no extra CLI deployment or main/Production change.
7. Observe automatic protected Vercel Preview Ready/SHA/environment/protection, end the quiet window when the compatible application is available, then owner-led manual acceptance one action at a time.

### Essential evidence and limitations

**PASS — offline only:** 28/28 combined WP4/legacy operator tests; after adding strict backup-ownership validation, final execution-only 11/11 PASS. Coverage includes exact suffix/savepoint submission, source/history/target denials, installed CHECK/default/index contracts, backup age/binding/inventory, minimum-grant/exposure refusals, defaults/backfill/sequence checks, old data/ACL/ledger preservation, sorted locks, locked-baseline drift, cleanup, rollback refusal and uncertain/durable failure handling without replay. Targeted ESLint PASS (two unused-declaration warnings corrected), TypeScript PASS (seven operator roots, zero diagnostics), tracked/new-file whitespace PASS. No application suites, browser, production builds or disposable PostgreSQL infrastructure.

**NOT TESTED:** actual hosted backup/receipt creation, hosted 24→30 execution, hosted installed CHECK representations, real transaction rollback/durable write, actual runtime login/new workflows, fresh recovery restore and current Dashboard/Data API state. Previous successful live 24-entry inspection remains dated evidence, not a repeated audit. Exact catalog guards will refuse any PostgreSQL representation/privilege/state discrepancy before commit. **Execution blockers:** separate owner authorization, confirmed quiet window/target/protection/Data API state and fresh validated backup/receipt. No observed application defect. Recommended future local commit: `feat: prepare guarded WP4 Preview migration executor`. Stop before actual backup, hosted mutation or Git publication.

## Current WP4 inspection handoff (2026-11-29)

**PASS — operator compatibility and guarded live read-only Preview inspection. No hosted mutation or Git publication.** Entry/final HEAD is `f522365c28ad3fdee346f9b0a069d9ea9caf8689` on `feature/development`; entry tree/index clean. The dated evaluation execution/publication wording below is historical. Latest accepted application baseline remains E4.1 `1b882ce47249a8526313b25bb4a4f6862511d342`; this inspection does not publish WP4 or recheck Vercel settings.

### Exact local scope and safeguards

- Changed `scripts/preview-migration-source.ts`: pins all 30 migrations, current journal/final snapshot and each 0024–0029 SQL/intermediate snapshot, with snapshot-parent and journal-order checks. All nine legacy source digests remain unchanged. Historical 0023 journal bytes are reconstructed in memory; `coEvaluationMigrationSource().migrations` now explicitly stops at 24, so legacy evaluation execution still submits only 0021–0023. No migration/journal/snapshot bytes changed.
- Created `scripts/preview-wp4.ts` and `scripts/migrate-preview-wp4.ts`: inspection-only entry following existing operator conventions. Reuses private-file, database configuration, exact Preview target/native-cluster/role/TLS guards and `inspectPreviewState(..., "evaluation")` for the complete reviewed 0023 catalog, runtime contracts, sequence checks and preservation fingerprints. Uses the approved session route, one bounded connection and explicit repeatable-read READ ONLY transaction, asserts `transaction_read_only=on`, and closes the connection on success/failure. Privilege observation uses SELECT only; the sole session-local setup is the existing search path.
- Created `tests/preview-wp4.unit.cjs`: offline source/history/target/CLI/read-only/cleanup/column-grant tests. No credentials or database are used by these tests.
- Updated only this operational handoff. No application/schema migration/configuration/dependency edits. Index remains empty; no staging/commit/push/deployment.

The initial WP4 inspector accepts **only the exact 24-entry 0023 predecessor**. Source pins through 0029 do not authorize partial histories, an installed 30-entry catalog or execution. Those states fail closed. No `--execute`, grant function or WP4 mutation adapter exists. Existing backup, locking, rollback/preservation and durable-readback safeguards are unchanged in legacy executors; they have not been bypassed or generalized.

Full WP4 source digest: `40507033e232ffc0bc76ffa657ba97aac5d382a57fa0a13466cb2d4abc677ac9`.

### Verification and actual live result

Focused offline run: **17/17 PASS** (six initial WP4 groups plus all eleven existing evaluation-operator groups). After adding the observed column-grant delta projection, **7/7 WP4 groups PASS**, including the new case. Legacy tests retain pinned three-migration submission, exact history denials, backup freshness/binding, locks, effective privilege/exposure checks, immutable routines/triggers, uncertain-result handling and durable preservation tests; these are offline doubles, not new hosted execution. Targeted ESLint, TypeScript for the three operator roots (zero diagnostics) and tracked/new-file whitespace checks **PASS**. No application regression, browser, production build or disposable database testing.

Executed once through the approved private profile:

```powershell
node --import tsx scripts/migrate-preview-wp4.ts --inspect --profile "C:\ThesiSHS-Private\Connections\preview-operator.env"
```

**Live PASS:** exact Preview project `cbkplqkkjuoglpimwmib`, database `postgres`, OID `5`, native cluster `7678069749886157684`, operator `thesishs_preview_operator`, runtime `thesishs_preview_runtime`; session route and verified CA/hostname TLS. Role separation/no elevated membership and exact predecessor catalog/security checks passed. Ledger has **24 source-matching entries through 0023**; generated ledger IDs include the accepted gap (last ID 25). Catalog has **29 public application tables** and **21 public serial sequences**; existing evaluation routine/triggers and runtime contracts passed. Target fingerprint: `cc928dc83012e434a0c6a463fae13708984256aee0375b287d73bf80dac7205f`. Inspection catalog digest: `9cd9b84bd7a4021113f30acbc3316963f2ff543cc39d20f0d1bcc88362158f80`; preservation digest: `116a17ca735eb222a41d3d69d9cb5f9dd1c4fa6d95d9a108e60e7b0b959fc8cd`. These are time-specific observations, not backup receipts or execution approvals.

**Actual missing suffix:** `0024_group_leadership` → `0025_group_messages` → `0026_group_message_read_states` → `0027_google_auth` → `0028_student_institution_confirmation` → `0029_academic_sections`. None is already applied; the four new tables/two sequences are absent under the verified exact predecessor catalog.

| Required future runtime grant | Actual current finding |
| --- | --- |
| `group_messages`: SELECT, INSERT | Table absent; add only after approved migration |
| `group_message_read_states`: SELECT, INSERT, UPDATE, DELETE | Table absent; DELETE is required for disposable reader-state reconciliation, not message history |
| `google_auth_attempts`: SELECT, INSERT, UPDATE, DELETE | Table absent; attempt creation/consumption/cleanup require these rights |
| `academic_sections`: SELECT, INSERT, UPDATE | Table absent; no DELETE needed |
| `group_messages_id_seq`, `academic_sections_id_seq`: USAGE only | Sequences absent |
| `group_members`: UPDATE on `can_manage_tasks`, `can_submit_pdfs`, `can_send_messages` only | Current UPDATE is column-scoped to `id`, supporting row locks but not new delegation writes. Do not widen to table-wide UPDATE |

Existing table-level SELECT/INSERT on users/groups/members covers added readable/insertable columns; users and research_groups already have table-level UPDATE, so their added columns need no extra UPDATE grant. Existing activity_logs SELECT/INSERT and sequence USAGE are present; activity history UPDATE/DELETE/TRUNCATE remain denied. All seven relevant existing tables passed SELECT plus effective UPDATE row-lock prerequisites. Existing public sequences have USAGE only where expected; `role_id_seq` has none. No observed table grant option among the eight inspected tables. These findings do not authorize broad grants or prove actual runtime login/new workflow behavior.

### Remaining execution preparation and owner gates

**BLOCKED for WP4 migration/publication until separately prepared and authorized:**

1. Extend this same operator architecture for exactly the observed 24 → 30 transition, with pinned installed-0029 catalog/deparser contracts, exact table/column/sequence/exposure/ownership checks and minimum grants above. Preserve ledger IDs/hash/timestamps, old record/ACL/sequence fingerprints, existing evaluation routine/triggers and transaction/history integrity. Validate intended new values/backfill narrowly instead of omitting entire changed tables from preservation. Do not reuse the legacy evaluation executor to apply the WP4 suffix.
2. Bind a WP4-specific backup receipt to the actual 0023 baseline, current source/target/catalog/data and exact inventory. Reuse the existing private custom-format, verify-full, compatible-client, SHA/header/full-decode/private-ACL/recovery rules and 15-minute freshness checks under lock. The present baseline contains 29 public tables plus the ledger and 21 public sequences plus the ledger sequence; validate exact names/owners, not counts alone. The old 0021–0023 backup scope/receipt is not a WP4 receipt. No backup was created or revalidated here.
3. Coordinate a quiet write window through migration and protected deployment Ready. 0024 preserves existing groups as Legacy, then changes new-group defaults to leader_managed; old deployed code ignores that authority mode. 0026 takes SHARE ROW EXCLUSIVE locks and initializes reader cursors from a fixed authorization/message snapshot. Keep old clients from creating groups or mutating relevant workflows during this interval; do not terminate sessions automatically.
4. Before approved execution, revalidate identity, exact current predecessor/source/catalog/grants, ownership/REFERENCES/operator privileges, disabled Data API evidence, fresh backup binding and preservation under the established advisory/ledger/sorted-table locks and timeouts. Apply the six pinned migrations and only missing grants in one guarded transaction, then independently read back the exact 30-entry installation/grants/preservation. An uncertain result triggers inspection and a stop, never replay/restore.
5. Separately authorize any necessary configuration changes and the reviewed local checkpoint, then a pinned fast-forward push/automatic protected Preview publication only after schema/grant prerequisites pass. Confirm deployed SHA/environment/protection/status before owner-led acceptance. No application push before prerequisites; no Production operations.

**NOT TESTED / unavailable here:** installed-0029 catalog acceptance, WP4 execution/rollback/durable-write behavior, fresh backup/recovery, operator rights needed specifically for the six new DDL changes, actual runtime login, hosted feature acceptance, current Vercel settings and independent Data API saved-state verification. **FAIL:** none established by this checkpoint. Stop before any hosted mutation or Git publication.

2026-11-19, Asia/Manila. **Current: E1P-P4B COMPLETE — guarded Preview migrations PASS; application push/deployment and E1E PENDING.** The original P4A preparation record below remains historical; its pending-execution language is superseded only by the completion handoff here.

## Current handoff - E1P-P4B complete (2026-11-19)

The separately authorized P4B-R1 continuation executed **0021 → 0022 → 0023 once** using the unchanged reviewed P4A operator, verified existing private backup, fresh receipt and exact minimum grants. The transaction committed successfully; no retry, restore or historical replay occurred. CLI durable verification and an additional fresh read-only connection confirmed **24 source-matching ledger entries through 0023**, with the original 21 entries preserved.

Exact hosted target: Supabase Preview `cbkplqkkjuoglpimwmib`, database `postgres`, OID `5`, native cluster `7678069749886157684`, PostgreSQL `17.6`, operator `thesishs_preview_operator`. Additional readback completed `2026-11-19T13:33:41.745Z`: 29 application tables, exact constraints/indexes/relationships, one immutable evaluation function, six triggers and minimum effective privileges passed. Five new evaluation tables were empty, three new sequences unused, and old Co evaluation fields null/null. Existing academic records/relationships/ACLs/public sequences/ledger-prefix digest remained `ffb9ba189c5aa400ae8ade2afa9afa140f6a7d0e1c0754ccbeeb1836037be181`. Installed catalog digest: `1f655d2040cd2b325d23a973cdd651d19b14efa5f114b364fa885cf8d68f0472`; source digest and individual SQL pins remain those in section 2.

The ownership failure was confined to an ignored task-local assertion requiring literal quotes. The existing archive was revalidated with exact object/owner semantics, not replaced; its receipt was 59.327 seconds old at invocation and checked again under lock. A task-wrapper `Result`-versus-JSON-array comparison was also corrected after all persisted values matched. No maintained migration code or successful migration was changed. The durable ownership validation contract is recorded in section 6 below; do not make maintained tests depend on ignored task helpers.

Sanitized local evidence retained under `test-results/e1p-p4b-r1/`: `REPORT.md`, `migration-execution.json`, `backup-verified.json`, `durable-summary.json`, `durable-after.json`, `preservation-after.json` and `focused-tests.json`. The earlier `test-results/e1p-p4b/REPORT.md` records the stopped pre-migration attempt and is superseded for current status by this successful continuation. This documentation update reuses those receipts and the owner's confirmed outcome; it performs no new hosted inspection.

**No evaluation Git push or Vercel deployment has occurred; authenticated hosted application acceptance/E1E remain pending.** Operator changes were uncommitted at migration completion. The separately authorized E1P-P5A local publication checkpoint captures the reviewed operator, tests, playbook and this handoff; resolve its exact SHA from Git and the local P5A report rather than inventing a self-reference. Protected unrelated work remains excluded. The database prerequisite is complete; publication still needs explicit push/automatic protected Preview authorization. No new migration, backup or fixture work follows from this handoff. Data API disabled evidence retains its accepted owner-reported scope; independent saved-state reload remains unconfirmed.

### E1P-P5A publication procedure - future separate authorization

Read the playbook first. Verify the approved full publication SHA on `feature/development`, the expected two-commit range from the freshly observed remote feature tip, unchanged `main`, the GitHub destination and fast-forward ancestry. Use a clean detached temporary worktree or reviewed equivalent commit-tree verification without resetting/stashing the primary checkout's protected pending work. Check effective Git push hooks; never invoke a local migration/fixture script as publication setup. Pin the explicit source SHA and destination `refs/heads/feature/development` in the future push command. No force push, merge, Production update or extra CLI deployment.

After separately authorized push, observe the single Git-triggered Vercel Preview build; confirm its actual source SHA, Preview environment, Ready result and effective Vercel Authentication. Reuse unchanged baseline configuration and the completed 24-entry migration receipt; do not repeat migrations/backups or rediscover Dashboard settings. Follow the existing one-attempt evidence-access fallback and label inaccessible metadata. Before any E1E, perform one lean owner-led authenticated read-only smoke check with an existing approved session (for example, open Student Research Submissions and check ordinary navigation). No fixture creation, manuscript/evaluation mutation, notification/AI activation or E1E is authorized by publication. Stop on a concrete defect and report it narrowly.

## Historical P4A preparation result

**READY FOR GUARDED PREVIEW MIGRATION APPROVAL** was the P4A outcome. Operator preparation and focused testing only: no hosted backup, migration, grants, fixture writes, publication, staging or commit occurred in P4A. The new hosted `--inspect` command completed inside an explicit repeatable-read READ ONLY transaction. The following record supplements preserved E1P-P3/P3R evidence without changing its historical classification.

## 1. Scope and target

The playbook, baseline, AGENTS.md and E1P-P3 report were read in the required order. This is Tier C preparation. Existing Vercel routing, variable scopes, protection and build evidence are reused; no Dashboard retry or configuration audit.

Exact approved Preview resource: Supabase project `cbkplqkkjuoglpimwmib`, database `postgres`, OID `5`, native cluster `7678069749886157684`, operator `thesishs_preview_operator`, runtime `thesishs_preview_runtime`. Existing private profile: `C:\ThesiSHS-Private\Connections\preview-operator.env`; credentials remain outside Git and reports. The established profile reserves Production as unprovisioned and identifies a separate Development cluster. No Production connection or resource change occurred.

The operator requires that profile explicitly, validates it through the existing private-file and database-configuration guards, requires verified CA/hostname TLS, the correct direct/session route on port 5432, and the native cluster observation. Local, Production, wrong-project/cluster/role, transaction-pooler and weakened-TLS paths are rejected. No fallback to application `.env`, runtime credentials or Data API.

## 2. Bounded transition and source pins

Execution accepts **only the exact 21-entry 0000–0020 predecessor**. It applies **0021 → 0022 → 0023 together in one outer transaction**, using the existing Drizzle dialect/session/savepoint adapter. Inspection accepts that predecessor or the complete 24-entry 0023 installation. Partial 22/23-entry, divergent, reordered, duplicate or unknown histories are refused; already-installed execution cannot replay migrations. Ledger sequence gaps are valid, and old ledger IDs/hash/timestamps remain part of preservation.

Complete source digest: `f0140057433afdfb912e6da5d785086d16872eb2197de084b7e5e6ed49379f16`.

| Migration | SQL SHA-256 |
| --- | --- |
| `0021_evaluation_templates.sql` | `c25f2a298a40031c1d3601b8c27199b7c0c4a02f45f0a33d93b451bba7acbe18` |
| `0022_submission_evaluation.sql` | `6eede979948ac7cb2476b479c8a756101073e92a0e8d382120e2677afdfb3c24` |
| `0023_co_adviser_evaluation.sql` | `86619dfff7d6caf9b7d862799d3450266e8f250c7a15f98f7c22cb7aed2f2889` |

All nine existing source digests, 24 journal entries/snapshot links and every migration artifact remain intact. No migration, journal or snapshot was modified. The new operator source fingerprints are recorded in ignored `test-results/e1p-p4a/operator-manifest.json`; a later execution approval must review the actual current operator files as well as SQL pins.

## 3. Existing architecture extended

| Path | Change |
| --- | --- |
| `scripts/initialize-preview-database.ts` | Existing migrator/inspector gains one evaluation mode, stronger evaluation target guard and exact old-data/catalog/ACL/sequence/ledger-prefix preservation |
| `scripts/preview-migration-source.ts` | Exact predecessor/installed ledger recognition; source hashes remain unchanged |
| `scripts/preview-schema.ts` | Existing SELECT-only catalog engine gains evaluation snapshots and explicit routine/trigger verification |
| `scripts/preview-catalog-contract.ts` | Eleven finite CHECK representations captured from isolated PostgreSQL, retaining literal content and fail-closed behavior |
| `scripts/preview-evaluations.ts` | Import-safe routine/trigger contract, minimum grants/exposure checks, private fresh-backup validator and single-attempt orchestration |
| `scripts/migrate-preview-evaluations.ts` | Explicit private-profile inspect/execute entry using the existing migrator; no install/build/start integration |
| `tests/preview-evaluations.unit.cjs` | Eleven new offline guard/orchestration/CLI groups |
| `tests/preview-evaluations.postgres.cjs` | Bounded rehearsal on the existing independently verified disposable-cluster fixture |
| `tests/s34b1-preview-supervision.unit.cjs` | One stale query-double parameter lookup corrected so the legacy Web Push fingerprint assertion detects changes with the existing OTP projection |
| `docs/FEATURE_E1PP4A_PREVIEW_EVALUATION_OPERATOR.md` | This preparation and future execution handoff |

No second migration framework or application/UI change. All five protected pending files and the prior untracked E1P-P3 report remain byte-identical.

## 4. Privileges and exact post-state

The read-only hosted preflight passed current role separation, existing runtime prerequisites and the full exact 0020 catalog. E1P-P3R also verified operator schema/ledger/sequence/PLpgSQL/advisory-lock rights, required parent REFERENCES privileges and ownership of the existing Co assignment table. Execution rechecks identity, ownership, catalog and runtime boundaries; unexpected privileges/default ACLs or provider event-trigger effects cause refusal/rollback, never automatic repair.

Only these new runtime rights are granted inside the approved transaction:

- `evaluation_templates`: SELECT, INSERT, UPDATE.
- `evaluation_template_criteria`: SELECT, INSERT, DELETE, matching criterion replacement.
- `submission_evaluation_assignments`, `submission_evaluations`, `submission_evaluation_items`: SELECT, INSERT.
- Three new serial sequences: USAGE only.

Existing Co table rights already cover the two new nullable columns; no Co or old-table grant is added. The new trigger function's default PUBLIC EXECUTE is revoked; runtime trigger firing requires no separate function EXECUTE grant. No other function ACL, blanket table grant, role membership, ownership, schema/database CREATE, runtime history UPDATE/DELETE/TRUNCATE or grant option is added. Effective table/column/sequence privileges and PUBLIC/anon/authenticated exposure are checked, including inherited effects.

Expected post-state: 24 source-matching ledger entries, 29 application tables (24 old plus five evaluation tables), three new unused serial sequences, the two nullable Co fields and exact-version FK/CHECK/assignment composite uniqueness. Newly created evaluation tables must be empty and old Co rows must have null/null evaluation fields at execution completion.

The catalog verifies exact columns/defaults/PKs/FKs/CHECKs/index definitions and health, ownership, RLS, sequences, expression bindings and absence of unexpected objects. For `prevent_submission_evaluation_mutation()`, it checks the pinned body, zero arguments, trigger return type, PLpgSQL, owner, invoker security, strictness/volatility/parallel flags and fixed `pg_catalog` search path. All six trigger names, owning tables, event/timing bits, enabled state, function OID, absence of arguments/WHEN/transition tables and deferral properties must match. Snapshot verification alone is not sufficient for these non-snapshot objects.

## 5. Transaction and preservation

The write transaction uses the established advisory lock `(1296388937, 15)`, ledger SHARE ROW EXCLUSIVE lock and sorted SHARE locks across the 24 pre-existing application tables. Statement, lock and idle-transaction timeouts remain bounded. Identity, source, ledger, catalog, aggregate old-row fingerprints, old ACLs/owners, old sequence values and fresh backup binding are rechecked under lock before any migration statement.

DDL retains the established `search_path=public` because source CREATE statements are unqualified; read-only inspections use `pg_catalog,public`. An initial isolated rehearsal caught and corrected the wrong DDL search path before any hosted execution.

Only the approved Co fields/constraints and new evaluation objects are omitted from old-state comparison. Existing academic/history/credential/notification/Web Push records are fingerprinted inside PostgreSQL without returning their contents. The old ledger prefix, public sequence values and definitions/ACLs are preserved. The entire approved suffix and grants roll back on a failed guard. Every preflight/durable inspection uses an independently created and closed authenticated read-only connection. An uncertain write result causes one durable inspection and stops; it never retries or restores automatically.

## 6. Private hosted backup procedure — future separate authorization

No backup was created, copied or read here. The established custom-format PostgreSQL procedure must be used through the approved Preview session/direct route with strict `verify-full` CA/hostname TLS and a client verified compatible with the observed PostgreSQL 17.6 server. Do not run the local localhost/superuser backup helper against Supabase.

**Maintained ownership validation contract (E1P lesson):** the completed correction lived only in ignored task tooling, not the maintained migration executor. Future authorized backup verification must compare each expected table/sequence's exact schema, name and intended owner, accepting valid quoted/unquoted representations for the supported simple identifiers. Unquoted identifiers fold to lowercase; quoted identifiers retain case. For this predecessor, require exactly 25 table and 19 sequence ownership bindings, not merely those line counts. Reject missing, duplicate, extra, wrong-schema/object/owner or unsupported statements. Do not strip quotes/case indiscriminately or add an unrestricted SQL parser. Any future maintained implementation must bring synthetic positive/denial tests before use; do not import or rerun the ignored one-off migration wrappers.

Minimum offline contract examples: `ALTER TABLE public.users OWNER TO thesishs_preview_operator;` and `ALTER TABLE "public"."users" OWNER TO "thesishs_preview_operator";` identify the same expected binding. Unquoted `PUBLIC.USERS` also folds to that binding; quoted `"PUBLIC"` or `"USERS"` does not. Missing/duplicate bindings, an extra object, a different owner, quoted owner case changes, malformed/unsupported ownership statements and appended SQL must fail. Apply the same exact-identity rule to owned sequences. Preserve archive SHA/header/size, full table/data/sequence inventory, decode, private ACL, recovery and fresh target/source/catalog/data binding checks; ownership attestation alone proves none of them. Existing offline receipt tests already reject stale/future receipts, changed bindings and missing verification flags.

Before later execution:

1. Review the actual operator file fingerprints, approve only this target/suffix/minimum-grant scope, and coordinate a quiet window without terminating other sessions automatically.
2. Obtain a fresh successful `--inspect` result. Create a new private directory outside every Git checkout, with only owner/SYSTEM/Administrators access and no symlinks/reparse redirection. Keep credentials in the existing private profile/password-file mechanism, never command arguments, logs, source or chat. A private public-CA file and child-process `PGSSLMODE=verify-full`/`PGSSLROOTCERT` preserve hostname verification. Use read-only dump sessions and compatible pinned `pg_dump`/`pg_restore` binaries.
3. Export the exact 24 application tables, Drizzle ledger and owned sequences from one consistent snapshot. Record schema/role/owner/ACL restoration prerequisites privately; inventory must exclude unrelated provider-managed schemas/objects and account for extension dependencies. An allowlisted table dump is not a complete Supabase infrastructure/Storage/global-role backup.
4. Verify nontrivial custom-format PGDMP contents, SHA-256 twice, full table/ledger/sequence inventory, full offline `pg_restore --file=NUL` decoding and private ACLs. Offline decoding/checksum checks are not a restore test. Retain the applicable recovery metadata and clean temporary password material reliably.
5. Save a private JSON receipt with `version:1`, scope `preview-evaluation-0021-0023-backup`, `projectRef`, `database`, `databaseOid`, `cluster`, complete `source`, `target`, `catalog`, `preservedData`, `archivePath`, `archiveSha256`, exact sorted baseline `tables`, and ISO `verifiedAt`. Require `inventoryVerified`, `fullArchiveDecoded`, `privateStorageVerified`, `ledgerIncluded`, `sequencesIncluded`, `privilegesRecorded` all true. These verification flags are explicit operator attestations; the loader independently checks private paths, size, header, checksum, pins and binding.
6. The receipt must be at most 15 minutes old and match fresh locked pre-state. Evidence is limited to 64 KiB and archive to 64 MiB. A changed pre-state, expired receipt or larger artifact requires renewed/reviewed preparation, never a bypass or reused 0017/local receipt.

## 7. Proposed execution sequence — NOT executed or authorized here

First obtain explicit owner approval covering the exact target, reviewed current operator source, 0021–0023, listed minimum grants, fresh backup and current disabled-Data-API evidence. Preserve Vercel protection and all existing provider configuration. The disabled-state confirmation is an attestation, not a Data API setting change or independent Dashboard proof.

Read-only inspection, after loading no other credentials:

```powershell
node --import tsx scripts/migrate-preview-evaluations.ts --inspect --profile "C:\ThesiSHS-Private\Connections\preview-operator.env"
```

The actual P4A inspection passed with 21 entries and target fingerprint `cc928dc83012e434a0c6a463fae13708984256aee0375b287d73bf80dac7205f`. Catalog/data fingerprints in `test-results/e1p-p4a/hosted-inspect.json` are time-specific observations, not standing execution approval or a backup receipt.

After the separately authorized backup is verified, execute once from a private interactive terminal. Replace placeholders with the reviewed current inspection fingerprint, private evidence path and verified archive SHA:

```powershell
node --import tsx scripts/migrate-preview-evaluations.ts --execute --profile "C:\ThesiSHS-Private\Connections\preview-operator.env" --confirm-target <reviewed-target-fingerprint> --confirm-source f0140057433afdfb912e6da5d785086d16872eb2197de084b7e5e6ed49379f16 --confirm-data-api-disabled yes --backup-evidence <absolute-private-receipt-path> --confirm-backup <verified-archive-sha256>
```

The operator independently verifies the durable 24-entry installed state, exact catalog/effective grants and preservation after commit. A subsequent `--inspect` can report `already-applied`; `--execute` always refuses replay. Stop after the separately approved migration/readback; no push, deployment, hosted fixture creation or E1E follows automatically.

If a write fails or its commit is uncertain, stop writers and inspect durable state through the read-only path. Retain the private archive/receipt and sanitized failure classification. Never delete ledger entries, replay automatically, downgrade, schema-push, restore or clean academic data. Any recovery/restore decision needs separate authorization after target/artifact validation; prefer a separately approved isolated recovery rehearsal before considering restoration of the target. Unexpected intermediate/partial state requires investigation rather than migration adoption or repair.

## 8. Validation and limitations

- **63/63 offline guards PASS:** 11 new evaluation groups plus relevant existing 0020, 0017 and catalog guards. Covers strict CLI/profile confirmations, target/local/Production/TLS rejection, source/ledger/replay, exact routines/triggers, least privileges/exposure, backup age/binding, locked checks, one attempt, independent durable read and sanitized failures. Source/checksum drift guards do not modify migration files.
- **Isolated PostgreSQL 18.4 rehearsal PASS:** fresh owned cluster `7709837382483054460`, loopback 55451, unique task database; control-file, directory, actor, port, database OID and SQL identity independently matched. Neither approved Preview nor academic Development cluster was used. Existing safe E1CB setup/cleanup fixture was reused without running its feature suites.
- Real mid-0022 duplicate-function failure and deliberate full-suffix rollback preserved the predecessor. Successful same-Drizzle/savepoint/lock/minimum-grant execution produced 24 entries and passed independent catalog/data/ACL/sequence readback and replay refusal. Disabled triggers, missing exact-version FK, excessive runtime UPDATE and PUBLIC function exposure were rejected inside rolled-back test transactions.
- Six direct historical-table UPDATE/DELETE checks and one TRUNCATE check returned SQLSTATE 23514; temporary synthetic rows rolled back and new sequences remained unused. All six trigger bindings were also checked structurally.
- The disposable database was dropped, server stopped, data directory removed and ports freed; generated synthetic passwords were erased from its manifest. Windows denied Node's final directory removal, so native PowerShell removed only the already-stopped, marker/path-verified owned data directory before the existing cleanup completed.
- **Hosted new `--inspect` PASS**, READ ONLY, exact 0020 catalog and existing runtime prerequisites. No hosted evaluation DDL/grants or new installed-catalog acceptance occurred. DDL/canonical evaluation checks were rehearsed on PostgreSQL 18.4; the actual hosted server is 17.6. The hosted write transaction's strict post-state checks remain mandatory and fail closed on any representation/provider difference.
- **TypeScript: 428 roots, zero diagnostics. Focused ESLint: zero warnings.** Node syntax and whitespace/source-integrity checks pass. No production build or broad E1B–E1D suites repeated.

No operator safety blocker remains. Fresh private backup, reviewed current state/source, disabled-Data-API evidence and explicit execution approval are required future execution prerequisites. The same-group non-submitter fixture and actual hosted E1E remain separately pending. No E1E or publication work starts in this checkpoint.
