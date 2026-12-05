# ANN-02 — Institutional Announcement System

Updated: 2026-12-03 (Asia/Manila). **ANN-04 local manual acceptance: OWNER-REPORTED 18 PASS, 0 FAIL, 0 NOT TESTED.** ANN-03 essential isolated PostgreSQL verification and regular local migration 0031 remain complete for their recorded scope. UI-06D remains OPEN; hosted and broader device acceptance are not established. The dated sections below retain their original evidence; the ANN-04 record supersedes their pending manual-acceptance and next-action statements for the reported checklist only.

RAE closure (2026-12-05): **RAE-03 group audience/delivery and RA announcement authority are owner-reported local PASS**, with no outstanding owner-reported defects across the completed RAE scope. This supersedes pending-owner statements below. Actual group-target persistence, membership-based delivery, current RA assignment checks, retained original attribution after assignment loss and existing presets/lifecycle are accepted within the reported local workflows. Current migration checkpoint is **0037 / 38 entries**. The [final authority contract](SOURCE_OF_TRUTH.md#research-adviser-expansion-final-authority-local-closure-2026-12-05) and [closure record](CURRENT.md#rae-owner-reported-local-acceptance-and-closure-2026-12-05) retain the original strict sequence-preservation FAIL and all PostgreSQL/browser/Storage/backup/hosted/PWA limitations. No test, database operation, cleanup or publication accompanies closure.

## RAE-03 group audiences (2026-12-05)

This section extends the dated institutional-only contracts below. Admin/current MRA may select any active research groups; current designated RAs may select only assigned active groups and cannot publish institution-wide. Multiple groups are supported in the existing composer. All targets are validated together server-side; publishing holds current designation and group locks. RA own-publication edit/archive rechecks all immutable targets against current assignment. Lost authority blocks management but preserves publication/history. Admin cross-author and MRA own-publication rules remain.

Current active email-eligible Student membership in a selected active group determines group feed/direct access and deduplicated notification delivery. Group names, academic sections, message text and preset selection never grant audience scope. Current membership changes affect access; existing notification links reauthorize. Presets remain editable with replacement confirmation and preserve audience choices.

Migration 0037 adds one nullable group FK and extends existing target/audience constraints/indexes; source 38 entries, last verified installed 0036/37. It is NOT INSTALLED; direct owner authorization, guarded installation and focused rollback PostgreSQL verification remain required. Eight new offline groups, TypeScript and affected ESLint pass; no historical AC/ANN/RAE suite or database operation was repeated. [CURRENT](CURRENT.md#rae-03-group-announcements-and-adviser-ui-2026-12-05) owns the two pending owner scenarios, exact checkpoint and retained limits.

RAE-03 installation update (2026-12-05): explicit authorization installed regular-local **0037 / 38 entries**, independently verified with private backup and unchanged existing business rows/catalog/permissions. Six rollback-only group audience/recipient/deduplication/assignment/management functional groups passed. Final strict preservation FAILED because notification sequence allocation survived rollback (261 -> 300); all test rows rolled back and independent read-only diagnosis confirms existing data/history/assignments/AC fixtures preserved. No reset or repair; work stopped before owner acceptance preparation. This supersedes the pending installation state above. [CURRENT](CURRENT.md#rae-03-authorized-installation-and-verification-exception-2026-12-05) owns actual results and limits.

## ANN-04 owner-reported local acceptance (2026-12-03)

The owner supplied the completed Announcement local manual acceptance result in the consolidated local-finalization assignment: **18 PASS, 0 FAIL, 0 NOT TESTED**. This is owner-reported local workflow evidence, not a new Codex browser run, hosted acceptance or certification of every device/HTTP/session boundary. No per-check breakdown was supplied with this finalization assignment; none is inferred here. Earlier source, mock, isolated PostgreSQL and regular-local migration evidence retain their separate provenance.

The revised owner order places consolidated local finalization before Research Tracker manual acceptance. [CURRENT](archive/checkpoints/CURRENT_2026-12-04_PRE_CONSOLIDATION.md#exact-next-action) owns the next checkpoint and the [development sequence](THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md#immediate-owner-priorities-2026-12-02) owns ordering. Tracker manual/hosted acceptance is pending, UI-06D stays OPEN, and Preview operations/publication retain separate authorization. No database connection or acceptance rerun was performed for this record.

## Approved contract and implementation

### AC-01 announcement writing templates (2026-12-04)

Owner-reported local acceptance, 2026-12-05: **12 PASS / 0 FAIL / 0 NOT TESTED**. This closes AC-01 for the tested local scope and supersedes its earlier pending-owner statements below. Physical installed-PWA acceptance remains deferred to Preview; no hosted acceptance is inferred.

The creation dialog now offers General Announcement (blank free-form content), Research Deadline, Proposal Defense, Final Oral Defense, Re-defense and Institutional Validation. Academic presets supply editable title/message outlines for the activity/requirement, date/deadline, time, venue/channel, concerned groups, instructions and reminders. Bracketed details are prompts for the publisher to replace; no schedule is stored or executed. Templates exist only in the client authoring layer, not persisted categories or extra action fields.

Switching away from authored/edited text requires an inline Replace content confirmation or Keep current content; untouched presets may switch directly. Applying a preset resets publication confirmation but retains audience choices. Existing-record editing exposes no template selector and preserves its content/audience contract. The form explains that naming research groups in the message does not restrict visibility: only Everyone/role/strand/section audience criteria apply. Admin/current Main authority, strict title/message bounds, server-side recipient eligibility, immediate publication, notifications, audit, archive behavior and existing history are unchanged. No migration, group targeting or dependency was added.

Local evidence: TypeScript/affected ESLint and focused offline preset/form plus existing permission/publication/recipient checks pass. Browser bundling was blocked by sandbox directory access before launch; rendered desktop/mobile and Light/Dark acceptance is pending owner review. No database or hosted verification was performed for AC-01. Prior ANN-04 acceptance remains historical baseline evidence, not acceptance of these new controls.

Owner-directed creation layout refinement (2026-12-05): Admin/current Main share a wider desktop content/recipient layout, larger message editor, compact template row and icon close. The existing ResearchDialog scrolling-body/fixed-footer mode keeps publication confirmation and actions reachable; columns stack on narrow screens. Edit/archive layouts and server contracts are preserved. TypeScript, affected ESLint and 5/5 focused form checks pass; synthetic Chromium at 1600px/390px in both themes verifies overflow/footer/scrolling, safe template replacement and mocked publication with no page errors. This resolves the earlier synthetic-browser verification limitation, not authenticated or physical-device acceptance.

Option A+ uses the existing UI → Server Actions → strict Zod → service → repository → Drizzle architecture. Admin and the current active Main Research Adviser publish immediately. Admin manages every publisher's records; current Main manages only their own. Other active supported roles read applicable active records. Original author, publication timestamp and audience remain unchanged by edits. Archived records are read-only history visible to Admin/current Main within their management scope. A former Main has no continuing management authority.

Title is trimmed plain text, 1–200 characters; message is trimmed plain text, 1–10,000 characters with paragraph breaks preserved. React text rendering supplies escaping. Creation requires audience review and explicit publication confirmation; archive requires confirmation. Editing exposes content only. Strict schemas reject additional audience properties on edit/archive. No drafts, restore, deletion, attachments, group targeting, scheduling, expiration, pinning, receipts, analytics, email or push were added.

Audience is exactly one of Everyone, selected existing roles, selected catalog strands in one school year, or selected academic section IDs in one school year. Selections must be nonempty, unique and bounded to 200. Academic choices are validated against active existing catalog entries in the selected year under shared catalog locks. Role IDs are the four existing roles and retain role-table foreign keys. No new role or academic catalog is created.

The repository's single `announcementEligibility()` SQL expression is reused for recipient feeds, individual ID filtering, the latest widget and publication recipients. It reads current role and `users.academic_section_id`; academic modes require Student, matching school year and matching strand or section. Null affiliation cannot satisfy academic targeting. Everyone and role targeting remain available to unaffiliated Students. No research-group membership is consulted. Newly eligible users see matching active records without retroactive notifications. Account active/role/verification and Main designation are rechecked server-side within the transaction. Management visibility is an explicit separate permission; widgets always show only audience-eligible active records, including for managers.

Strand strings are immutable audience criteria obtained from the existing catalog, compared case-insensitively with current catalog strand labels. They are not a second strand directory; the existing catalog has no independent strand ID. Current affiliation/catalog corrections can change eligibility. Section criteria keep restrictive academic-section foreign keys plus the immutable announcement year. Displayed section names and author names use current catalog/account labels; authorship IDs remain original. Audience/target consistency and nonempty selection are service-enforced; row shape and referential constraints additionally protect persistence.

## Schema and transaction decisions

The verified inventory ended at 0030; offline Drizzle generation prepared **0031_institutional_announcements.sql**, `0031_snapshot.json` and one appended journal entry. No historical migration artifacts were edited.

- `announcements`: original author FK, per-author UUID request key, content, audience mode/year, publication/update/archive timestamps and revision. Constraints bound content and revision and require year only for academic modes. Unique author/request index prevents repeat publication for the same request; partial publication/ID index serves active ordering.
- `announcement_targets`: one role FK, section FK or strand criterion per row, with an announcement FK; exclusive row-shape check, per-announcement selection uniqueness and FK indexes. No generalized audience framework.
- `notifications.announcement_id`: nullable restrictive FK preserving existing notifications; unique announcement/recipient index prevents duplicate publication notifications while allowing unrelated notifications.

Mutations take account → Main designation → resource locks. Content edits/archive lock the announcement and reject a changed revision or archived record. Publish, target insertion, generic notifications and existing activity-log insertion share one transaction. Failure propagates to rollback; service errors do not claim commit success or retry uncertain writes. Duplicate author/request publication returns an already-processed response without new targets, notifications or audit. UI guards duplicate clicks and keeps the same UUID throughout an open creation dialog. A new deliberate creation gets a new UUID.

## Existing notification integration

Existing bell preview, history, unread count/read/delete behavior and provider are reused. Bell and history add an announcement destination only when `announcement_id` exists. The destination is `/dashboard/announcements?id=…`, which rechecks current access and returns a generic unavailable state for archived, missing or no-longer-eligible content. Panel receives the existing bell preview and links; no separate Panel notification-history page was introduced.

Publication performs one notification INSERT SELECT using the shared predicate, current active supported accounts and existing Student verification eligibility; publisher is excluded. Text is always generic and contains no restricted title/message. Notifications persist in the publication transaction; the existing standalone `sendNotification` helper is deliberately not called because it catches errors and permits independent failure. Editing/archive do not notify again or delete stale notifications. Audit records contain operation and announcement ID only, with a safe Activity Log description rule; they remain in the existing Other category.

## UI surfaces and reference comparison

`/dashboard/announcements` reuses DashboardShell/Header and adds bounded search, 20-record pagination, Active/Archived management views, attribution/date/audience, creation/edit/archive dialogs, loading, load-error, empty and unavailable states. Navigation includes all four roles while preserving bottom-navigation assignments and preferences. One shared Latest Announcement component is appended beneath the existing information hierarchy on Student, Main, Co-Adviser, Admin and Panel/default dashboards; no applicable announcement omits the widget, and load failure shows a quiet link to retry through the page. Native forms/dialog focus and feedback follow the existing ResearchDialog. Existing semantic tokens, fonts, compact controls and Light/Dark/System foundations are reused. No dependencies added.

Focused GitHub source comparison (read 2026-12-02): [Mantine Notification](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/Notification/Notification.tsx) separates title, description and optional actions; [Radix Alert Dialog](https://github.com/radix-ui/primitives/blob/main/packages/react/alert-dialog/src/alert-dialog.tsx) emphasizes explicit confirmation and safe cancel focus. Both upstream licenses were checked as MIT ([Mantine](https://github.com/mantinedev/mantine/blob/master/LICENSE), [Radix](https://github.com/radix-ui/primitives/blob/main/LICENSE)). Comparison informed concise text hierarchy and confirmation; no upstream source was copied, no library installed and no upstream alert role was applied to ordinary announcement content. Existing ResearchDialog was retained. Bundled React and local Web Interface Guidelines were applied in source review; rendered keyboard/layout/contrast acceptance remains ANN-04 work.

## Essential verification

- Focused offline checks: 14/14 PASS, `node --import tsx --test --test-concurrency=1 tests/announcements.unit.cjs`. Actual service/repository code runs against scripted Drizzle SQL responses. Covers publisher/manager matrix, inactive/unauthorized actors, input bounds and immutable edits, invalid academic cohort/strand rejection, valid criterion insertion, generic/excluded-publisher notification SQL, uniqueness handling, error propagation to transaction rejection, Admin edits preserving author/audience/publication, stale/archive rejection, shared list/direct/widget isolation SQL and additive metadata consistency. Scripted responses prove orchestration/SQL construction, not database evaluation, durable rollback or concurrency.
- Offline Drizzle `check`: PASS. Snapshot chains from 0030; exactly two added tables; unchanged prior table metadata except the additive notification association/index/FK. Historical SQL/snapshot/journal-prefix preservation is checked separately in final inventory.
- Cumulative TypeScript: PASS after correcting an edit/archive union-narrowing issue identified by the initial check; verification rerun passed. Focused ESLint: PASS for all changed TypeScript/TSX and the focused test file.
- Documentation local links, whitespace and pending-file preservation: checked in final inventory below.
- No full build, broad existing suites, browser automation, database connections, migrations, grants, hosted actions, staging, commit, push or deployment.

## ANN-03 prerequisites and consolidated Preview release

The following were ANN-02's ANN-03 prerequisites; the actual local results are now recorded below. Preview requirements remain outstanding. ANN-03 was to verify actual PostgreSQL constraints, representative service authorization/audience isolation (including null affiliation and role/affiliation changes), transactional notification/audit rollback, duplicate publication and stale edit/archive behavior, then regular local migration. Source/offline evidence alone did not satisfy those checks.

Proposed minimum privileges, not executed: SELECT/INSERT on announcements and targets; UPDATE only announcement title, message, updated_at, revision and archived_at; USAGE on the two new serial sequences. No runtime UPDATE/DELETE on targets, or UPDATE on announcement author/request/audience/year/publication fields; no announcement DELETE, DDL or broad grants. Reconcile any broader inherited/default privileges. Retain existing users/catalog/designation SELECT and narrowly required row-lock UPDATE privileges, notification SELECT/INSERT/read-update/delete and sequence USAGE, and activity-log INSERT/sequence USAGE. Academic catalog shared locks need the existing appropriate UPDATE privilege on at least one column. Operator identity/privileges remain distinct from runtime. No anonymous/browser grants or Data API activation.

The current RT-C tools recognize exact historical source pins. **They are intentionally unchanged and must not be used or weakened for 0031.** ANN-03/consolidated preparation must review an exact 0030→0031 path, expected complete ledger/catalog, identity/TLS, privileges, private backup/recovery readiness, incompatible-writer exclusion and durable readback. Preview still has owner-reported 0029; its future consolidated path must account for both 0030 and 0031 without replaying historical initialization. `activationReady=false` remains untouched. Before 0031 is applied locally, Announcement reads/mutations safely fail unavailable; do not treat that as acceptance.

Retained order: ANN-02 local implementation → ANN-03 essential PostgreSQL verification/local migration → ANN-04 owner manual Announcement acceptance → local Research Tracker manual acceptance → consolidated local finalization → separately authorized major protected Preview release. ANN-02/ANN-03 are complete for their recorded scope; no next phase starts automatically.

## Final source inventory and preservation

Entry baseline verified: `feature/development`, HEAD `3e62ecb691e85af3fa5842ca790c15a619fc1ab4`, 47 modified tracked files, 13 untracked files, empty index. Final branch/HEAD unchanged; 58 modified tracked files and 27 untracked files (85 pending files), empty index. Tracked cumulative Git diff: +1,154 / −335; these line counts exclude all untracked files and include pre-existing work. ANN-02 touches exactly 30 files: 16 existing files plus 14 new files.

All 60 initial pending paths remain present. SHA-256 checks confirm 55 initial pending files byte-identical. The five authorized overlaps are Adviser dashboard, notification bell/history, CURRENT and roadmap; prior implementation and retained documentation sections are preserved. A newline-sensitive documentation replacement was caught during review and its truncated endings restored from captured entry content before final checks. All pre-0031 SQL/snapshots remain unchanged, and the entire original journal prefix matches HEAD. RT-C scripts, operational evidence, activation guards, dependencies and research rules were untouched.

Documentation local-file links: PASS (zero missing targets); final Git whitespace check: PASS. Source UI review found and corrected checkbox sizing specificity and token names; keyboard, visual, device and real browser behavior remain NOT TESTED. No independent Copilot review was requested or claimed.

Exact ANN-02 file allowlist (new files marked `new`):

```text
app/dashboard/announcements/loading.tsx (new)
app/dashboard/announcements/page.tsx (new)
app/dashboard/admin/page.tsx
app/dashboard/adviser/page.tsx
app/dashboard/page.tsx
app/dashboard/student/page.tsx
components/dashboard/announcement-controls.tsx (new)
components/dashboard/announcements.module.css (new)
components/dashboard/latest-announcement.tsx (new)
components/dashboard/co-adviser-overview.tsx
components/dashboard/notification-bell.tsx
components/dashboard/notification-list.tsx
db/migrations/0031_institutional_announcements.sql (new)
db/migrations/meta/0031_snapshot.json (new)
db/migrations/meta/_journal.json
db/schema/announcement.ts (new)
db/schema/index.ts
db/schema/notification.ts
docs/ANNOUNCEMENT_SYSTEM_HANDOFF.md (new)
docs/CURRENT.md
docs/THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md
lib/actions/announcement.actions.ts (new)
lib/constants/dashboard-navigation.ts
lib/repositories/announcement.repository.ts (new)
lib/repositories/notification.repository.ts
lib/services/announcement.service.ts (new)
lib/services/notification.service.ts
lib/validations/announcement.ts (new)
lib/validations/admin-activity.ts
tests/announcements.unit.cjs (new)
```

## ANN-03 actual PostgreSQL and regular local migration (2026-12-02)

**PASS for the authorized local database scope. Ready for ANN-04 owner manual acceptance; manual acceptance has not begun.** Source entry baseline matched ANN-02: `feature/development`, HEAD `3e62ecb691e85af3fa5842ca790c15a619fc1ab4`, 58 modified / 27 untracked files, empty index, tracked +1,154/−335. No existing suites were repeated.

### Essential isolated results

The new bounded [PostgreSQL harness](../tests/announcements.postgres.cjs) reuses the existing PostgreSQL 18 loopback fixture and installed Drizzle dialect/savepoint technique. Run `f8c7286fe2044af2bc0f8317b68735c9`: cluster `7706835794155776020`, `127.0.0.1:55439`, database `ann_f8c7286fe2044af2bc0f8317b68735c9`, OID `48244`, operator `r2_disposable`, minimum role `ann_runtime_f8c7286f`. The role was non-owner, NOLOGIN, non-superuser, with no role/database creation, replication or RLS-bypass powers. Actual Announcement service/repository transactions used SET LOCAL ROLE; the session provider supplied synthetic actors rather than browser cookies.

**6/6 bounded groups PASS:**

1. Exact 0030→0031 / ledger 31→32, full required column/constraint/index/reference inventory, and preservation of predecessor records, notification sentinel, ownership, ACLs, default privileges, old sequences, routines and triggers.
2. Minimum-role Admin/Main publishing and notification persistence. Everyone notified eight eligible nonpublisher accounts, Student-role targeting five, current-year STEM two, and section A one; inactive/publisher accounts excluded and all notification text generic. Immutable-column UPDATE, target UPDATE and announcement/target DELETE/TRUNCATE/TRIGGER/REFERENCES privileges were absent.
3. Actual role/strand/section list, individual-ID and latest-widget isolation; null affiliation, another strand and another school year excluded appropriately. Affiliation and role changes immediately changed read eligibility; later eligibility did not backfill notifications.
4. Current authorization, Co-Adviser/Student/Panel/inactive publisher denials, Main denial for another author, Admin edit preserving original author/audience/year/publication/request key, rejected audience edits, archive recipient/direct-access removal, own read-only management history, revoked-Main mutation denial, and duplicate request causing no new announcement/notification/audit rows.
5. Seven actual invalid SQL statements rejected for blank content, missing author/announcement/section/role references, mixed target shape and duplicate recipient association.
6. A disposable audit-failure trigger caused a real publication transaction rollback: announcement, targets, notifications and audit row counts all remained unchanged. Sequence gaps were allowed and were not reset. The synthetic trigger/function were removed before resource cleanup.

All attempt-owned connections, database and role were removed. Preexisting database/OID/owner inventory, role definitions and memberships matched the starting inventory. The fixture started stopped and was returned to stopped. Sandbox token restrictions required an approved elevated pg_ctl startup; no fixture provisioning or shared-role modification occurred. Ignored receipts: `test-results/ann03/f8c7286fe2044af2bc0f8317b68735c9/`.

### Regular local installation, backup and preservation

Actual development configuration was loaded through the existing Next environment loader and database validator; DNS resolved only to loopback. Identity matched the owner pins: **`thesishs_ai`, `::1:5432`, cluster `7652422818440234372`, OID `16387`, login/current user/owner `postgres`**. The exact predecessor ledger contained 31 matching source hashes/timestamps through 0030; required schema contained 36 application tables and 26 sequences. Quiet-state checks excluded other database sessions without terminating any session.

Private full-database PostgreSQL 18 custom backup:

```text
C:/Users/admin/.thesishs-private-backups/ann03-0031-04d76f5fbb5c464cb98a5b1df72898ad/development-0030.custom
Bytes: 188884
SHA-256: 1a4e38ed523aba1f010bc3e1bda40c43dfa24144154e12b24f342cb9cf4cbbb0
```

Backup directory/file ACLs passed the existing private-file helper (current owner, SYSTEM and Administrators only). Signature/hash, all 36 predecessor TABLE/TABLE DATA entries, 26 application SEQUENCE/SEQUENCE SET entries, ledger data/sequence, ownership-bearing schema and complete archive decode passed. Private `before.json`, `inventory.txt` and final `after.json` are beside the archive. Actual restore rehearsal remains **NOT TESTED**; decode is not restoration evidence. No credentials or personal records were printed or stored in Git.

Only source-pinned 0031 was applied once through the installed Drizzle migrator, using an outer transaction/savepoint, advisory lock `(1296388937,16)`, exclusive ledger lock and sorted predecessor-table SHARE locks. Identity, exact ledger/catalog, quiet state, private backup freshness/checksum and unchanged source were rechecked before DDL. No initializer, seed, grant, role, credential or academic-record change was performed.

Durable result, independently read after commit:

| Item | Result |
| --- | --- |
| Ledger | 31→32; original IDs/hashes/timestamps retained; new ledger ID follows observed sequence |
| 0031 SQL hash | `be32627a12a57b5807f2caff30090346029fbb2e06b175be9b2d82acbff48d8d` |
| Migration timestamp | `1796197347060` |
| 32-entry hash/timestamp manifest | `a47b455b63382836aea70bca02a02518fdc4e9c130952cb40b9a15aa356b31fd` |
| Application tables/sequences | 36→38 / 26→28 |
| Preservation | SHA-256 aggregates over every original column of all 36 predecessor tables, old sequence definitions/values, relation ownership/ACLs, default privileges, unaffected columns/constraints/indexes, routines and triggers match |
| New records | Both announcement tables empty; both new sequences unused; all existing notifications have null announcement association |
| Local runtime | Existing configured `postgres` superuser exception; applicable new table/sequence rights pass; no grants changed |

Regular-local list/widget and notification-preview queries passed for existing active accounts in all four roles. Current-Main Announcement and manuscript-dashboard queries passed. Tracker overview and queue remain compatible: **19 papers, 19 unconfigured, zero configured/verified/overdue/awaiting; empty verification queue**. These are actual query-layer checks with a current-account session provider; cookie authentication, HTTP rendering and interactive workflows remain NOT TESTED. Post-query capture matched the committed catalog and every prior row/sequence fingerprint; no verification data was added.

### Scoped verifier corrections and remaining release work

No application or migration defect was found; no production source, schema or migration artifact correction was needed. One local invocation refused during preflight before backup/DDL; its initial abbreviated diagnostic did not retain the precise assertion. A subsequent independent read-only preflight reconfirmed the exact unchanged identity, 31-entry ledger, schema and quiet state before execution. After successful commit/durable migration verification, the initial query verifier used a READ ONLY connection; PostgreSQL rejects the application's SELECT FOR SHARE locks there. A separate installed-state runner used normal SELECT/row-lock-only transactions and verified all queries plus row/sequence preservation. **The migration was not replayed.** Ignored one-operation runners/results remain under `test-results/ann03/`; there is no new hosted migration framework.

Minimum grants proposed above are now exercised in the disposable minimum-role environment. This does not establish Preview grants or turn the existing local superuser exception into least-privilege evidence. Preview remains owner-reported at 0029 and was not contacted. Existing RT-C helpers still require their original exact 30/31 source and intentionally refuse the expanded 32-entry source; none were weakened or edited.

Separately authorized consolidated Preview preparation must add a reviewed, exact 0029→0030→0031 source/ledger/catalog path, extend the required schema/backup inventory to the appropriate predecessor, retain 0030 protections, and add the announcement table/column/sequence grant manifest. It must preserve existing notification permissions, explicitly reconcile broader inherited/default grants, require identity/TLS/operator-runtime separation, private backup/recovery readiness, incompatible-writer exclusion, atomic step/durable failure receipts and post-release runtime checks. Hosted operator implementation/execution, real Preview privilege/login/TLS evidence, credential/session exclusion, hosted acceptance and activation remain outstanding. `activationReady=false` is unchanged.

ANN-03 changed exactly four deliverable files: this handoff, CURRENT, the development sequence and `tests/announcements.postgres.cjs`. Node syntax and focused ESLint passed for the new CJS harness; no TypeScript/UI/application code changed and ANN-02's accepted checks were not rerun. Documentation local links and tracked/new-file whitespace checks PASS. Entry-file SHA-256 comparison confirms all 1,068 files outside the three authorized documentation overlaps unchanged, including every migration, product source and RT-C tool; no entry path is missing. All 85 prior pending paths remain present, 82 byte-identical and three intentionally updated documentation files. Final Git state: unchanged branch/HEAD, **58 modified / 28 untracked files**, empty index; cumulative tracked diff **+1,154/−335** (excludes untracked files). No staging, commit, push, deployment, Preview or Production connection occurred. UI-06D remains OPEN. Next is ANN-04 owner manual Announcement acceptance, then local Tracker manual acceptance, consolidated local finalization and the separately authorized protected Preview release. No manual acceptance or next phase starts automatically.

## Admin dashboard announcement prominence (owner screenshot refinement, 2026-12-02)

Moved Latest Announcement directly below the Admin welcome header and before metrics. Metrics, charts, account summary, activity and assistance keep their existing components, styling and relative order. The shared widget gains an explicit `variant="admin"` with isolated CSS: semantic tinted banner, brand accent edge, bell visual, editorial title, preview, author/date and compact read action. Action placement adapts below the text on smaller screens. Default widget markup and all other dashboard callers remain unchanged; visibility, empty/unavailable behavior, authorization and destinations are preserved.

Focused GitHub comparison: [Mantine Alert](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/Alert/Alert.tsx) for icon/title/message grouping and [Primer Banner](https://github.com/primer/react/blob/main/packages/react/src/Banner/Banner.tsx) for leading visual/content/trailing action and compact layout. Primer Flash is deprecated in favor of Banner. References inform composition only; no upstream code or dependencies added. Existing academic tokens, fonts, focus styling and 44px action target are retained; ordinary announcement content does not use an assertive alert role.

Verification: cumulative TypeScript and focused ESLint PASS; source review against bundled React/local UI guidelines. An isolated synthetic rendering attempt stopped at sandbox filesystem access denial before rendering; no browser automation, database connection or visual acceptance occurred. Changed files: `app/dashboard/admin/page.tsx`, `components/dashboard/latest-announcement.tsx`, new `components/dashboard/admin-announcement.module.css`, and this handoff. Local/unstaged only; ANN-04 and UI-06D acceptance remain open.

## Student dashboard announcement placement (owner screenshot refinement, 2026-12-02)

Preserved both populated and empty research hero markup and all existing card styles. Student order is now research hero → Latest Announcement → Research Progress → Latest Adviser Feedback → Revision/Workspace pair → Group overview. The page passes exactly one server-rendered announcement through an optional ReactNode slot in StudentProgressWidgets, following the installed Next.js server/client composition guidance; project selection and async widget ownership are unchanged.

The Student announcement uses the existing compact banner presentation via an explicit `student` variant and a Student-specific heading ID. The existing Student grid supplies its normal surface and spacing, keeping the tinted hero visually distinct. Bell, title/preview, author/date and responsive 44px read action reuse current tokens and typography. Admin appearance and default widgets on other dashboards are unchanged. No CSS, data, authorization, notification or migration changes.

Rechecked the focused [Primer Banner](https://github.com/primer/react/blob/main/packages/react/src/Banner/Banner.tsx) and [Mantine Alert](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/Alert/Alert.tsx) references for compact icon/content/action composition; reused the existing implementation without copying external code or installing dependencies. Bundled React/local UI guidance remains applicable.

Verification: TypeScript, focused ESLint and exact source comparisons PASS for hero preservation, unchanged remaining card markup/order, unchanged default widget branch and a single announcement instance. Source preservation/whitespace checked at closure. No browser rendering or database operations performed; owner visual acceptance remains outstanding. Files: `app/dashboard/student/page.tsx`, `components/dashboard/student-progress-widgets.tsx`, `components/dashboard/latest-announcement.tsx`, and this handoff. Local/unstaged; no acceptance checkpoint is closed.

## Main Adviser dashboard announcement arrangement (owner screenshot refinement, 2026-12-02)

GitHub-source comparison was performed before editing, as prioritized by the owner and DESIGN.md. [Primer Banner](https://github.com/primer/react/blob/main/packages/react/src/Banner/Banner.tsx) separates a leading visual, named content and responsive primary action; [Mantine Notification](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/Notification/Notification.tsx) separates title/description with optional icon or accent. Both are suitable non-shadcn references for a prominent compact notice. The chosen adaptation reuses the existing academic banner, keeping the workload summary ahead of institutional news and leaving workflow cards intact. No external code was copied or dependency installed; ordinary announcement content remains a semantic section rather than an assertive alert.

New Main order: welcome → Research Overview/workload metrics → Latest Announcement → Institutional Research Progress → Pending Reviews/Milestone Verification pair → Research Groups → Supervision Summary/AI assistance pair. Existing card markup, styling and relative order are preserved; the announcement alone moves from the bottom to immediately after the metrics. An explicit `adviser` widget variant supplies its own heading ID and existing banner presentation. One variant-scoped label rule preserves functional typography against the Main dashboard's general editorial-heading rule. Existing eligibility, empty/error states and read destination are unchanged. Co-Adviser, Admin, Student and Panel layouts/appearance are unchanged.

Verification: cumulative TypeScript, focused ESLint and source comparison PASS (all page markup outside the announcement placement is unchanged; exactly one Main announcement instance). Final whitespace/pending-source preservation checked at closure. No browser, database, hosted, dependency or acceptance operations. Changed files: `app/dashboard/adviser/page.tsx`, `components/dashboard/latest-announcement.tsx`, `components/dashboard/admin-announcement.module.css`, and this handoff. Local/unstaged only; owner visual acceptance remains outstanding and UI-06D stays OPEN.

## Student Announcements page reading layout (owner screenshot refinement, 2026-12-02)

GitHub-first comparison before editing: [Primer PageLayout](https://github.com/primer/react/blob/main/packages/react/src/PageLayout/PageLayout.tsx) and its [responsive pane CSS](https://github.com/primer/react/blob/main/packages/react/src/PageLayout/PageLayout.module.css) provide the reference for a compact secondary pane beside readable main content; [Mantine NavLink](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/NavLink/NavLink.tsx) provides the reference for title/description/metadata grouping and selected-row treatment. These non-shadcn references informed composition through existing tokens; no external code or dependencies added.

For verified current Students only, the page replaces repeated full-width cards with a compact update list and one full-message reader. The first applicable record is initially selected; selecting another already-authorized record updates the reader locally. A small-screen select replaces the desktop directory. Inline search, factual current-page count, dates, author, audience, paragraph-preserving plain text, selected-row state, skip-to-message link, pagination and unavailable/error/empty states remain accessible. There is no fixed viewport-height filler. Title/body wrapping handles long content; message width is capped for reading. No unread/read tracking, new content, management action, analytics or notification writes were introduced.

The route uses the existing cached current-account service only to choose Student presentation. The existing `readAnnouncements` call and all audience/direct-ID authorization remain unchanged; a direct notification URL still filters through the same service and exposes an unavailable state if no longer authorized. Search/page remain GET query state; list selection is local to the loaded page and resets on search/page/direct-link navigation. The original non-Student page branch is source-identical. No dashboard/card, database, migration or permission changes.

Verification: cumulative TypeScript and focused ESLint PASS. A single isolated Chromium instance with blocked network requests and synthetic records passed desktop selection/pressed state, mobile selection, long-word overflow, empty/error states and zero page errors. Desktop Dark (1280px) and mobile Light (390px) screenshots were inspected; no horizontal page overflow. Initial preview-tool issues (mock-module resolution and omitted installed Tailwind preflight) were corrected before the passing run; these required no product correction. Ignored preview artifacts: `test-results/student-announcement-page/`. This is isolated component evidence, not real-account/HTTP, installed-PWA or owner-hosted acceptance. Source comparison confirms the untouched non-Student rendering branch and a single existing authorized announcement query.

Files: `app/dashboard/announcements/page.tsx`, new `components/dashboard/student-announcements.tsx`, new `components/dashboard/student-announcements.module.css`, and this handoff. Local/unstaged only; source preservation, documentation links and whitespace checked at closure. UI-06D/ANN-04 acceptance remain open.

## Adviser Announcements workspace and dialogs (owner screenshot refinement, 2026-12-02)

GitHub-first research inspected [Primer PageLayout](https://github.com/primer/react/blob/main/packages/react/src/PageLayout/PageLayout.tsx) for pane/main-content composition and [Mantine Modal](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/Modal/Modal.tsx) for separate header/body structure and retained focus behavior. Both repositories' MIT licenses were checked. These references inform local composition only: no external code copied, new dependency or architecture change. Latest relevant commit, broader maintenance status and security review are **unverified**; no package-level compatibility or security certification is claimed. Local React/Next.js components, CSS modules, tokens and native ResearchDialog supply the implementation. An attempted shadcn mail example URL returned 404 and was not used as evidence.

Current Advisers now reuse the Student announcement list/reader, with service-authorized Active/Archived navigation and creation controls above search. The selected message shows management actions only when its existing `canManage` flag permits them. Archived records are labeled read-only; search, clear/direct navigation and pagination retain the archived view. Co-Advisers receive the same reader without publishing controls when the service denies publication. Student presentation remains the default; Admin and Panel retain their original page branch.

An explicit Adviser controls variant provides a wider desktop editor with content beside audience settings, a stacked mobile body, separately scrollable content, compact footer actions, a selected-audience summary and a smaller archive confirmation. It retains ResearchDialog focus entry/restoration, keyboard boundary, dirty/pending guards, status/errors, safe initial archive focus, publication confirmation, request identity and unchanged action payloads. Edit keeps audience criteria fixed; archived history cannot be restored. No service/repository, database, dashboard-card or permission changes.

Verification: cumulative TypeScript and focused ESLint PASS. One bounded isolated Chromium run, with blocked network and synthetic records/mocked actions, passed desktop selection and permitted-action visibility, publication confirmation and role payload, section selection, immutable edit audience, archive warning, visible mobile footer, archived search/pagination and zero page errors. Desktop Dark and mobile Light screenshots were inspected; mobile dialog/page had no horizontal overflow. The blank-document harness needed a UUID shim and native combobox locators; initial harness failures do not represent successful product checks. Ignored artifacts: `test-results/adviser-announcement-page/`. Live-account/HTTP mutations, database, hosted, installed-PWA, physical-device and owner acceptance: **NOT TESTED**. UI-06D/ANN-04 remain open; no manual acceptance started.

Files: `app/dashboard/announcements/page.tsx`, `components/dashboard/student-announcements.tsx`, `components/dashboard/student-announcements.module.css`, `components/dashboard/announcement-controls.tsx`, `components/dashboard/announcements.module.css`, this handoff and `docs/CURRENT.md`. Local/unstaged only; no staging, commit, push, migration or deployment.

## Admin adoption of the Adviser announcement presentation (2026-12-02)

Owner-directed Admin extension reuses the exact Adviser workspace, publish/edit/archive dialog variant and the Primer/Mantine GitHub comparisons above. The route now selects the shared presentation for current Admin accounts as well as Advisers; Admin receives an appropriate institutional-management description. No component, CSS, action, service or permission change. Existing `canPublish` and per-record `canManage` projections remain authoritative, including Admin management of other authors' active announcements and read-only archived history. Student, Adviser and Panel presentation behavior is unchanged.

Focused route TypeScript/ESLint and whitespace checks PASS. Reused the preceding isolated component evidence because the components and styles are unchanged; no browser suite replay. Admin live-account/HTTP workflows and owner visual acceptance: **NOT TESTED**. Changed files for this extension: `app/dashboard/announcements/page.tsx`, this handoff and `docs/CURRENT.md`. Existing pending work and empty index retained; no database, hosted, staging, commit or deployment operation. ANN-04/UI-06D remain open.
