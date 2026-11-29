# WP4-G consolidated local closure and checkpoint preparation

**Current-status overlay — 2026-11-29:** G was committed in `846da195c627ed02873e73ea27a8fe20ae806393`. The [WP4-F consolidated closure](WP4_CONSOLIDATED_CLOSURE.md) now owns broader reconciliation, accepted H status and Preview readiness. The not-started/deferred-reconciliation/proposed-commit statements below describe this document's earlier G checkpoint, not present status. Detailed G contracts/evidence remain unchanged; no prior acceptance is reopened.

Date: 2026-11-29. **WP4-G.1–G.8.1 CLOSED / PASS for the owner-accepted local scope.** This document reconciles accepted work and proposes a Git inventory; it does not create a commit or establish hosted/Production acceptance. **WP4-H has not started.** Broader README, architecture, Master Context, Source of Truth and development-sequence reconciliation remains deferred to WP4-F.

## Checkpoint and evidence classes

- Verified branch: `feature/development`; HEAD: `24884787963fb9fad25498ef735b7d1c3883ecfe`; index empty. WP4-A–E were already accepted and committed at that checkpoint.
- The current owner request records G.1–G.8.1 as completed and accepted. G.5 role-specific UI, G.6 functional/visual workflows, G.8 cross-role polish and G.8.1 alignment acceptance are **owner-reported**, not independently repeated by Codex in this reconciliation.
- Source/SQL-shape and mocked tests are offline evidence. G.4A and G.7 are separately recorded **actual local disposable PostgreSQL runtime** evidence. Neither evidence class establishes hosted compatibility or physical-device acceptance.
- This task changes only this closure, `DESIGN.md`, `docs/UI_UX_IMPLEMENTATION_GUIDELINES.md` and `docs/WP4_G6A_BULK_IMPORT_BACKEND_HANDOFF.md`. Application, test, migration and configuration files are preserved.

## Academic foundation and migration 0029

The Grade 12 academic catalog is independent of research groups: normalized school year, strand and section labels, active/inactive state and stable record IDs. School years must be consecutive four-digit `YYYY-YYYY` values. Strand/section labels normalize the existing Unicode/ASCII whitespace set and retain 1–50 characters. The unique index covers school year and PostgreSQL-lowercased strand/section, including inactive records; duplicate inactive records cannot be recreated as new active sections.

Migration `db/migrations/0029_academic_sections.sql` adds `academic_sections`, nullable `users.academic_section_id`, its restricted-deletion FK/index and Student-only affiliation check. The migration snapshot changes only the new academic table and existing users table; its parent matches snapshot 0028, and the journal appends entry 0029. **Local application is recorded PASS**, ledger 29 → 30, in `test-results/wp4g3b-local/completion.json`. That receipt records preservation of 32 existing tables, constraint verification, synthetic cleanup and no role/grant changes. This reconciliation reads that evidence; it does not reconnect to a database or reapply migrations. Hosted application/grants remain unverified.

Academic section management belongs to active Admin accounts. Admin can create, genuinely correct labels with a required reason, deactivate/reactivate, and assign/replace/clear an existing Student's affiliation. Referenced sections cannot change school year: create a new catalog record for a new cohort. Deactivation retains references and prevents new assignments; there is no deletion/reactivation shortcut during import.

An active eligible Student may choose an initial affiliation only while unassigned, using their server-resolved account and existing active options. They cannot overwrite or clear an established selection; an Admin correction/clearing is separate. After clearing, initial self-selection is available again. Leaving the Student role clears affiliation with audit attribution; unrelated account-status changes preserve it. Informational affiliation is neither enrollment verification nor institutional confirmation, and grants no research-group membership, task/PDF capability, Adviser ownership or academic decision authority. Institutional confirmation, Main/Co-Adviser permissions, historical research records and existing Student verification gates remain independent.

## G.4 technical verification

The focused foundation test source is `tests/wp4g-academic-foundation.unit.cjs`; it covers validation, account/section locking, authority rechecks, assignment/deactivation, correction evidence, audit failure propagation, role transitions and the additive migration. Its doubles are not runtime PostgreSQL proof. Prior scoped Admin static/source checks and lint/TypeScript evidence are recorded in `test-results/wp4g3c1/completion.json`, with browser/transaction limitations stated there.

