# RT-B Integrated Research Tracker Implementation Handoff

Updated: 2026-12-02 (Asia/Manila).

## Baseline and status

**COMPLETE for local RT-04/RT-05 implementation; correction accepted for RT-B.3 local finalization; real PostgreSQL/hosted acceptance outstanding.** Branch `feature/development`, starting HEAD `1702f5a541c628aa1452cb17e163ca6a4f846c8b`, clean starting tree/index. RT-B.3 authorizes one local commit of the completed RT-B/B.1/B.2 scope. No database connections, migration execution, grants, provider/Storage operations, deployment or RT-C execution.

The [approved specification](RESEARCH_TRACKER_DEVELOPMENT_SPEC.md) preserves its prior functional policies; RT-B.1 adds only the owner-approved Excel Draft import subsection. [RT-A handoff/history](RT_A_FOUNDATION_HANDOFF.md) preserves all six corrections and prior 26/26 evidence. This document supersedes deferred workflow/consumer descriptions only; prior evidence is not promoted to database or integrated acceptance.

## Exact implementation inventory

New routes:

- [Student](../app/dashboard/student/tracker/page.tsx): `/dashboard/student/tracker`, optional positive int32 `?paper=` selection.
- [Current Main](../app/dashboard/adviser/tracker/page.tsx): `/dashboard/adviser/tracker`, optional paper selection. Ordinary Adviser redirects to Adviser dashboard.

New source: `lib/repositories/research-progress-predicate.ts`, `lib/repositories/research-tracker.repository.ts`, `lib/services/research-tracker.service.ts`, `lib/actions/research-tracker.action.ts`, `components/dashboard/research-tracker.tsx`, `components/dashboard/research-tracker-templates.tsx`, `components/dashboard/research-tracker.module.css`.

Modified source: `lib/validations/research-progress.ts`, `lib/services/research-progress.service.ts`, `lib/repositories/research-progress.repository.ts`, `lib/actions/research-progress.action.ts`, `lib/research-progress.ts`; template repository/service/action; `lib/repositories/main-adviser-report.repository.ts`, `lib/reporting/analytics.ts`; `components/dashboard/research-progress.tsx`, `components/dashboard/adviser-groups.tsx`, `lib/constants/dashboard-navigation.ts`.

Schema artifacts: `db/schema/research-milestone.ts`, `db/migrations/0030_thin_deathstrike.sql`, `db/migrations/meta/0030_snapshot.json`. Journal untouched.

New tests: `tests/rt-b-workflows.unit.cjs`, `tests/rt-b-interface.browser.cjs`. Modified focused tests: `tests/r1-progress.unit.cjs`, `tests/rt-a-foundation.unit.cjs`, `tests/ui-r1-dashboard.unit.cjs`, `tests/wp4h-analytics.unit.cjs`. Documentation: this file, CURRENT, INDEX and development sequence. No deleted files, dependencies or dashboard redesign.

RT-B entry inventory before RT-B.1 (M = modified, N = new; 23 modified, 12 new, zero deleted; +979/-222):

```text
N app/dashboard/adviser/tracker/page.tsx
N app/dashboard/student/tracker/page.tsx
M components/dashboard/adviser-groups.tsx
M components/dashboard/research-progress.tsx
N components/dashboard/research-tracker-templates.tsx
N components/dashboard/research-tracker.module.css
N components/dashboard/research-tracker.tsx
M db/migrations/0030_thin_deathstrike.sql
M db/migrations/meta/0030_snapshot.json
M db/schema/research-milestone.ts
M docs/CURRENT.md
M docs/INDEX.md
N docs/RT_B_IMPLEMENTATION_HANDOFF.md
M docs/THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md
M lib/actions/research-milestone-template.action.ts
M lib/actions/research-progress.action.ts
N lib/actions/research-tracker.action.ts
M lib/constants/dashboard-navigation.ts
M lib/reporting/analytics.ts
M lib/repositories/main-adviser-report.repository.ts
M lib/repositories/research-milestone-template.repository.ts
N lib/repositories/research-progress-predicate.ts
M lib/repositories/research-progress.repository.ts
N lib/repositories/research-tracker.repository.ts
M lib/research-progress.ts
M lib/services/research-milestone-template.service.ts
M lib/services/research-progress.service.ts
N lib/services/research-tracker.service.ts
M lib/validations/research-progress.ts
M tests/r1-progress.unit.cjs
M tests/rt-a-foundation.unit.cjs
N tests/rt-b-interface.browser.cjs
N tests/rt-b-workflows.unit.cjs
M tests/ui-r1-dashboard.unit.cjs
M tests/wp4h-analytics.unit.cjs
```

