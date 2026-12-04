# ThesiSHS AI — Local, Preview and Production Procedures

Updated: 2026-12-04. Preview preparation is complete offline. This is an operating entry point, not authorization to connect, migrate, stage, commit, push, configure or deploy. Publication remains on hold for the owner's additional functional implementation and separate release authorization.

## Local development

Use README setup and private environment configuration. Preserve the regular local database and installed 0033 state; do not reseed/reset or rerun migrations as onboarding. No migration runs during app startup/build. Use existing focused checks for changed behavior, and keep credentials/backups outside Git.

## Protected Preview

Use the [publication playbook](THESISHS_PREVIEW_DEPLOYMENT_PLAYBOOK.md), [recorded baseline](VERCEL_PREVIEW_BASELINE.md), [RT-C runbook](RT_C_OPERATIONAL_READINESS.md) and applicable [prevention entries](PHASE10_S34B1_PREVIEW_OPERATOR.md#preview-prevention-register), retrieving affected sections only. Reuse accepted configuration evidence where unchanged; verify time-sensitive/delta facts under separate authorization.

Source preparation, database execution and publication are distinct approvals. Before compatible code is published, verify the intended Preview database is upgraded with minimum runtime grants and durable preservation evidence. A push approval never authorizes migration. Exclude old/incompatible writers through the cutover; do not restore old writers against the changed schema.

For separately approved publication, pin and review the exact commit/allowlist, check remote fast-forward ancestry, perform one authorized branch push, and observe the Git-triggered protected Preview. No force push, main merge or duplicate CLI deployment. Reconcile uncertainty before retrying. Verify/report SHA, Preview environment, Ready status, URL and protection with provenance; missing access is not PASS. Owner-led hosted acceptance is one action at a time, waiting for PASS/FAIL/BLOCKED.

## Prepared 0029-to-0033 procedure

The existing Tracker operator now accepts an explicit `--through 0033` range. Its reviewed contract binds every SQL file, snapshot and journal byte, the ordered 30-entry predecessor and expected 34-entry ledger. The historical default remains exact 0030; it intentionally refuses the expanded tree. Neither range is a generic latest-schema upgrader. Current migration source compatibility is **not a final application SHA/release pin**; future drift fails closed.

Offline, without a profile, credentials or database connection:

```powershell
node --require tsx/cjs scripts/migrate-preview-tracker.ts --prepare --through 0033
```

After the upcoming implementation, first reconcile only changed SQL/journal/snapshots, runtime grants, activation compatibility, dependencies, environment names/scopes and writer compatibility. Rerun this command and relevant delta checks. If artifacts changed, review and deliberately update the contract before proceeding; do not change a count/hash just to pass. Establish the final application commit and release allowlist separately.

The following commands are **prepared only, NOT EXECUTED**, for a separately authorized interactive operational window. Use the existing [RT-C private-file/backup recipe](RT_C_OPERATIONAL_READINESS.md#future-private-inspection-and-backup-procedure) with the same private profile, CA, libpq service/password files, PostgreSQL 18 binaries and ACL checks. Every operation must select `--through 0033`; the private directory's `owner.json` must use scope `preview-tracker-0033-backup`, the freshly prepared source hash and verified target digest. Keep all receipts outside Git.

```powershell
node --require tsx/cjs scripts/migrate-preview-tracker.ts --inspect --through 0033 --profile '<absolute-private-profile.env>'
node --require tsx/cjs scripts/backup-preview-tracker.ts --create --through 0033 --profile '<absolute-private-profile.env>' --service-file '<absolute-private-pg_service.conf>' --password-file '<absolute-private-pgpass.conf>' --ca-file '<absolute-private-ca.pem>' --directory '<absolute-private-backup-directory>' --pg-bin 'C:\Program Files\PostgreSQL\18\bin' --confirm-target '<verified-target-digest>' --confirm-source '<prepared-source-hash>' --confirm-quiet-window yes
node --require tsx/cjs scripts/migrate-preview-tracker.ts --execute --through 0033 --profile '<absolute-private-profile.env>' --confirm-target '<verified-target-digest>' --confirm-source '<prepared-source-hash>' --confirm-data-api-disabled yes --confirm-quiet-window yes --backup-evidence '<absolute-private-backup-directory>\receipt.json' --confirm-backup '<verified-archive-sha256>' --confirm-older-writers-excluded yes
```

1. Inspect the approved Preview/operator/session target with certificate/hostname verification and existing cluster/OID/runtime-role pins. Require the exact 0029 predecessor, catalog and ownership. A different or partial ledger is a stop, not an automatic new starting point.
2. Exclude all incompatible writers: immutable deployment URLs, aliases, background jobs/consumers and pooled sessions. Verify/drain them before backup; a verbal quiet-window flag alone is not proof. Keep exclusion through compatible deployment readiness. Deployment protection alone does not invalidate previously available writers.
3. Create a fresh private custom archive and receipt: all 33 predecessor application tables plus ledger, 23 application sequences plus ledger sequence, data, ownership, ACLs and six immutable/no-truncate triggers. Inventory/full decode, binary/hash checks and 15-minute state-bound receipt remain mandatory. Decode is not restoration evidence; restore execution remains NOT TESTED/separately authorized.
4. Apply only 0030-0033 plus [minimum runtime grants](DATABASE.md#runtime-privileges-for-the-upcoming-cutover) in one transaction, retaining advisory/ledger/sorted predecessor-table locks and locked baseline/backup rechecks. Verify exact source catalog, untouched predecessor rows/history/sequence state and new defaults/empty tables before commit. A SQL/grant/check failure rolls back transactional DDL/data; PostgreSQL sequence allocations can advance on an aborted attempt. Never repair/reset or replay automatically.
5. Require a fresh read-only connection's ledger/catalog/preservation match against the transaction receipt. An installed-state inspection alone reports that a committed catalog receipt is required. Any uncertain write/readback retains the quiet window and private evidence for authorized reconciliation; never rerun the 30-entry executor against 34 entries. Release only compatible code after this gate.

Offline verification covers source/ledger drift, CLI approvals, minimum grants, backup binding, preservation, reviewed Drizzle suffix/savepoint and single-attempt independent readback using doubles. It does not establish hosted SQL execution, runtime login/TLS, backup/restore or writer exclusion.

## Release preparation checklist

- [ ] Complete the owner's upcoming functional implementation and focused delta reconciliation above. Refresh actual Git/remote/pending baseline under release authorization; no final application publication SHA is established for this batch.
- [ ] Confirm the recorded Preview 0029/30-entry state on the intended target; local 0033/34-entry evidence does not establish hosted state. [DATABASE](DATABASE.md) owns the state/grant summary.
- [x] Prepare exact-source 0029→0033 support covering 0030 Tracker, 0031 announcements, 0032 revisions and 0033 archive column in the existing operators; offline preparation only. Reuse accepted essential isolated/local evidence and add only checks justified by the final delta.
- [ ] Establish separate migration execution authorization, verified target/runtime/operator identity and TLS, private backup/recovery readiness, incompatible-writer exclusion, minimum grants and independent post-apply ledger/catalog/preservation checks.
- [x] Reconcile local Tracker activation with the exact 34-entry/0033 manifest and additive schema compatibility. Development-only opt-in, exact live identity/ledger and transaction-time Main authority checks remain; default and all Vercel contexts stay disabled. Hosted activation requires separately approved policy/source changes and verified compatible release/database/privileges/writer exclusion; migration or environment flags alone cannot enable it.
- [ ] Validate the affected hosted environment names/scopes privately. Recent revisions/archive/UI/project-cookie changes add no package dependency or hosted environment variable relative to current HEAD. `THESISHS_LOCAL_TRACKER_ACTIVATION` is local-only and must not be copied to Vercel. Preserve existing Google/OTP/push/database/Storage configuration and disabled providers; the baseline inventory is historical, not current completeness evidence.
- [ ] Perform essential code/schema-dependent build/runtime checks for the approved release delta. Package manifests/lockfile are unchanged from HEAD; installed Next 16.4.6 requires Node >=20.9.0 and local checks used Node 24.18.0. Effective hosted Node/build compatibility remains a release-time check, not evidence supplied by local tests. Do not repeat all historical acceptance suites merely to populate a checklist.
- [ ] Complete scoped owner-hosted acceptance of the newly published workflows. Recent local owner results are REV-B/B.1 15/15, REV-C 11/11 and Archive 16 PASS / 0 FAIL / 1 NOT TESTED. Owner-confirmed UI polishing completion is separate from authenticated hosted acceptance; broader UI-06D hosted acceptance remains OPEN.
- [ ] Retain the nonblocking archive-dialog title/status/group-impact visual check and physical installed-mobile PWA acceptance (Preview). Cover actual keyboard/safe areas, Notes excerpt/touch selection, navigation/drafts, file selection/PDF handling and applicable notifications/theme/dialog checks. Legacy-paper manual Tracker coverage remains owner-waived / NOT TESTED; backup restore execution and broader reliability/security checks retain their recorded limits.

These are preparation requirements, not evidence of a current hosted outage. Final source/delta reconciliation and unverified hosted schema/grants/writer compatibility remain release gates before the corresponding operation; hosted activation remains separately disabled.

## Production

Production is separately authorized and stable, not automatically the capstone demonstration environment. It requires isolated PostgreSQL/private Storage, controlled data/access, target/TLS/runtime-role verification, secrets/provider configuration and scoped release acceptance. Source Google/Gmail OTP compatibility does not establish configured/accepted Production operation. No merge, provider activation or Production initialization follows Preview acceptance automatically.

## Failure and evidence discipline

Never automatically retry an uncertain mutation. Keep private receipts and reconcile durable state. An unavailable inspection channel gets one bounded attempt/fallback, not repeated tooling repair or protection bypass. Distinguish source/mock, isolated PostgreSQL, owner-local, hosted and physical-device evidence. Keep unresolved checks NOT TESTED; historical Windows/Android installation passes do not close current mobile/PWA obligations.