G.4A's 15 scenario groups passed using real services and JWT/session resolution against an isolated database on the existing disposable cluster. `test-results/wp4g4a/verification-summary.json` and `test-results/wp4g4a/completion.json` cover active/current-role guards, initial selection versus Admin assignment, referenced-cohort protection, inactive references, role transitions, independent institutional/research access, competing selections, both assignment/deactivation orderings and mutation/audit rollback. Activity Log history/export projections attribute actors while withholding free-text correction evidence; rendering suites were not repeated. Recorded PostgreSQL lock waits establish concurrency, rather than Promise scheduling alone.

That checkpoint removed its database, restored the stopped cluster, and verified regular-development preservation using identity, the 30-entry ledger, 33 table counts/digests and sequences. Its recorded external Student presentation change is historical, not an unapproved edit by this reconciliation. The existing verification role's **superuser/least-privilege limitation remains NOT VERIFIED**; passing these scenarios does not prove hosted runtime grants.

## G.5 owner-accepted role-specific UI

- Admin User Management: User Accounts/Academic Sections view tabs; searchable account table and compact layouts; role/status/verification and academic summaries; expandable filters and pagination; Manage Account sections for Account, applicable Academic and Verification workflows. Preserve self-management restrictions, explicit confirmations and uncertain-write recovery.
- Academic section administration: manual create, correction reason and active-state controls; School Year digit formatting with consecutive-year feedback; existing active/inactive directory and no automatic institution-specific catalog seeding.
- Student Settings: dependent year → strand → section selection while unassigned; established/inactive affiliation remains visible with Admin-correction guidance. Account identity, connected Google state/password visibility, role-specific verification/notifications, theme, sidebar preference, installation guidance, About and sign-out retain existing contracts.
- Main Adviser Research Groups: searchable/filterable responsive directory, expandable projects, one management modal with Leadership/Members/Permissions tabs, and an eligible-Student picker with academic context. Existing authority and leader/delegation semantics remain server-enforced; no automatic academic-to-research assignment is introduced.

These UI completions are owner-reported acceptance from the current checkpoint. Exact reusable paths, local media-query thresholds and interaction conventions are in [the shared implementation guidelines](UI_UX_IMPLEMENTATION_GUIDELINES.md); this document does not invent per-role acceptance counts.

## G.6 Bulk Import and Excel compatibility

Backend and frontend integration are complete: Admin-only blank template download, browser-held file, read-only preview, explicit confirmation and actual committed results. Existing ExcelJS and academic validation are reused. The template requires one visible `Academic Sections` sheet, exact ordered `School Year`, `Strand`, `Section` headers and no extra nonempty columns; maximum file size is 1,048,576 bytes and maximum nonblank data rows is 200. Formulas/cached formulas and unsupported cell types remain invalid. ZIP inflation, entry/CRC/path checks, XML event/depth/dimension/cell/shared-string bounds and unsupported-content controls remain enforced.

Existing active/inactive and within-file duplicates are skipped; the first valid new occurrence is retained. Any invalid data row prevents confirmation. The signed 15-minute preview receipt binds the exact uploaded bytes to the Admin, and confirmation reparses/revalidates, rechecks current duplicates and uses the normalized database uniqueness constraint with `ON CONFLICT DO NOTHING RETURNING id`. Each successful inserted section receives the existing attributable creation audit in the same transaction. There is no permanent upload storage, new import-history table, dependency or Bulk Import migration.

G.6C.2A reproduced the owner-workbook rejection before headers: Excel's DEFLATE compression hints (`0x0006`) and local `0xA220` growth-hint padding were outside the original ZIP allowlist. The correction permits only supported compression-hint/UTF-8 bits and validated growth-hint padding; encryption, descriptors, unsupported extras and unsafe content remain rejected. Actual Excel-saved fixtures then reached validation; an invalid `2026-2028` year remained invalid. Changing/saving bytes still requires a fresh preview/token. Error text distinguishes archive/XML, worksheet, headers, extra columns, content and resource failures without changing response types or failure `kind` values.