## Mutation and verification contract

Strict Zod inputs use authenticated actor identity, exact paper/milestone IDs and expected milestone revision. Return also requires exact Pending attempt ID/revision. Notes/reasons are trimmed, nonblank, at most 2000 characters. All writes and audit persistence are atomic.

| Operation | Authority and transition |
| --- | --- |
| `create` | Current Main, active unconfigured paper only. Supports individual manual/manuscript requirements. Assigned papers reject additional milestones in service and repository. |
| `request` | Eligible Student member; incomplete manual requirement, no Pending request. Insert Pending with Student notes; bump milestone revision and audit. |
| `return` | Current Main; exact Pending manual attempt/revisions. Require reason, record Returned and resolver/time, preserve request notes; bump milestone revision and audit. |
| Resubmission | New request after return creates a new Pending row. Earlier Returned history remains. |
| `verify-manual` | Current Main; mandatory separate verification notes. Resolve Pending atomically, preserving Student notes, or create direct Resolved attempt with null Student requester. Set same-milestone reference and explicit verifier/time atomically. |
| `link` | Eligible Student; manuscript only, currently Approved evidence from the exact paper. Different verified evidence requires explicit `confirmReplacement`; replacement clears verification atomically. Same ID is a no-op. |
| `verify` | Current Main; manuscript only, linked evidence still Approved and same-paper under lock. Record explicit verifier/time; already-verified save is a no-op. |
| `edit` | Current Main; title/description/criteria/type/sequence. Substantive changes clear verification/current reference and supersede Pending with resolver/time/audit. Type change clears incompatible submission linkage. No-op and sequence-only changes preserve verification. Assigned rows retain template identity and require sequence. |
| `extend` | Current Main; strictly later effective date and mandatory reason. Preserve original baseline (initialize legacy baseline once), update effective and compatibility due date, extension actor/time and audit. Preserve completed verification and pending requests. |

No standalone revocation, assigned deletion/archival, seeding/backfill, arbitrary uploads, official manuscript decision changes or AI verification. A newer upload alone does not modify evidence or completion.

Audit events retain Created/Edited/Evidence Linked/Verified and add `Research Milestone Verification Requested`, `Research Milestone Verification Returned`, `Research Milestone Manually Verified`, `Research Milestone Deadline Extended`. Audit identifies paper/milestone/attempt, revisions, prior/new evidence and verifier/time, superseded attempt or old/new effective deadline. Student/Main prose stays in attempt records; extension reason stays on the milestone.

Invalid, denied, stale, duplicate Pending, incompatible type, non-Approved evidence, missing confirmation and invalid extensions return safe failures. Unexpected writes instruct reload and inspection of saved progress before deliberate retry. No automatic retry. Revalidation failure preserves acknowledged success.

## Authorization, transaction and lock order

Repository rechecks active account/current role, current singleton Main designation, exact paper/group, active group and current Student membership. Historical adviser attribution grants no authority. Archived reads are current Main only and read-only; all archived mutations fail. Admin, ordinary Adviser, Co-Adviser and Panel authority is unchanged.

Paper operation order: account/current Main designation locks as in RT-A → group `FOR SHARE` → Student membership `FOR SHARE` → submissions ascending `FOR SHARE` → paper `FOR SHARE` → selected milestone `FOR UPDATE` → Pending attempt `FOR UPDATE` → conditional attempt/milestone updates → audit → commit. Request/return/resolution bump milestone revision; attempt updates filter ID, milestone, revision and state. Audit failure rolls back everything.

Paper reads use repeatable-read isolation for coherent milestone/evidence/attempt projection, retaining authority and submission-before-paper locks. They cannot use database read-only mode because of locking SELECTs. Institutional/template lists use read-only repeatable-read snapshots and current authority predicates. RT-A assignment/activation advisory key `(84386,0)` and independent immutable draft-copying order remain unchanged. Actual PostgreSQL races/isolation remain NOT TESTED.

## Shared progress and reporting

[Shared detail/widget predicates](../lib/research-progress.ts) require paired explicit verification and either exact same-paper Approved manuscript evidence with no manual reference, or no submission plus an eligible same-milestone Resolved attempt whose resolver/time match verifier/time and whose Main verification notes are nonblank. Historical authorized attribution remains; changing Main designation does not erase it.

[Shared SQL predicates](../lib/repositories/research-progress-predicate.ts) implement those same conditions for institutional and Main reporting. Awaiting means incomplete manual Pending request or Approved manuscript evidence awaiting explicit verification. Unique Pending joins and correlated identity checks prevent multiplied counts.

