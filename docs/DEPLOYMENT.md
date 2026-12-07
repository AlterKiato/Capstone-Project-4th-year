# ThesiSHS AI — Local, Preview and Production Procedures

Updated: 2026-12-07. PR4 tooling preparation through 0037 and PR5 isolated PostgreSQL verification are complete within their recorded limits; hosted execution remains NOT TESTED. This is an operating entry point, not authorization to connect, migrate, stage, commit, push, configure or deploy. Publication remains on hold for the owner's additional functional implementation and separate release authorization.

## Local development

Use README setup and private environment configuration. Preserve the regular local database and its verified installed 0037 / 38-entry state; do not reseed/reset or rerun migrations as onboarding. No migration runs during app startup/build. Use existing focused checks for changed behavior, and keep credentials/backups outside Git.

## Protected Preview

Use the [publication playbook](THESISHS_PREVIEW_DEPLOYMENT_PLAYBOOK.md), [recorded baseline](VERCEL_PREVIEW_BASELINE.md), [RT-C runbook](RT_C_OPERATIONAL_READINESS.md) and applicable [prevention entries](PHASE10_S34B1_PREVIEW_OPERATOR.md#preview-prevention-register), retrieving affected sections only. Reuse accepted configuration evidence where unchanged; verify time-sensitive/delta facts under separate authorization.

Source preparation, database execution and publication are distinct approvals. Before compatible code is published, verify the intended Preview database is upgraded with minimum runtime grants and durable preservation evidence. A push approval never authorizes migration. Exclude old/incompatible writers through the cutover; do not restore old writers against the changed schema.

For separately approved publication, pin and review the exact commit/allowlist, check remote fast-forward ancestry, perform one authorized branch push, and observe the Git-triggered protected Preview. No force push, main merge or duplicate CLI deployment. Reconcile uncertainty before retrying. Verify/report SHA, Preview environment, Ready status, URL and protection with provenance; missing access is not PASS. Owner-led hosted acceptance is one action at a time, waiting for PASS/FAIL/BLOCKED.

<a id="prepared-0029-to-0033-procedure"></a>

## Prepared 0029-to-0037 procedure

PR4 (2026-12-07): explicit `--through 0037` binds all 38 SQL/snapshot/journal entries and supports only the exact 0029/30 predecessor to 0037/38. Source digest: `f6b22539e2d08edbc5043c591c7a21b7422ff49d4070020109aac18d67f246c9`. Historical default 0030 and explicit 0033 contracts/pins remain unchanged and refuse the expanded current tree. No generic latest-schema or partial-ledger upgrade is introduced. This is not a final application release pin, hosted-state evidence or permission to execute. PR5 essential isolated preservation, rollback/concurrency and actual recovery evidence is recorded in CURRENT/DATABASE; PR6 still requires separately authorized fresh hosted preflight and execution.

Offline, without a profile, credentials or database connection:

```powershell
node --require tsx/cjs scripts/migrate-preview-tracker.ts --prepare --through 0037
```

Before separately authorized execution, reconcile only changed SQL/journal/snapshots, runtime grants, activation compatibility, dependencies, environment names/scopes and writer compatibility. Rerun this command and relevant delta checks. If artifacts changed, review and deliberately update the contract before proceeding; do not change a count/hash just to pass. Establish the final application commit and release allowlist separately.

The following commands are **prepared only, NOT EXECUTED**, for a separately authorized interactive operational window. Use the existing [RT-C private-file/backup recipe](RT_C_OPERATIONAL_READINESS.md#future-private-inspection-and-backup-procedure) with the same private profile, CA, libpq service/password files, PostgreSQL 18 binaries and ACL checks. Every operation must select `--through 0037`; the private directory's `owner.json` must use scope `preview-tracker-0037-backup`, the freshly prepared source hash and verified target digest. Keep all receipts outside Git.

```powershell
node --require tsx/cjs scripts/migrate-preview-tracker.ts --inspect --through 0037 --profile '<absolute-private-profile.env>'
node --require tsx/cjs scripts/backup-preview-tracker.ts --create --through 0037 --profile '<absolute-private-profile.env>' --service-file '<absolute-private-pg_service.conf>' --password-file '<absolute-private-pgpass.conf>' --ca-file '<absolute-private-ca.pem>' --directory '<absolute-private-backup-directory>' --pg-bin 'C:\Program Files\PostgreSQL\18\bin' --confirm-target '<verified-target-digest>' --confirm-source '<prepared-source-hash>' --confirm-quiet-window yes
node --require tsx/cjs scripts/migrate-preview-tracker.ts --execute --through 0037 --profile '<absolute-private-profile.env>' --confirm-target '<verified-target-digest>' --confirm-source '<prepared-source-hash>' --confirm-data-api-disabled yes --confirm-quiet-window yes --backup-evidence '<absolute-private-backup-directory>\receipt.json' --confirm-backup '<verified-archive-sha256>' --confirm-older-writers-excluded yes
```

1. Inspect the approved Preview/operator/session target with certificate/hostname verification and existing cluster/OID/runtime-role pins. Require the exact 0029 predecessor, catalog and ownership. A different or partial ledger is a stop, not an automatic new starting point.
2. Exclude all incompatible writers: immutable deployment URLs, aliases, background jobs/consumers and pooled sessions. Verify/drain them before backup; a verbal quiet-window flag alone is not proof. Keep exclusion through compatible deployment readiness. Deployment protection alone does not invalidate previously available writers.
3. Create a fresh private custom archive and receipt: all 33 predecessor application tables plus ledger, 23 application sequences plus ledger sequence, data, ownership, ACLs and six immutable/no-truncate triggers. Inventory/full decode, binary/hash checks and 15-minute state-bound receipt remain mandatory. Decode is not restoration evidence; restore execution remains NOT TESTED/separately authorized.
4. Apply only 0030-0037 plus [minimum runtime grants](DATABASE.md#runtime-privileges-for-the-upcoming-cutover) in one transaction, retaining advisory/ledger/sorted predecessor-table locks and locked baseline/backup rechecks. Verify exact source catalog and the dedicated [0037 preservation contract](DATABASE.md#exact-0037-preservation-contract-pr4-2026-12-07): only eligible retirement changes, exact repository document backfill, untouched remaining rows/history/sequences and empty new tables. Validate all eight routine bodies/security properties and 24 trigger definitions before commit. A SQL/grant/check failure rolls back transactional DDL/data; PostgreSQL sequence allocations can advance on an aborted attempt. Never repair/reset or replay automatically.
5. Require a fresh read-only connection's ledger/catalog/preservation match against the transaction receipt. An installed-state inspection alone reports that a committed catalog receipt is required. Any uncertain write/readback retains the quiet window and private evidence for authorized reconciliation; never rerun the 30-entry executor against 38 entries. After independent readback, publish only the pinned compatible application using one separately authorized normal branch push and protected Git-triggered Preview. Verify the complete production build, including page-data collection, with legitimate Preview-scoped secrets/configuration; local bundling/TypeScript success is not a complete build PASS. Check Ready/SHA/environment/protection, then bounded owner-hosted acceptance.

Offline verification covers source/ledger drift, CLI approvals, minimum grants, backup binding, preservation, reviewed Drizzle suffix/savepoint and single-attempt independent readback using doubles. It does not establish hosted SQL execution, runtime login/TLS, backup/restore or writer exclusion.

## PR5 evidence and minimum PR6 gate (2026-12-07)

Isolated native PostgreSQL verification now covers the exact 0029/30-to-0037/38 SQL, strict retirement/catalog/data/sequence checks, minimum new-schema grants, independent readback, seven observed concurrent lock schedules, atomic bulk rollback, corrected nested notification preservation and actual private backup restoration. [CURRENT](CURRENT.md#current-assignment-and-next-action) owns run provenance; [DATABASE](DATABASE.md#pr5-isolated-execution-and-recovery-evidence-2026-12-07) owns limitations. Initial fixture/type/CHECK-round-trip verification issues were reconciled without changing application logic, migration SQL or integrity guards; completed concurrency checks were reused during focused recovery.

PR6 still needs owner authorization and fresh Preview identity/ledger preflight (documented 0029/30 is not current evidence), strict TLS and runtime/operator configuration, reviewed source/grants and a private state-bound backup, proven incompatible-writer exclusion, one approved migration/grant execution with independent durable readback, and compatible protected publication. Complete the production build with legitimate Preview-scoped configuration and verify SHA/Ready/environment/protection before bounded hosted owner checks. No automatic push/migration/activation follows PR5. Hosted authorization/private Storage, Tracker queries, physical PWA and PR7 5/15/30/40-user checks remain separate. Historical sequence failure remains recorded; never reset or replay an uncertain write automatically.

## Release preparation checklist

- [x] Complete PR5 essential isolated preservation/concurrency/recovery verification; retain the hosted release delta gates above. Refresh actual Git/remote/pending baseline under release authorization; no final application publication SHA is established for this batch.
- [ ] Freshly verify whether the documented Preview 0029/30 predecessor still holds; regular-local 0037/38 evidence does not establish hosted state. Refuse a partial/different ledger; never replay against an installed final ledger. [DATABASE](DATABASE.md) owns the state/grant summary.
- [x] Prepare exact-source 0029-to-0037 support in existing operators, retaining historical 0030/0033 contracts; offline preparation only. Reuse accepted evidence and verify only the release delta.
- [ ] Establish separate migration execution authorization, verified target/runtime/operator identity and TLS, private backup/recovery readiness, incompatible-writer exclusion, minimum grants and independent post-apply ledger/catalog/preservation checks.
- [x] Reconcile local Tracker activation with the exact 38-entry/0037 manifest and additive schema compatibility. Development-only opt-in, exact live identity/ledger and transaction-time Main authority checks remain; default and all Vercel contexts stay disabled. Hosted activation requires separately approved policy/source changes and verified compatible release/database/privileges/writer exclusion; migration or environment flags alone cannot enable it.
- [ ] Validate the affected hosted environment names/scopes privately. Recent revisions/archive/UI/project-cookie changes add no package dependency or hosted environment variable relative to current HEAD. `THESISHS_LOCAL_TRACKER_ACTIVATION` is local-only and must not be copied to Vercel. Preserve existing Google/OTP/push/database/Storage configuration and disabled providers; the baseline inventory is historical, not current completeness evidence.
- [ ] Perform essential code/schema-dependent build/runtime checks for the approved release delta. Package manifests/lockfile are unchanged from HEAD; installed Next 16.4.6 requires Node >=20.9.0 and local checks used Node 24.18.0. Effective hosted Node/build compatibility remains a release-time check, not evidence supplied by local tests. Do not repeat all historical acceptance suites merely to populate a checklist.
- [ ] Complete scoped owner-hosted acceptance of the newly published workflows. Recent local owner results are REV-B/B.1 15/15, REV-C 11/11 and Archive 16 PASS / 0 FAIL / 1 NOT TESTED. Owner-confirmed UI polishing completion is separate from authenticated hosted acceptance; broader UI-06D hosted acceptance remains OPEN.
- [ ] Retain the nonblocking archive-dialog title/status/group-impact visual check and physical installed-mobile PWA acceptance (Preview). Cover actual keyboard/safe areas, Notes excerpt/touch selection, navigation/drafts, file selection/PDF handling and applicable notifications/theme/dialog checks. Legacy-paper manual Tracker coverage remains owner-waived / NOT TESTED; backup restore execution and broader reliability/security checks retain their recorded limits.

These are preparation requirements, not evidence of a current hosted outage. Final source/delta reconciliation and unverified hosted schema/grants/writer compatibility remain release gates before the corresponding operation; hosted activation remains separately disabled.

## Production

Production is separately authorized and stable, not automatically the capstone demonstration environment. It requires isolated PostgreSQL/private Storage, controlled data/access, target/TLS/runtime-role verification, secrets/provider configuration and scoped release acceptance. Source Google/Gmail OTP compatibility does not establish configured/accepted Production operation. No merge, provider activation or Production initialization follows Preview acceptance automatically.

## Failure and evidence discipline

Never automatically retry an uncertain mutation. Keep private receipts and reconcile durable state. An unavailable inspection channel gets one bounded attempt/fallback, not repeated tooling repair or protection bypass. Distinguish source/mock, isolated PostgreSQL, owner-local, hosted and physical-device evidence. Keep unresolved checks NOT TESTED; historical Windows/Android installation passes do not close current mobile/PWA obligations.


## Historical AC-A.3 source delta (2026-12-05; tooling superseded by PR4 above)

Regular-local migration 0035 is installed with 36 ledger entries. It adds final clearance, one-way evidence invalidation and exact repository document binding/publication guards; [DATABASE](DATABASE.md#ac-a3-additive-migration-0035-2026-12-05) owns SQL/manifest pins, backup/preservation evidence and runtime grants. The reviewed `--through 0033` preparation remains unchanged and correctly refuses the expanded source. Before any hosted release, separately reconcile 0034/0035 source/snapshot/journal pins, hosted identity/TLS/backup/writer exclusion, exact runtime grants (including clearance invalidation for evidence writers and repository binding), migration verification and application publication. No hosted state was inspected or modified, no prepared pin was widened, no deployment occurred. No AC-B implementation follows automatically.


## RAE-01 release delta (2026-12-05)

Preview remains ON HOLD. Source and independently verified regular-local database are at 0036 / 37 entries after direct owner authorization, private validated backup and 9 rollback-only PostgreSQL verification groups. No hosted state was inspected. Before any separately authorized release, reconcile 0034?0036 SQL/snapshots/journal, exact source/activation/operator pins, RA runtime grants in [DATABASE](DATABASE.md), backup and preservation checks, and exclusion of old delegation writers. 0036 closes outstanding delegation assignments and reconciles disposable message readers; new application code retires all corresponding access and expects the additive RA tables. Treat schema, retirement and compatible source as one coordinated release boundary. Do not publish the new code against a pre-0036 database or re-enable old delegation writers after installation. No new dependency or environment variable is introduced; local activation remains development-only/default-off, and no RAE-02 authority is activated. Regular-local installation/readback and focused PostgreSQL verification passed; owner UI, hosted least-privilege and physical-device acceptance remain NOT TESTED. [CURRENT](CURRENT.md) owns the local evidence and owner acceptance step.


## RAE-02 unpublished source delta (2026-12-05)

Preview remains ON HOLD; installed regular-local ledger remains 0036 / 37. RAE-02 adds scoped RA review/Tracker/communication at application level without migrations, dependencies, environment variables or provider activation. Before any separately authorized publication, review current RA row-lock, existing writer/clearance-invalidation and reader-state privileges with the unchanged 0034?0036 release delta above. Prior RAE-01 active assignments may need assignment-time reader cursors; the application safely reconstructs missing RA cursors under live authority, while future assignment/revocation reconciles them transactionally. Local PostgreSQL success does not establish hosted privilege, owner UI, Storage capability or physical-device acceptance. No hosted inspection/change or publication occurred; RAE-03 remains separately authorized.

## RAE-03 source versus installation gate (2026-12-05)

Source is 0037 / 38 entries; regular local installation remains last verified 0036 / 37. The group-announcement paths require 0037 and must not be accepted as operational before its separately authorized installation and focused verification. The owner assignment explicitly requires direct approval before installing this migration. No connection, backup or database verification was performed in this source-only phase. Reuse the [database procedure](DATABASE.md#rae-03-pending-group-audience-migration-2026-12-05); retain exact target, backup, manifest, transactional/preservation and incompatible-writer gates. Reconcile the local Tracker activation's exact 0036/37 ledger pin only with actual verified installation evidence. Hosted operators remain pinned to their prior reviewed scope and reject expanded source. Preview remains ON HOLD; no hosted execution, publication or RAE Closure is authorized by this checkpoint.

### RAE-03 local installation outcome (2026-12-05)

The pending gate above was satisfied by explicit owner authorization. Regular-local migration/ledger now verifies **0037 / 38 entries** with validated private backup and independent migration preservation readback. Six rollback-only functional groups passed; strict final preservation failed on `notifications_id_seq` allocation (261 -> 300), with all business data/catalog/permissions/other sequences independently confirmed unchanged. Work stopped without repairs or further mutations; [CURRENT](CURRENT.md#rae-03-authorized-installation-and-verification-exception-2026-12-05) owns the exception. No owner acceptance preparation or RAE Closure occurred. Local Tracker activation remains at its old exact 0036/37 pin and therefore fails closed; no source pin or hosted operator was widened. Preview stays ON HOLD.

### RAE-03.1 operational reconciliation (2026-12-05)

The old local Tracker-pin refusal described above is superseded: the guard now matches the independently verified **0037/38** source/installed manifest exactly (`e2010d03e6b8526290407fee72e3927cbe7e982125cf627c984fb6910c3868af`). Default-off/local identity/development opt-in/full-manifest and unauthorized-environment refusal remain; no activation or environment change occurred. Hosted operator pins were not changed; Preview remains ON HOLD.

The original rollback preservation FAIL is retained as an explained notification sequence allocation gap (261 -> 300), without reset or repair. The nested-savepoint test adapter is corrected and offline-tested; full strict comparisons remain. Read-only local confirmation observed sequence 300. No completed PostgreSQL functional group was rerun and no database mutation, migration replay or restoration occurred. Corrected harness PostgreSQL execution remains NOT TESTED. [CURRENT](CURRENT.md#rae-031-verification-exception-and-tracker-guard-reconciliation-2026-12-05) owns disposition/results; stop before owner acceptance preparation or RAE Closure.

### Research Adviser Expansion locally closed (2026-12-05)

Owner reports all eight RAE local acceptance outcomes PASS, no outstanding defects. Current source/last verified local migration is **0037 / 38 entries**; the exact local Tracker guard is reconciled and remains default-off/explicit-opt-in with unchanged environment/authority restrictions. No Tracker activation, environment change or database/hosted inspection occurred in this documentation closure. Preview remains **ON HOLD**; hosted operators/readiness, effective runtime privileges, real RA Storage capabilities where unexercised, restoration and physical PWA acceptance are not certified by local closure. The original strict sequence-preservation FAIL and corrected-harness/bulk atomic rollback PostgreSQL NOT TESTED results remain. Preserve AC/RAE fixtures until separate cleanup approval. [CURRENT](CURRENT.md#rae-owner-reported-local-acceptance-and-closure-2026-12-05) owns the results; no publication or next assignment is authorized automatically.