Evidence is distinct: **26/26 focused offline tests PASS** after correction, with recorded targeted lint/TypeScript/whitespace checks; **5/5 visual owner acceptance** (G.6C.1); **12/12 functional owner acceptance** (G.6C), including **four sections imported and one duplicate skipped**. The owner result is not inferred from the offline preview's mocked repository counts. The prior exact pre-edit populated snapshot was unavailable; no owner workbook is included in the proposed commit. The [Bulk Import handoff](WP4_G6A_BULK_IMPORT_BACKEND_HANDOFF.md) retains exact operations, input/result types, examples and recovery semantics.

## G.7 actual PostgreSQL integrity verification

Ignored evidence: `test-results/wp4g7/results.json`, `test-results/wp4g7/cleanup.json`, `test-results/wp4g7/target.json`, `test-results/wp4g7/migration-ledger.json`, and before/after Git receipts. Tested target was `127.0.0.1:55439`, role `r2_disposable`, cluster `7706835794155776020`, fresh database `wp4g7_efab290baa2442c69eaf261fe64606e8` (OID `35424`), with all 30 existing migrations replayed. Real import/manual services and JWT/session resolution ran through receipt-verified application connections. Synthetic request cookies and test-process transaction holds did not replace the PostgreSQL queries or commits.

| Scenario | Actual runtime evidence | Result |
| --- | --- | --- |
| G.7-01 rollback/audit atomicity | A disposable audit trigger failed after 2 section inserts and 1 earlier creation audit existed in the transaction. A nontransactional sequence confirmed the fault point. **0 new sections and 0 corresponding creation audits persisted**; table counts/digests matched the baseline. Safe uncertain-write response returned. | PASS |
| G.7-02 overlapping imports | Both previews had 2 ready/3 duplicates. Confirmations returned **2 inserted/3 duplicates** and **0 inserted/5 duplicates**. Exactly **2 new sections and 2 creation audits** persisted; existing active/inactive rows stayed unchanged. | PASS |
| G.7-03 manual versus import | Manual-first and import-first each persisted **1 section and 1 creation audit**, attributed to the successful actor. Import counts were respectively **0 inserted/1 duplicate** and **1 inserted/0 duplicates**. Losing manual creation returned its existing safe failure contract. | PASS |

All races recorded actual `transactionid` lock waits on competing academic-section inserts. No application defect was found. Final disposable counts were 2 synthetic Admins, 6 sections (including 2 original fixtures) and 7 activity records (including original creation/deactivation events). Cleanup closed all owned clients, dropped only the new database, preserved pre-existing database identities and global roles/memberships, and restored the cluster to stopped. **The regular development database at port 5432 was not accessed during G.7.** No application source changed; the tested backend hashes still match the current files at reconciliation.

## G.8 cross-role polish and G.8.1 alignment

Owner-accepted G.8 spans Admin, Main Adviser, Co-Adviser and Student presentation: compact named row/utility icons, lightweight destination links with decorative arrows, descriptive workflow/consequential controls, messaging/history scrollbar treatment, and Student overview/action alignment. Small diffs retain existing handlers, routes, guards and workflow capabilities. In particular, `group-members.tsx` and `student-task-board.tsx` only add an `aria-hidden` arrow to existing My Group links; they are in-scope presentation changes.

`navigation-icon.tsx` and `dashboard-navigation.ts` extend the same icon map/name union rather than installing an icon library. G.8.1's `app/globals.css` `.action-with-icon` utility explicitly sets inline-flex row alignment, centered content/items, a `0.4375rem` gap and nonflexing direct SVGs. Local `.feedbackActions` groups Feedback/Evaluation controls. The Student overview uses stretched grid alignment. These are owner-accepted local presentation corrections, not new backend behavior or a new design system. No new independent browser/accessibility/device execution occurred in this reconciliation.

## Settings test review (GC-02)

**Recommend inclusion of both Settings test changes**, without editing or executing them here. Unit changes supply the page's existing `searchParams` contract and scoped academic/Google/router doubles, strengthen missing-name expectations, assert Student-only unassigned presentation and retained inactive affiliation, and preserve prior invalid/stale/inactive/missing-account, safe failure, login redirect and logout pending/success/failure assertions. The Google stub returns no connection state, so this unit path is not Google workflow verification.