Progress is total verified/configured milestones, equal weight. Empty configuration is Not configured/null percentage; configured zero verified is 0%. Institutional summary sums milestones across eligible active-group papers, never paper percentages. Filters use research-group school year/strand/section, never Student affiliation; archives are excluded from active totals.

Overdue is effective deadline (fallback due date) before today's Manila date, independent of completion; due today is not overdue. Existing widgets reuse the same helper. SQL uses database Manila date; detail uses the existing Manila date helper. Main report milestone analytics use the shared SQL. Admin affiliation, official activity statistics and export contents are unchanged. Manual verification is not an official decision. No dedicated Tracker exports.

## Bounded reads, interfaces and navigation

`readResearchTrackerAction(input)` → service → repository enforces role/resource authority. Strict page 1-10000, optional exact group-cohort labels, overview/queue, Main-only archives. Page size 25 plus sentinel and deterministic ordering. Account, active summary and selected list share a repeatable snapshot; constant query count, no N+1 network reads. Student queue/archive requests are denied.

Template read action returns 20 summaries plus sentinel and up to 1000 requirements for one selected template. Current Main is rechecked in repository queries. RT-A lifecycle mutations and activation safety are reused.

Paper detail caps milestones at 1000 (explicit failure above limit), offers latest 100 submissions plus all linked evidence (up to 1000), and returns latest 100 historical attempts plus all current/Pending references. The history-limit notice is explicit; older records remain preserved. Only retained submission-lock enumeration is unbounded, as required by the existing evidence lock contract.

Student route supplies paper selection, cohort context, descriptions/criteria, baseline/effective dates, types, completion/overdue, requests/resubmission, returned history, Approved evidence selection/replacement warning, manual refresh. Existing Student submission destinations and widgets remain compatible.

Main route supplies Overview, Verification queue and Template management. Queue review opens the one shared paper panel with notes and verify/return controls. Archives are Main-only read-only. Templates begin empty, support draft requirement editing/type/criteria/deadline/order, immutable Active/Historical presentation and independent new draft revisions. Activation review opens a disabled confirmation dialog explaining RT-C prerequisites.

Student navigation uses existing verified account role. Main navigation reuses the existing server-verified current-Main flag; routes/actions/repositories independently authorize. Both responsive Adviser group layouts now link to Tracker; neither mounts ResearchProgress. One selected paper panel owns its data, refreshing its directory after mutation.

Existing ResearchDialog supplies pending locks, focus containment/restoration, Escape and dirty-input protection. Views reuse semantic themes, compact 44px controls, responsive grids and explicit refresh. Applied filters/tabs are local state; paper URLs permit direct selection. No subscriptions/background framework.

## Necessary unexecuted migration adjustment

RT-A's snapshot CHECK required sequence and baseline/effective dates to be null on unconfigured individual requirements, blocking approved individual ordering and audited extensions. The sole adjustment permits optional bounded sequence and either paired-null or paired-present baseline/effective dates when template identity is absent. Assigned snapshot completeness and composite template identities remain unchanged.

Only the existing 0030 SQL/snapshot CHECK was reconciled. Snapshot ID/predecessor, journal, numbering and earlier SQL/snapshots are unchanged. No 0031, new columns/tables/indexes, data operations, seeding or backfill. Drizzle check passes and generation reports no schema delta. Migration 0030 remains unexecuted.

## Runtime privileges and release boundary