The browser diff replaces the obsolete blanket no-input/no-select assertion with accepted Settings controls and adds sidebar preference restoration, dependent academic choices, password visibility, installation guidance and responsive-column checks. Existing anonymous denial, four-role loop, validated email, theme persistence/system/keyboard, navigation, logout, contrast and overflow assertions remain. No backend mutation is submitted by the new interactions.

**Coverage cautions, not new execution evidence:** new sidebar/academic/password/installation checks are conditional on locator presence, so they can skip a missing expected control; the final success label is broader than guaranteed execution. The column assertion uses `width > 640` but currently samples only 360/1280; the actual outer-grid breakpoint is 1200, so it must not be generalized to intermediate widths. Unit doubles and these conditional browser checks do not replace owner acceptance or authentication/Google integration coverage. No unrelated test edits or deliberate removal of a still-valid core behavioral assertion was found. Future coverage tightening is separately scoped; no test changes were authorized here.

## Deferred limitations and future boundaries

- WP5 reliability/demo preparation and WP6 hosted compatibility, migration/runtime grants and least privilege remain separately scoped. Disposable superuser evidence is not least-privilege acceptance. Existing hosted Google callback/provider, real email delivery and PDF/XLSX packaging/font/authenticated-download limitations and the optional export explanatory UI note remain deferred.
- Local Excel parsing and owner workflows do not establish deployed Server Action transport/configuration, hosted database behavior, all spreadsheet-editor packaging variants, physical-device/installed-PWA or screen-reader behavior. No hosted deployment or complete Production verification is claimed.
- Existing deferred hosted authorization/Storage isolation/capability expiry and other recorded security gates are preserved. Supabase Data API remains disabled; live AI/provider use and Production operations retain their existing separate gates.
- README, architecture, Master Context, Source of Truth and development-sequence reconciliation is deferred to WP4-F. WP4-H needs separate implementation authorization. Copilot review/credits are not invoked by this preparation.

## Exact proposed commit inventory (GC-01 / GC-06)

The inventory below classifies all 78 incoming pending paths plus the two newly pending documentation paths (`DESIGN.md` and this closure): **80 proposed paths**, with no staging performed. Categories are primary dispositions; some shared files support more than one accepted UI checkpoint. No pending path is classified as unrelated or uncertain. The Settings coverage cautions above remain explicit.

### Academic foundation and migration (14)

- `db/migrations/0029_academic_sections.sql`
- `db/migrations/meta/0029_snapshot.json`
- `db/migrations/meta/_journal.json`
- `db/schema/academic-section.ts`
- `db/schema/index.ts`
- `db/schema/users.ts`
- `lib/actions/academic-section.actions.ts`
- `lib/repositories/academic-section.repository.ts`
- `lib/repositories/adviser-groups.repository.ts`
- `lib/repositories/user.repository.ts`
- `lib/services/academic-section.service.ts`
- `lib/services/user.service.ts`
- `lib/validations/academic-section.ts`
- `lib/validations/admin-activity.ts`

### Administrator, Student and Adviser UI refinements (15)

- `app/dashboard/admin/users/page.tsx`
- `app/dashboard/settings/page.tsx`
- `app/dashboard/settings/settings.module.css`
- `components/auth/google-controls.module.css`
- `components/auth/google-controls.tsx`
- `components/dashboard/admin-academic-sections.tsx`
- `components/dashboard/admin-user-management.tsx`
- `components/dashboard/admin-users.module.css`
- `components/dashboard/admin-users.tsx`
- `components/dashboard/adviser-groups.module.css`
- `components/dashboard/adviser-groups.tsx`
- `components/dashboard/sidebar-preferences.module.css`
- `components/dashboard/student-academic-information.module.css`
- `components/dashboard/student-academic-information.tsx`
- `components/theme-preferences.module.css`

### Academic Section Bulk Import (7)

- `app/api/admin/academic-sections/template/route.ts`
- `components/dashboard/academic-section-bulk-import.module.css`
- `components/dashboard/academic-section-bulk-import.tsx`
- `lib/academic-section-import/types.ts`
- `lib/academic-section-import/workbook.ts`
- `lib/actions/academic-section-import.actions.ts`
- `lib/services/academic-section-import.service.ts`

### Cross-role action and icon refinements (36)

- `app/dashboard/admin/page.tsx`
- `app/dashboard/admin/repository/RepositoryManagement.tsx`
- `app/dashboard/adviser/page.tsx`
- `app/dashboard/adviser/reports/page.tsx`
- `app/dashboard/repository/page.tsx`
- `app/dashboard/student/page.tsx`
- `app/dashboard/student/submissions/DownloadSubmissionButton.tsx`
- `app/globals.css`
- `components/dashboard/admin-overview.tsx`
- `components/dashboard/admin-report-controls.tsx`
- `components/dashboard/adviser-research-assistant.tsx`
- `components/dashboard/adviser-submissions.tsx`
- `components/dashboard/co-adviser-evaluation.tsx`
- `components/dashboard/co-adviser-groups.tsx`
- `components/dashboard/co-adviser-overview.tsx`
- `components/dashboard/co-adviser-review.tsx`
- `components/dashboard/co-adviser-workspace.tsx`
- `components/dashboard/evaluation-template-manager.tsx`
- `components/dashboard/evaluation-workspace.tsx`
- `components/dashboard/group-members.tsx`
- `components/dashboard/group-workspace-widget.tsx`
- `components/dashboard/main-delegation-panel.tsx`
- `components/dashboard/messaging/messaging-shortcut.tsx`
- `components/dashboard/messaging/messaging-workspace.tsx`
- `components/dashboard/messaging/messaging.module.css`
- `components/dashboard/navigation-icon.tsx`
- `components/dashboard/period-activity-controls.tsx`
- `components/dashboard/research-progress-widget.tsx`
- `components/dashboard/revision-widget.tsx`
- `components/dashboard/student-progress-widgets.module.css`
- `components/dashboard/student-progress-widgets.tsx`
- `components/dashboard/student-research.tsx`
- `components/dashboard/student-task-board.tsx`
- `components/dashboard/student-ui.module.css`
- `components/dashboard/submission-evaluation.tsx`
- `lib/constants/dashboard-navigation.ts`

### Relevant regression tests (4)

- `tests/phase974-settings.browser.cjs`
- `tests/phase974-settings.unit.cjs`
- `tests/wp4g-academic-foundation.unit.cjs`
- `tests/wp4g-academic-import.unit.cjs`

### Scoped documentation (4)

- `DESIGN.md`
- `docs/UI_UX_IMPLEMENTATION_GUIDELINES.md`
- `docs/WP4_G6A_BULK_IMPORT_BACKEND_HANDOFF.md`
- `docs/WP4_G_CONSOLIDATED_CLOSURE.md`

## Exclusions and Git handoff

No temporary artifact appears among the 80 proposed paths. Keep ignored `test-results/` harnesses/evidence (including `wp4g3b-local/`, `wp4g3c1/`, `wp4g4a/`, `wp4g7/` and prior disposable cluster files), synthetic/owner Excel files, database backups, secrets and local environment files out of the commit. Existing ignored/excluded Skills and local assets retain their current disposition. Do not add them with force or change `.gitignore`/`.git/info/exclude`. No pending source file is proposed for deletion, rollback or silent omission.

Only Git/diff inspection, documentation consistency review, scoped whitespace checks and preservation checks are performed in this task. Previously recorded verification is reused for unchanged code; no lint, TypeScript, build, browser/regression suite or database operation is rerun. Application/test/migration hashes, protected documents outside the four-file allowlist, local exclusions, HEAD and index must remain unchanged.

Preparation verification: **PASS** exact 80-path inventory match against current Git status; **PASS** local documentation-link/consistency review; **PASS** scoped tracked/untracked whitespace checks with normal Windows CRLF recognized; **PASS** baseline hashes for every incoming application/test/migration path and every tracked file outside the four-document allowlist. HEAD and index bytes are unchanged, and the index remains empty. The only newly pending paths introduced here are `DESIGN.md` and this closure; the other two authorized documents were already pending. No unexpected source changes or unresolved pending-path exclusions were found.

Recommended commit message: `feat: add academic section management and bulk Excel import`.

This is a reviewable proposed checkpoint only. **Stop for owner approval before staging or committing.** No commit SHA for the proposed change exists, and no push, deployment, broad documentation reconciliation or WP4-H implementation is authorized by this preparation.