Retain [RT-A grants and row-lock prerequisites](RT_A_FOUNDATION_HANDOFF.md#minimum-runtime-privileges-not-executed). RT-B requires SELECT/INSERT/UPDATE on `research_milestone_verification_attempts` and USAGE on `research_milestone_verification_attempts_id_seq`; no DELETE. Existing milestone SELECT/INSERT/UPDATE and sequence USAGE, audit INSERT/sequence USAGE, and user/designation/group/membership/submission read/lock privileges remain prerequisites. Check added-column access if grants are column scoped. Template SELECT/INSERT/UPDATE, requirements SELECT/INSERT/DELETE and their sequence USAGE remain. No runtime DDL, REFERENCES, grant option, anonymous exposure or Data API activation.

Application default `activationReady=false` remains effective; action input cannot enable it. UI activation submission is disabled. RT-C must separately establish installed schema/privileges, independent integrated review and acceptance of compatible application consumers, and exclusion of older writable deployments before deliberately opening activation. Old releases can bypass assignment or misinterpret new types; additive identities alone do not make them compatible. Existing guarded operators still refuse 31-entry source pending separately scoped 0030 preparation. No initializer/upgrade is replayed or silently widened.

## Validation evidence

- Integrated offline suite **48/48 PASS**: RT-A foundation 13, R1 progress 12, RT-B workflows/query/navigation 12, widget summaries 5, reporting/static rendering 6. Actual services run against transactional scope doubles; actual repository SQL runs against doubles. Schema/source assertions are labeled; none execute PostgreSQL.
- Covers request/duplicate/return/resubmit, direct verification/pending resolution and distinct notes, supersession, Approved exact-paper evidence/confirmation/invalidation, no-op/sequence preservation, extension baseline/verification preservation, stale revisions, account/Main/member/paper/archive denial, atomic audit rollback, reference validity, empty/configured-zero states and weighted institutional summary.
- SQL-double checks cover cohort source, active-only totals, bounded pages, repeatable snapshot, constant query count. Navigation isolation and duplicate embed removal include explicit source assertions.
- Initial failures identified new methods missing from older doubles, residual presentation props during duplicate removal and stale reporting-wording assertions. These were corrected; accepted reporting/activity behavior was not changed to satisfy stale text.
- Cumulative TypeScript (`tsc --noEmit --pretty false`) and focused ESLint passed. After the final paper-read isolation adjustment, the cumulative typecheck and focused ESLint passed again; RT-B/R1/RT-A delta checks passed **37/37**, zero failures/skips. Reporting/widget checks are unchanged since the 48/48 run.
- At RT-B completion, documentation local links/anchors and tracked/new-file whitespace checks passed; specification, RT-A handoff, dependencies and earlier migration history were unchanged. The separately authorized RT-B.1 specification addition is recorded below.
- Offline Drizzle check PASS; generate reports no schema changes/no follow-up migration. Narrow CHECK delta and earlier history preservation inspected at finalization.
- Bounded isolated UI harness PASS: actual Main/Student paper panels, mandatory notes, request/verification refresh, queue context, empty draft/requirement fields, guarded activation, dialog Escape, 1280px Light and 360px Dark overflow. No page errors or activation calls; screenshots inspected. Mocked actions and component shell only: not signed-in, full-shell, hosted or device acceptance.
- Sandbox module resolution failed before browser startup; authorized outside-sandbox execution enabled the bounded harness. Existing Tailwind preflight and its CSS layer were restored to the harness before accepting layout evidence; no product reset/dependency change.
- Ignored evidence: `test-results/rt-b-unit.log`, `rt-b-final-delta.log`, `rt-b-ui/`, `rt-b-migration/` under test-results.

## Remaining validation and limitations

The owner-provided integrated Copilot review identified one High read-scope finding and no additional confirmed blocking findings; the RT-B.2 investigation and RT-B.3 owner acceptance for local finalization are recorded below. Real PostgreSQL constraints, catalog/row/history/ACL preservation, installed grants, assignment/activation orderings, duplicate request/return/verification races, stale/uncertain writes, account/designation/membership/archive races and independent durable inspection are NOT TESTED. Reuse RT-A's prepared cases, extending them for individual ordering/extensions and type-aware aggregates. Authenticated routes/actions, runtime SQL, data isolation and owner-hosted Light/Dark/System/mobile acceptance remain NOT TESTED.

Recent history/submission-choice limits are explicit; history persists. Extremely large template payloads may hit the existing framework action body limit before validation; no request-limit configuration was expanded. No exhaustive device/accessibility certification or general view-state persistence is claimed. No new functional-policy decision or local implementation blocker is known. This handoff does not authorize RT-C.

## RT-B.1 Excel Draft import (2026-12-01)

Status: **COMPLETE for authorized local implementation**, integrated RT-A/B/B.1 independent review next. Verified entry: same branch/HEAD as above, empty index, RT-B 23 modified/12 new, +979/-222. Every prior RT-B change is preserved. No staging, commit or remote/operational action.

### Incremental exact file inventory

Modified from RT-B entry: `lib/academic-section-import/workbook.ts`, `lib/services/research-milestone-template.service.ts`, `components/dashboard/research-tracker-templates.tsx`, `docs/RESEARCH_TRACKER_DEVELOPMENT_SPEC.md`, `docs/CURRENT.md` and this handoff.

New: `lib/research-tracker-import/types.ts`, `lib/research-tracker-import/workbook.ts`, `lib/services/research-tracker-import.service.ts`, `lib/actions/research-tracker-import.actions.ts`, `app/api/adviser/research-tracker/template/route.ts`, `components/dashboard/research-tracker-import.tsx`, `tests/rt-b1-import.unit.cjs`, `tests/rt-b1-import.browser.cjs`. Zero deleted files.

### Workbook, preview and confirmation contract

Download: `GET /api/adviser/research-tracker/template`, current active Main only, private/no-store, attachment `Research_Tracker_Template.xlsx`. One visible `Research Tracker` sheet with exact ordered headers: Sequence, Milestone Title, Description, Completion Criteria, Verification Type, Deadline. Header only; no examples or seeded requirements. School year stays in the system.

Reuse ExcelJS and the existing Academic Sections ZIP/XML preflight (now exported with an optional worksheet-error message). All prior default Admin parsing behavior and safety limits are retained. This is narrow low-level reuse, not a generic import framework. Reuse 1 MiB/200 populated-row limits (smaller than Tracker's 1000 requirements), archive CRC/size/expansion/depth/row/cell protections, safe errors, signed SHA-256 preview identity, shared ResearchDialog and existing locked Draft update/audit persistence. No dependency changes. Genuinely empty rows are ignored; physical workbook/XML bounds still apply. Populated extra columns, malformed archives, multiple/hidden/wrong sheets and changed headers are rejected.

Rows reuse the existing strict requirement schema: unique integer sequence 0-999; nonblank title up to 200 characters; description/criteria optional, up to 2000 each; Manual/Manuscript; valid YYYY-MM-DD deadline from 1900-01-01. Numeric integer or canonical integer-text sequences are supported; no rounding, leading-zero coercion, truncation or selective merging. Plain date text is unambiguous; Excel date-only cells from 1900-03-01 onward use UTC components and the workbook epoch, including 1904 workbooks. Times, invalid/ambiguous dates and early Excel leap-day ambiguity are rejected. Formulas, rich values, hyperlinks and unsupported advanced content are rejected. Dropdown validation is deliberately omitted: the existing safe archive preflight rejects worksheet dataValidation collections before ExcelJS expansion. Equivalent type/date guidance is in the interface; all values remain validated server-side.

Preview reparses bytes, checks current Main/target Draft and displays all populated rows with errors and existing/imported counts. It performs no writes and issues no confirmation token if any row is invalid. Empty workbooks cannot erase a Draft. The HS256 JWT uses the existing server-only JWT_SECRET, distinct audience/type `research-tracker-draft-import`, actor subject, exact SHA-256, template ID, revision, school year, existing count, replacement intent, issued-at and 15-minute expiry. Client preview data is never trusted.

Confirmation rechecks actor, signature/audience/type/expiry/subject, exact file/target, explicit import confirmation and separate full-replacement confirmation for nonempty Drafts, then reparses the workbook. The server-only template-service method `replaceFromWorkbook` uses the existing repository.withOwner: current active Main account/designation locks, selected template FOR UPDATE, exact Draft lifecycle/revision/year/count/intent comparison, existing conditional update plus delete/insert complete requirements and audit in one transaction. It retains name/year and bumps revision; no append or selective update. The general template mutation action does not expose this entry point. A stale/replayed token, activation, Historical transition or authority loss rejects the import. No new lock order, schema, tables, migration changes, permanent workbook storage or import-history infrastructure.

Audit `Research Milestone Template Requirements Imported` records actor via the existing log contract, template, old/new revision, initial/replacement intent, old/new counts and content digest. Audit failure rolls back replacement. Unconfirmed outcomes instruct reload and inspection of Draft/Activity Log before deliberate retry; no automatic retry. Successful write acknowledgment survives cache-revalidation failure. The editor refetches after success and remains individually editable. Active/Historical templates expose no import control; activation remains separate and guarded. No assigned milestone, paper, attempt, institutional deadline or prior verification is modified. Runtime privileges are the existing Draft template UPDATE, requirement DELETE/INSERT/SELECT and audit/sequence permissions; no added grants.

### RT-B.1 validation and remaining limits

- **18/18 Tracker import checks PASS**: actual ExcelJS workbook generation/parsing, structure/limits/dates/unsafe values, preview and signed confirmation, replacement/stale/authority guards, correctly signed invalid-workbook reparse, route headers, cache acknowledgment, transactional service doubles and actual repository SQL against a rollback double. These are offline tests, not PostgreSQL execution.
- **26/26 existing Admin bulk-import regression checks PASS** after the narrow shared-preflight export. **4/4 affected template lifecycle/guard checks PASS**. Unrelated RT-B suites/builds were not repeated; earlier RT-B evidence above remains classified as recorded.
- Cumulative TypeScript and focused ESLint PASS. Initial typecheck identified a symbol-to-string diagnostic formatter, corrected with explicit String conversion. Final focused unit checks include the readable row-label refinement. Documentation references, whitespace and preservation checks are verified at finalization.
- Bounded actual-component UI harness PASS with mocked actions: download, invalid-row blocking, required replacement confirmations, exact confirmation fields, refreshed existing requirement editor, Escape, 1280px Light/360px Dark overflow. Screenshots inspected. Initial editor locator was corrected to its existing fieldset/Title label; no product change was needed. Sandbox ancestor-directory access blocked esbuild before startup; authorized outside-sandbox execution ran the intercepted-network harness.
- Evidence remains in ignored `test-results/rt-b1-unit.log`, `rt-b1-final-unit.log`, `rt-b1-template-regression.log` and `rt-b1-ui/`. No credentials or real manuscript/student data were used.
- NOT TESTED: real PostgreSQL replacement/ACL/FK behavior and rollback, independent-connection edit/import/activation/designation races, signed-in route/action integration, desktop Excel application round-trip, hosted/mobile/physical-device and owner acceptance. Strict safe XLSX features/physical dimensions may reject advanced or heavily formatted workbooks; use the blank download and supported plain values. No local blocker or new schema decision is known. Migration 0030 remains unexecuted; activationReady=false remains enforced. Integrated independent review is next; this checkpoint authorizes no RT-C work.

## RT-B.2 Active progress read-scope correction (2026-12-01)

Owner-provided integrated Copilot review reported one High finding: archived-read eligibility was mixed into resource read-only state. No additional confirmed blocking findings were reported. This is the supplied review outcome, not a claim of a new independent audit or full post-correction approval.

Entry verified: feature/development, HEAD 1702f5a541c628aa1452cb17e163ca6a4f846c8b, 0 behind/1 ahead of recorded origin/feature/development (no fetch), empty index, 25 modified/20 new, zero deleted, +1427/-228. Existing RT-A/B/B.1 work remains local and preserved.

Live trace: research-progress.service.ts read calls repository.withPaper with archived-read eligibility true; it forwards scope.readOnly and derives canMutate from its negation. ResearchProgress uses these values for archive messaging and existing Student/Main controls. In the actual RT-B.2 entry tree, the repository's internal write guard used `group.status !== "active" || allowArchivedRead`, but its returned scope.readOnly already used `group.status !== "active"`. Thus the guard inconsistency was reproduced; the reported suppression of active UI controls was not reproduced. Before correction, six public read/authority cases passed and the added internal-guard consistency case failed with 'Archived progress is read-only.'

Correction: one repository location, two lines. Derive readOnly solely from group status, then return that same variable. Archived-read eligibility is no longer an input to the resource's read-only calculation. Existing admission checks, repeatable-read selection, account/designation/membership locks, submission-before-paper order, role-specific service authorization and all mutation/verification rules remain unchanged. No service or component override was added. Active Student and current Main reads return readOnly=false; archived current Main returns true; archived Student and unauthorized reads are denied. Default archived mutations and explicit archived-scope write attempts remain rejected server-side.

Exact RT-B.2 files: modified `lib/repositories/research-progress.repository.ts`, `docs/CURRENT.md` and this handoff; new `tests/rt-b2-read-scope.unit.cjs`, `tests/rt-b2-read-scope.browser.cjs`; zero deletions. All other entry-file hashes, including the approved specification, Excel import, templates, verification/deadline/progress/reporting code, schema and migration artifacts, are preserved.

Validation: **7/7 new regressions PASS** through the actual repository, actual current-Main locking helper and actual read service against a Drizzle SQL double; includes inactive/role/designation/membership/foreign-paper/anonymous denials and both service/repository archived mutation denials. The internal guard probe is a synthetic audit operation in the double, never a real database write. Directly affected RT-B/R1 tests **24/24 PASS**, for **31/31 total**, zero failures/skips. One cumulative TypeScript check and focused ESLint PASS. Bounded component check PASS: actual ResearchProgress consumes serialized snapshots from these repository/service tests (source hashes checked), with only action transport mocked; active Student request and Main management/verification controls display, archive messaging appears only for archived Main and archived mutation controls stay hidden. All browser requests were intercepted; no live service was contacted. Documentation references, new/tracked-file whitespace and scope-preservation checks pass at finalization.

Evidence: ignored `test-results/rt-b2-before.log`, `rt-b2-after.log`, `rt-b2/read-snapshots.json`. No unrelated suites, full builds or architecture re-audit. Activation remains guarded (`activationReady=false`); migration 0030 remains unexecuted and unchanged from RT-B/B.1. No staging/commit/push, database/provider/Storage operations, deployment or RT-C work. PostgreSQL isolation/constraints/grants/independent-connection races, authenticated/hosted/device acceptance and independent post-correction review disposition remain outstanding. No additional local blocker was found within this targeted trace.

## RT-B.3 Integrated local finalization (2026-12-01)

The owner confirms integrated independent review is complete and accepts the scoped RT-B.2 correction report for local finalization. This disposition supersedes only the earlier pending local-review status; dated test evidence and operational limitations remain unchanged. Preserve the historical Copilot review with its single High-severity finding; do not relabel it as a subsequent PASS. Codex did not reproduce reported active-control suppression: the returned state already used group status, while the internal write guard mixed in archived-read eligibility. Both now share the group-status-derived calculation. The pre-correction internal-guard regression failed as expected; 7/7 new and 24/24 directly affected checks passed afterward. No additional blocking finding was confirmed within that targeted correction. No further Copilot review or subsequent independent PASS is claimed.

RT-B.3 entry: feature/development, HEAD/commit parent `1702f5a541c628aa1452cb17e163ca6a4f846c8b`, one ahead of recorded origin, empty index, 25 modified/22 new, zero deleted, +1534/-228. Finalization changes CURRENT and this handoff only; implementation and all other entry-file hashes are preserved. Commit message: `feat(research): complete tracker workflows and Excel template import`. Resulting SHA, exact 47-file committed inventory and clean-tree/index verification are reported after commit, not invented here.

Retain the separate evidence records above: RT-A's six corrected findings and original 26/26; RT-B's 48/48 and overlapping 37/37 delta; RT-B.1's 18/18, Admin 26/26 and affected template 4/4; RT-B.2's 7/7 new plus 24/24 affected (31/31). These are overlapping runs, not an additive total. Preserve their TypeScript/lint/offline schema and mocked component-browser provenance. No tests or builds were repeated for RT-B.3; only final inventory/hash, specification-delta, documentation reference and whitespace checks were performed.

The specification differs from the local RT-A baseline only by the owner-approved Excel Draft import subsection; other functional policies are preserved. Migration 0030 remains prepared but unexecuted. `activationReady=false` remains enforced. Runtime privileges, PostgreSQL constraints/history/ACL preservation, actual rollback and independent-connection races, signed-in/hosted/device/owner acceptance remain operationally unverified. Older incompatible writable releases must be excluded before activation. The existing guarded 30-entry operators are not automatically authorized for the pending 0030/31-entry source. No database connection, migration/grant, provider/Storage, remote fetch/push, deployment or Production operation occurred in this finalization.

**Next separately authorized checkpoint: RT-C.1 operational readiness.** Use the preserved minimum-privilege lists, migration/source compatibility limits and real-PostgreSQL cases in both RT-A/RT-B handoffs. Readiness and any later execution require their own scope; no RT-C implementation or operation starts from this local commit. The owner-accepted correction has no remaining local-finalization blocker; database and hosted acceptance remain outstanding.

## Student role-specific presentation — Option B (2026-12-02)

Locally implemented under the owner’s scoped UI assignment. **UI-06D remains OPEN; Tracker manual acceptance remains pending.** Earlier implementation/operational evidence above retains its date and provenance; this refinement performs no database, hosted or publication operation.

The Student route now mounts `StudentResearchTracker` instead of the institutional directory. Its hierarchy is heading, existing-style research project selector, selected paper’s progress ring/counts, then numbered milestone requirements. Cohort inputs/Apply, aggregate paper metrics, unconfigured-paper count and institutional list pagination are absent. The Main Adviser route, institutional component, cohort filters, queue and template-management files were not edited in this task; their pending owner refinements remain intact.

Reuse: `readResearchTrackerAction` supplies only currently authorized project choices in existing 25-paper batches. An explicit **Load more projects** control adds one bounded batch per request, deduplicating choices; no eager full-directory scan or new query is introduced. The existing 10,000-page validation ceiling remains. `?paper=` selection uses supplied authorized choices and canonical router navigation, including Back/Forward prop updates. A linked ID beyond the loaded batch waits for Load more; an ID absent after the final batch falls back to the first available project with an explanation. No ID grants authority. `ResearchProgress` remains the single paper-progress reader/action owner and gains an opt-in Student presentation; its default presentation remains unchanged. The exact accepted dashboard SVG/styles are extracted into `VerifiedMilestoneRing`, used by both the existing dashboard widget and Tracker, with no extra progress read.

Student progress uses unchanged `researchProgressSummary`, `milestoneCompleted`, `milestoneStatus` and `milestoneOverdue` against the service-supplied Manila date. It shows verified/configured counts, percentage, awaiting verification and independently overdue requirements. No projects, unconfigured milestones, configured zero verification and actual query failures have separate states; an unconfigured project renders no percentage ring. Repository ordering by display sequence then ID is preserved. Description/completion criteria use native expandable details; effective/baseline deadline, extension reason, verification type/status, independent overdue, evidence, pending notes and verification history/return feedback remain available. Shared dialogs, manual requests/resubmission, Approved evidence linking/replacement, verification-reset warning, captured revisions and existing mutation/service authorization are unchanged. Themes and installed-PWA shell behavior are preserved in source; visible/device acceptance is NOT TESTED.

### Zero-paper investigation and limits

Source-confirmed: the previous Student route mounted `ResearchTracker main={false}`, which exposed institutional filters and summary. The directory repository requires a current active Student, membership in the paper’s group, active group status and matching supplied cohort filters. Papers are counted independently of milestone configuration through a left join; missing milestones or blocked template activation alone do **not** explain a zero authorized-paper count. The existing Student workspace uses the same active-group membership boundary. A successful zero result means no matching authorized active-group papers for that read. The precise earlier live-account cause (membership, group/paper state, filters or another runtime condition) is **NOT ESTABLISHED** without current account/data evidence. No database was accessed, records fabricated, permissions broadened or activation guard changed.

### GitHub reference comparison

- [Mantine Timeline styles](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/Timeline/Timeline.module.css) informed ordered requirement markers, compact vertical spacing and responsive item bodies. Retain the local semantic ordered list instead of installing a timeline library. Latest inspected file activity: [d43c757, 2026-03-31](https://github.com/mantinedev/mantine/commit/d43c757d99a5fc85d651a80804517739ede4f591).
- [Radix Accordion source](https://github.com/radix-ui/primitives/blob/main/packages/react/accordion/src/accordion.tsx) informed collapsed detail/trigger separation and explicit accessible disclosure. Local native `details`/`summary` is sufficient; no custom accordion keyboard engine is needed. File maintenance was inspected in the preceding owner accordion research: [6d5838b, 2026-10-12](https://github.com/radix-ui/primitives/commit/6d5838b754ced22597b874aea58e4c28592abbeb).

Both repositories have MIT licenses verified in the session’s GitHub research. No external source was copied or dependency added; references inform presentation only. Local Student dashboard/submission patterns remain the direct selector/ring implementation reference.

### Focused verification and exact task inventory

- TypeScript `tsc --noEmit --incremental false`: PASS.
- Focused ESLint on the changed TS/TSX and new test: PASS.
- `node --test tests/student-tracker-presentation.unit.cjs`: **6/6 PASS**. Pure selection/merge and actual-component SSR with seeded hook state cover authorized choices/continuation, role-specific omissions, empty/error states, unconfigured versus configured zero, verified/effective-deadline counts, existing returned/evidence controls and the default progress presentation. Hooks/actions are stubbed; this does not establish effects, interactive browser navigation, live permissions or mutation execution. The sandbox initially blocked esbuild ancestor-path resolution; the same bounded offline test ran successfully outside that filesystem restriction. One assertion was corrected for SSR’s `dateTime` attribute capitalization.
- Documentation references/whitespace: PASS. No browser automation, database verification, comprehensive regression suite or full application build was run. Owner/manual and hosted/device acceptance remain NOT TESTED.

Exact task-changed files:

```text
M app/dashboard/student/tracker/page.tsx
M components/dashboard/research-progress.tsx
M components/dashboard/research-progress-widget.tsx
N components/dashboard/student-research-tracker.tsx
N components/dashboard/student-research-tracker.module.css
N components/dashboard/verified-milestone-ring.tsx
N lib/student-tracker-view.ts
N tests/student-tracker-presentation.unit.cjs
M docs/RT_B_IMPLEMENTATION_HANDOFF.md
M docs/CURRENT.md
M docs/UI_06D_MAIN_ADVISER_HANDOFF.md (already untracked at entry)
```

Final Git checkpoint: `feature/development`, HEAD `3e62ecb691e85af3fa5842ca790c15a619fc1ab4`, empty index; entire worktree **76 modified tracked files / 42 untracked entries**, including all pre-existing pending work. No staging, commit, push, deployment or hosted operation. Stop after this report; UI-06D and Tracker manual acceptance remain open.
