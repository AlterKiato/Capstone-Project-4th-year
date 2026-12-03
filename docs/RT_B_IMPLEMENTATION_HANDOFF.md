# RT-B Integrated Research Tracker Implementation Handoff

Updated: 2026-12-03 (Asia/Manila). The Excel-first correction below supersedes older manual-creation and empty-Draft prerequisites; historical evidence retains its provenance. Local acceptance is complete as recorded below; hosted acceptance remains outstanding.

## Local acceptance closure (2026-12-03)

Research Tracker local functional acceptance and RT-OPT local acceptance are **COMPLETE / OWNER-REPORTED PASS**. This checkpoint supersedes earlier pending local-acceptance and remaining-local-test statements below; their original source, offline and persisted evidence remains historical evidence.

| Owner-reported local checklist | PASS | FAIL | NOT TESTED |
| --- | ---: | ---: | ---: |
| Tracker Stage 1 | 10 | 0 | 0 |
| RT-OPT corrective acceptance FIX-01 through FIX-06 | 6 | 0 | 0 |
| Final Tracker acceptance RT-F01 through RT-F18 | 18 | 0 | 0 |
| Announcement acceptance ANN-04 (previously recorded) | 18 | 0 | 0 |

The owner reports no outstanding defects or observations. Final Tracker coverage includes Student navigation, quick milestone actions, independent PDF submission, dirty-state protection, Approved manuscript linking, explicit verification, evidence replacement, targeted and direct manual verification, contextual review links, deadline extensions, independent overdue indicators, archive restrictions, consistent progress, role boundaries and Light/Dark usability. Individual checklist wording beyond the supplied IDs/coverage was not supplied; these are owner-reported local results, not newly executed automated or database checks.

Legacy-paper manual testing remains **owner-waived / NOT TESTED**, outside those completed checklists. The hydrated import browser fixture remains **BLOCKED before launch by esbuild directory access denial**; owner acceptance does not turn that automation into PASS. Broader mobile/installed-PWA, hosted acceptance and existing operational limits remain outstanding. UI-06D hosted acceptance remains **PENDING / OPEN**.

The consolidated pending implementation includes Excel-first atomic Draft creation and replacement, namespace-compatible workbook handling with archive/security validation retained, Draft deletion with authorization/reference/revision protections, compact responsive import/template management, Student progress and revision-checklist refinements, recoverable PDF/remarks editing, contextual milestone sheets and Main targeted verification/review navigation. The seven post-review corrections below are retained. Signed preview binding, audit/history integrity, academic policy, explicit verification, future-paper-only assignment and default-off server-only local activation identity/ledger safeguards remain unchanged.

Local finalization inventory: verified entry branch `feature/development`, HEAD `a60f7e0a79860c6ebc9a643b7484aa75934498cb`, 42 modified tracked / 12 untracked files, empty index and three ahead of recorded origin (no fetch). All 54 entry-pending project files are included, plus the development-sequence and index documentation updates: **56 exact approved paths**. Private environment files, dependencies, generated artifacts, backups/receipts and migration/schema artifacts are excluded from staging; existing private environment and database source hashes are preserved. Only documentation-reference and staged-whitespace checks are run for this closure; prior verification is reused. The resulting commit/report owns the exact commit hash and diff statistics.

**Next checkpoint: separately authorized Preview operational preparation**, not publication or activation. Verify the consolidated 0029-to-0030-to-0031 upgrade plan and exact source/ledger pins, intended Preview target/identity/TLS, private backup/recovery readiness, minimum runtime privileges and incompatible-writer exclusion. Existing exact-source RT-C tooling rejects the expanded 0031 source; its guard must not be weakened or treated as a ready consolidated upgrade path. Local 0031 installation evidence does not establish Preview applied state or operational readiness. Credential/session handling, publication and owner-led hosted acceptance retain separate gates. No database/hosted operation, activation or repeated suite was performed for this closure; authorization ends after the local commit/report.

## RT-OPT practical workflow optimization (2026-12-03)

### Focused post-review corrections (2026-12-03)

All seven scoped findings are corrected locally. The template count subquery now explicitly qualifies the requirement template ID and outer template ID, and every library row uses the repository count; this supersedes the selected-template count workaround recorded below. The 160px mobile constraint targets only the progress ring. The Milestones sheet restores its actual invoking button, falling back to another available opener or the focusable project heading. Importer-specific mobile padding now wins against the Main Adviser dialog rule without changing other dialogs. Back restores focus to the upload metadata while retaining the selected workbook; redundant filename helper text is removed. The existing import browser fixture now expects dialog closure and automatic Draft selection, and expands the requirement editor before inspecting it.

Focused evidence: **5/5 offline component/controller groups PASS**, including generated PostgreSQL-dialect SQL with explicit outer correlation. That generated count SQL returns **0 / 2 / 6** for three synthetic templates in built-in Node SQLite memory only; this is offline query evidence, not PostgreSQL/runtime acceptance (the count fixture requires a Node runtime supporting `node:sqlite`). TypeScript and affected ESLint PASS. Synthetic SSR-to-Chromium layouts with the Main Adviser stylesheet loaded after importer styles PASS at 1280px and 390px: 1120px desktop Review, 14px mobile padding, stationary visible footer during body scrolling, no horizontal overflow, and a 358px mobile quick-summary width. Focus callbacks/effects pass offline; hydrated keyboard and OS picker behavior remain NOT TESTED. The updated existing browser fixture was attempted once but blocked before launch by esbuild directory access denial (`Cannot read directory "../../..": Access is denied`); no successful hydrated import is claimed.

Existing [Primer Dialog](https://github.com/primer/react/blob/main/packages/react/src/Dialog/Dialog.tsx) and [PatternFly expandable-table](https://github.com/patternfly/patternfly-react/blob/main/packages/react-table/src/components/Table/examples/TableExpandable.tsx) patterns are reused. No new dependency, schema, school-year rollover, post-submission shortcut or academic-policy change. Excel-first creation/replacement, signed confirmation, atomic imports, Draft lifecycle/deletion, project/unsaved context, explicit verification and activation safeguards remain unchanged. Owner acceptance must still cover both sheet openers/fallback, Back focus/file retention, mobile Main import/replacement scrolling and save-close-selected-Draft behavior. Tracker acceptance and UI-06D remain **OPEN**; no academic/database/hosted operations, staging or commit.

Template tab restructure (2026-12-03): compact header actions and activation-readiness disclosure replace the full-width banner/stacked cards. A selectable template library with local pagination sits beside the selected template on desktop and stacks above it on smaller screens. Selected name, lifecycle and year/revision/activation metadata appear once in the detail header; management actions precede compact requirement/deadline/verification rows. Description and completion criteria share expanded panels. The selected library count uses its loaded requirements, matching the detail count; other rows retain the existing bounded projection. The same authorized reads, selected-ID/import/revision behavior, explicit activation, Draft-only edit/replacement/deletion, mutation revisions and confirmation dialogs remain; management actions are disabled during selection loading. No service/query/schema or academic data changes.

Focused references: [Primer ActionList item](https://github.com/primer/react/blob/main/packages/react/src/ActionList/Item.tsx) for selected item/description hierarchy and button semantics; [PatternFly expandable table](https://github.com/patternfly/patternfly-react/blob/main/packages/react-table/src/components/Table/examples/TableExpandable.tsx) for compact aligned summaries with details. Existing MIT provenance applies; implemented with local semantic buttons/details, compact 44px controls and academic tokens, without copied code/dependencies. Existing offline revision/import-selection and Draft-only-delete confirmation checks PASS, plus synthetic controller checks for selection, guarded activation, lifecycle actions and selected counts. SSR-to-Chromium layouts inspected at 1440px Dark and 390px Light, including expanded mobile details: no horizontal overflow and all tested controls at least 44px. TypeScript's initial Date-to-HTML-attribute mismatch was corrected with ISO formatting; final TypeScript and affected ESLint PASS. These checks do not establish live-account, hydrated keyboard/focus, hosted/device or owner acceptance. RT-OPT and UI-06D remain OPEN; no mutations, staging or commit.

Institutional import dialog refinement (2026-12-03): supersedes the starting-year picker and three-screen review/confirmation presentation below. Upload now uses a full-school-year selector, defaulting to 2026-2027 at the current Manila date, nearby years and existing bounded template-list years; Other school year preserves access to any consecutive four-digit year without new queries or academic-section coupling. Upload is capped at 640px and Review at 1120px, with an 88dvh cap (90dvh mobile), persistent header/horizontal actions and body-only scrolling. The shared ResearchDialog layout is opt-in for this importer only; unrelated dialogs retain their layout/lifecycle. Both new import and Draft replacement use compact desktop table rows and stacked mobile rows, collapsed valid details, automatically expanded invalid details, one validation summary, and full-width description/criteria panels. Review includes existing explicit import/replacement checkboxes and submits the unchanged signed confirmation directly; no third confirmation screen. Back preserves mounted upload fields and the selected File while invalidating the preview/checkboxes. Read-only preview, strict parser/security, exact file/metadata/actor token binding, atomic creation/replacement, uncertain-result handling, current authorization and activation guards remain intact.

References inspected before editing: [Primer Dialog](https://github.com/primer/react/blob/main/packages/react/src/Dialog/Dialog.tsx) for separate body/header/footer and responsive widths, and [PatternFly expandable table](https://github.com/patternfly/patternfly-react/blob/main/packages/react-table/src/components/Table/examples/TableExpandable.tsx) for compact summary rows and full-width details; existing MIT provenance applies, with no copied code or dependencies. Three affected offline groups PASS: metadata feedback/action input, two-step confirmation/Back preservation/invalid-row expansion, and direct preview with imported requirements. TypeScript and affected ESLint PASS. Bounded synthetic SSR-to-Chromium layout checks PASS at 1280px Dark (640px upload; 1120px review) and 390px Light: header/footer remained inside the modal and stationary while content scrolled; actions horizontal and no horizontal overflow. Initial footer/fieldset and mobile caption defects were corrected and rechecked. These fixtures do not establish hydrated keyboard interactions, OS file-picker retention, live-account, physical-device/PWA or owner acceptance; the interactive browser fixture is updated but not executed. RT-OPT acceptance and UI-06D remain OPEN. No academic/database/hosted operations, staging or commit.

Excel preview feedback correction (2026-12-03): service evidence confirms `2022-2027` fails the consecutive-year metadata rule without writes. The import callback previously returned an empty dialog error while setting a separate message above all inputs; errors could be missed when scrolled to Preview. The RT-OPT link-navigation guard does not intercept this submit button. Preview failures now return the server message to the dialog's submit feedback, with opt-in error focus; native/file errors are shown beside the file controls and focused. Preview remains clickable to explain missing input. The existing school-year dropdowns are coupled to academic-section/cohort records, so import instead uses a native starting-year suggestion picker (common years plus direct four-digit entry, valid starts 1000–9998), with the consecutive end calculated automatically and the same metadata schema checked client/server. Shortened primary guidance; detailed workbook help remains optional. Reference comparison: existing record-backed dropdowns versus [Primer FormControl](https://github.com/primer/react/blob/main/packages/react/src/FormControl/FormControl.tsx) label/caption/error association (MIT provenance above); no copied code or dependency. Excel parser/security, read-only preview, exact workbook/metadata/actor confirmation, atomic creation/replacement and activation guards are unchanged.

TypeScript, affected ESLint and whitespace PASS. Two affected offline groups PASS: metadata/error propagation and valid direct preview with imported requirements. Covers missing/invalid inputs, exact `2022-2027` server rejection without writes, derived `2026-2027` reaching the existing action, actionable server feedback and no confirmation during preview. A bounded browser reproduction could not build because esbuild encountered a parent-directory access denial; no claim that the owner's exact unresponsive interaction or final focus/scroll behavior was browser-reproduced. The existing browser fixture is adjusted for enabled Preview/missing-file feedback but was not executed. Owner RT-OPT acceptance and UI-06D remain OPEN; no hosted or academic operations.

Student revision checklist follow-up (2026-12-03): compact correction/reference and response columns on desktop, stacked on mobile; numbered corrections, Pending/Addressed badges and version counts, concise response guidance, saved/unsaved cues and explicit read-only responses. Existing per-member responses, save action/revision payload, pending/uncertain locks, dirty-navigation guards and submission freezing are retained; Adviser presentation stays unchanged. [Primer FormControl](https://github.com/primer/react/blob/main/packages/react/src/FormControl/FormControl.tsx) informed associated labels/help and local validation messages (existing MIT provenance; no copied code or dependency). Focused synthetic component checks passed for pending/edit/save payload and dirty state, addressed/frozen read-only, and Adviser presentation; TypeScript and affected ESLint passed. Synthetic Chromium renders at 1280px Dark and 390px Light were inspected with no horizontal overflow and controls at least 44px. Final button styling adds explicit disabled, hover and focus states; CSS parsing and whitespace passed. No database or academic writes, staging or commit. Owner visual acceptance remains pending.

Student progress density follow-up (2026-12-03): smaller ring beside counts and next deadline; milestone title/deadline, status and explicit actions use compact desktop rows. Requirement details and verification history share available width, with tinted expanded content and responsive text columns; mobile stacks in reading order. Native disclosures, 44px controls, semantic tokens, all academic actions/history and quick-panel behavior are retained. Reference: [PatternFly compact expandable table](https://github.com/patternfly/patternfly-react/blob/main/packages/react-table/src/components/Table/examples/TableExpandable.tsx), inspected for compact summary rows and expanded content; existing MIT provenance below applies, no code copied or dependency added. TypeScript, affected ESLint and two focused offline Student component checks PASS (initial plain-Node invocation lacked the TypeScript loader; rerun with `--import tsx` passed). Bounded synthetic Chromium renders at 1280px Dark and 390px Light showed no horizontal overflow and no controls below 44px; expanded requirement/history content was inspected. The mobile summary was subsequently tightened by placing counts beneath the ring/title. Source and synthetic evidence do not establish live-account or device acceptance. Rendered owner acceptance remains pending; no academic or hosted operations.

Owner-directed Student follow-up (2026-12-03): removed the standalone research-project card, heading and repeated title/group. A compact borderless project selector, reload and submissions/feedback link retain context while moving Research Progress up. Reuses the focused Primer contextual-control references below and existing tokens; no workflow or data changes. Focused component ESLint and whitespace checks PASS; rendered owner acceptance remains pending.

Owner-authorized local implementation extends the complete pending checkout at `a60f7e0a79860c6ebc9a643b7484aa75934498cb`, `feature/development`: **21 modified tracked / 6 untracked files, empty index**, three ahead of recorded origin. No prior work was discarded. Stage 1 remains OWNER-REPORTED 10/10 PASS; the persisted evidence below is reused, not rerun. Tracker acceptance and UI-06D remain OPEN; legacy-paper manual testing remains owner-waived/NOT TESTED.

- **Student:** full Tracker uses compact ordered rows, next deadline and the accepted ring; equal baseline/effective dates and completed request controls are omitted, while returned feedback stays visible. Details, extension/verification history and completed-manuscript evidence replacement remain available. Submissions now has only History/Revisions, with a contextual Milestones sheet and optional View milestones after PDF success. The sheet loads only when opened and reuses ResearchProgress/current authorized reads/actions; its mutation form is embedded in the same overlay, with detailed history left in Tracker. It does not perform a milestone mutation after PDF submission. Dashboard progress links and legacy Progress hashes lead to Tracker; project selection updates URLs, preserving explicit context and unavailable-project guidance.
- **Main:** a compact responsive supervision table replaces paper cards. Queue shows concise workload text and opens the selected paper/milestone only after a current authorized detail read. The existing progress modal contains embedded Verify/Return forms with current revision/attempt IDs, criteria, request/evidence and server-derived paper/group identity. View/filter/page/paper/milestone context is encoded in URLs, pagination resets on view/filter changes, and an empty later queue page falls back. Dashboard queue links target the milestone. Review links preserve a validated same-paper Tracker return destination, including version switches; otherwise review offers a paper-level Tracker destination. Repeated header/metadata version fields were removed while PDF/selector/history identification remains.
- **Templates:** compact lifecycle/year/count rows, expandable requirements and collapsed editors; atomic import/replacement returns an optional compatible `templateId`, and revisions reuse their existing returned ID to select the new Draft. Count is projected in the existing bounded authorized list query. Existing Excel-first checks, confirmations, Delete Draft, explicit activation and immutability are retained.
- **Supporting changes:** existing Sheet has an opt-in contextual desktop/right/mobile-bottom presentation; its navigation default remains intact. ResearchDialog gains embedded rendering using the existing action, dirty/pending and uncertain-result controller. Scoped navigation guards protect mounted notes/revision-response forms on links, project changes, reload and Back/Forward; pending writes block departure. Rejected dirty traversal restores the current history state; accepted traversal loads its destination. No private draft persistence or automatic retry. Progress reads add paper/group identity from the already locked scope; no new identity query, privilege or academic authority. Read-layer optimization/caching remains deferred.

**Focused references, inspected before editing:** [Primer ActionMenu](https://github.com/primer/react/blob/main/packages/react/src/ActionMenu/ActionMenu.tsx) and [Dialog](https://github.com/primer/react/blob/main/packages/react/src/Dialog/Dialog.tsx): contextual actions, controlled overlays and focus; [MIT](https://github.com/primer/react/blob/main/LICENSE). [PatternFly expandable table](https://github.com/patternfly/patternfly-react/blob/main/packages/react-table/src/components/Table/examples/TableExpandable.tsx): stable record identity and structured expandable rows; [MIT](https://github.com/patternfly/patternfly-react/blob/main/LICENSE). [Moodle grading navigation](https://github.com/moodle/moodle/blob/main/public/mod/assign/templates/grading_navigation.mustache) and the previously inspected grading-app template: selected-record context beside review; GPL-3.0-or-later notices retained as reference provenance, no code copied. Primer progressive-disclosure/PatternFly guidance from the preceding analysis is reused. Canvas contextual-submission references were considered but add no needed pattern here; no Canvas implementation was adopted. No libraries, external code, AI features or overlay framework were introduced. DESIGN.md, bundled React guidance and local Web Interface Guidelines guided the scoped review.

**Verification:** 11/11 essential RT-OPT offline component/controller groups PASS: compact/returned/completed/unconfigured states, explicit evidence-replacement warning, current-detail targeted revisions and unavailable targets, quick-sheet isolation/guard/focus callback, post-PDF independence, legacy links, queue/table/filter/page handling, returned Draft selection, safe return URLs, embedded-form dirty/pending/uncertain behavior and rejected Back traversal. Initial fixture failures were corrected (SSR attribute order and missing browser/module doubles); a TypeScript response-union narrowing issue was corrected. Cumulative TypeScript (`--noEmit --incremental false`), focused ESLint including the affected final delta, **56 local documentation references** and tracked/new-file whitespace PASS. The former Progress-tab fixture is adapted to History/Revisions; its esbuild/browser path was not executed. No repeated PostgreSQL/comprehensive suite, build, database/Storage operation, actual submission/verification/template mutation or hosted operation. Offline callbacks/SSR do not establish rendered browser/PWA acceptance.

**Remaining owner acceptance:** desktop/mobile Light/Dark row/table/sheet readability; keyboard/focus/dirty cancellation, Back/Forward and unavailable-project handling; quick request/return/resubmit/evidence replacement and post-PDF optional shortcut; targeted current/stale queue actions, page-empty fallback and manuscript return context; import/revision selection and existing lifecycle/deletion protections. Reuse the accepted Stage 1 and persisted workflows; do not restart broad testing or claim waived legacy coverage passed. No automatic next phase/publication.

### Exact RT-OPT changed files

```text
app/dashboard/adviser/page.tsx
app/dashboard/adviser/tracker/page.tsx
app/dashboard/adviser/submissions/[submissionId]/page.tsx
app/dashboard/adviser/submissions/SubmissionVersionNavigator.tsx
components/dashboard/research-dialog.tsx
components/dashboard/research-progress-widget.tsx
components/dashboard/research-progress.tsx
components/dashboard/research-tracker.tsx
components/dashboard/research-tracker.module.css
components/dashboard/research-tracker-import.tsx
components/dashboard/research-tracker-templates.tsx
components/dashboard/revision-checklist.tsx
components/dashboard/student-progress-widgets.tsx
components/dashboard/student-research.tsx
components/dashboard/student-research-tracker.tsx
components/dashboard/student-research-tracker.module.css
components/dashboard/tracker-progress-dialog.tsx
components/dashboard/quick-milestone-panel.tsx (new)
components/dashboard/research-navigation-guard.tsx (new)
components/ui/sheet.tsx
components/ui/sheet.module.css
lib/repositories/research-progress.repository.ts
lib/repositories/research-milestone-template.repository.ts
lib/services/research-progress.service.ts
lib/services/research-milestone-template.service.ts
lib/research-progress.ts
lib/research-tracker-import/types.ts
lib/utils/research-navigation.ts (new)
lib/utils/tracker-navigation.ts (new)
tests/rt-opt-workflow.unit.cjs (new)
tests/student-submission-tabs.unit.cjs
docs/RESEARCH_TRACKER_DEVELOPMENT_SPEC.md
docs/RT_B_IMPLEMENTATION_HANDOFF.md
docs/CURRENT.md
```

Preservation checkpoint: all 27 entry-pending paths remain; 18 are byte-identical and nine were deliberately extended. Prior PDF recovery files, RT-C runbook, activation helper/guard test, workbook normalization and migration/dependency artifacts were not changed. Cumulative tree is 41 modified tracked / 11 untracked files, empty index and unchanged HEAD, three ahead of recorded origin; no fetch/staging/commit. This inventory is task-specific; cumulative pending changes include earlier authorized work.

## Owner manual evidence review (2026-12-03)

**Stage 1: OWNER-REPORTED 10/10 PASS.** This supersedes earlier instructions to restart Stage 1 and earlier Stage-1-open statements for that checklist. The individual ten checklist results were not supplied in this review, so do not attribute every later refinement to those ten passes. Overall Tracker acceptance and UI-06D remain OPEN. Existing legacy-paper manual testing is explicitly **WAIVED by the owner / NOT TESTED**, never manually passed; preserved isolated/source evidence is unchanged.

### Actual persisted local evidence

Bounded SELECT-only inspection used validated development/direct loopback configuration, DNS restricted to loopback, live identity `thesishs_ai`, `::1:5432`, cluster `7652422818440234372`, OID `16387`, and the exact 32-entry migration manifest through 0031. Transactions were explicitly read-only with timeouts; no row locks, academic writes, Storage/PDF reads or hosted connections. Existing local `postgres` superuser exception remains, not minimum-role evidence. Snapshot: approximately **2026-12-03 03:29 Asia/Manila**. Read only the named paper/group, assigned template, associated members/Main, submissions, feedback/revisions, attempts and matching audits; no credentials/contact data or full feedback/verification notes are reproduced here.

- **Identity and assignment:** Student 346 matches the owner label `testing accounts`, is active and leads active group 137 (`another test group`, 2026-2027); current active Main Adviser is 5. Paper **167**, `STEM TESTING TITLE`, points to template **2**, `Grade 12 Research Requirements`, revision **1**, currently Active. Activation **02:52:30.899**, paper creation **02:53:38.033**, assignment **02:53:38.045** (December 3, Manila): creation followed activation by approximately 67 seconds. All six distinct requirement snapshots match template title/type/sequence/baseline and share the paper's creation stamp. The assignment audit explicitly records requirements assigned, corroborating automatic creation rather than later manual additions.
- **Manuscript history:** submission **199/v1** at **03:09:28**, official Main feedback **93** at **03:13:19**; submission **200/v2** at **03:17:01**, official Main feedback **94** at **03:18:51**. Both submissions, both feedback decisions and the paper currently read **Revision Required**. v2 has two structured correction items (**3, 4**); no structured correction items exist for v1, and no associated Student revision responses/frozen responses are present. This confirms version/review history, not completed correction-response acceptance or Approved evidence.
- **Manual workflow:** milestone **1 / Research Topic Approval** has attempt **1** requested by Student 346 at **03:10:09**, Returned by Main 5 at **03:14:16** with a nonempty reason; attempt **2** requested at **03:17:50**, Resolved by Main 5 at **03:19:21** with nonempty verification notes. Current attempt pointer 2, verifier/time and resolved-at/by agree exactly. Milestone revision advanced **0 -> 1 -> 2 -> 3 -> 4**, with both attempts retained. This demonstrates request, return, resubmission and resolution; direct verification without a Student request is not evidenced.

| Milestone / type | Current status | Baseline = effective deadline | Evidence |
| --- | --- | --- | --- |
| 1 Topic Approval / manual | Completed | 2026-12-04 | Resolved attempt 2; Main 5 |
| 2 Research Proposal / manuscript | Pending | 2026-12-18 | None linked |
| 3 Instrument Validation / manual | Pending | 2027-01-08 | No attempt |
| 4 Data Gathering / manual | Pending | 2027-01-29 | No attempt |
| 5 Final Research Manuscript / manuscript | Pending | 2027-02-19 | None linked |
| 6 Final Defense / manual | Pending | 2027-03-12 | No attempt |

All six have no deadline extension metadata; all submission evidence associations are null. Consequently v1/v2 Revision Required does **not** make the unlinked manuscript milestones Revision Required: those milestones remain Pending. No manuscript milestone is completed merely because a submission exists.

**Progress and queue consistency:** evaluating the existing shared JavaScript completion/status/summary functions against these persisted records and executing the actual shared SQL completion/awaiting predicates scoped to paper 167 agree for every milestone: **1/6 completed, 16.666…%, displayed 17%; 0 awaiting, 0 overdue as of December 3; next incomplete deadline is Research Proposal, December 18**. There are no Pending attempts, and the Main queue predicate selects no items for this paper. Student membership/current Main authority and active group are confirmed; this establishes data/calculation consistency for both consumers, not a fresh signed-in UI/HTTP or whole-institution aggregate acceptance run. The owner's displayed 1/6 and 17% independently agrees with the persisted calculation.

**Relevant audit IDs:** **203** Excel import (six requirements, exact supplied workbook hash), **204** activation, **205** automatic paper assignment, **206/211** v1/v2 creation, **209/214** official Revision Required decisions, **207/210/212/215** manual request/return/resubmission/verification. Audit transaction-start timestamps can slightly precede the within-transaction event timestamp. Naive timestamp columns are mixed by existing contract: paper/audit defaults follow the observed database `Asia/Kuala_Lumpur` zone (UTC+8, same offset as Manila); successful submission/feedback stamps use UTC-naive values. The chronology above normalizes these explicitly; driver-serialized naive Date values were not compared blindly. No timestamp/data repair was made.

### Pending source review and remaining acceptance

Inspected the current pending diff and new files without changing implementation: Excel-only direct atomic Draft/requirement/audit creation, actor/workbook/metadata/request-bound confirmation and duplicate protection; valid SpreadsheetML namespace normalization with original and normalized archive checks; retained existing-ID detail editing and explicit Excel replacement/revision/activation; Main-only, revision-checked, unreferenced atomic Delete Draft; pinned default-off server-only local activation with hosted guards; borderless Student PDF dialog, compact actions and confirmed-cancellation-based PDF/remarks editing. Historical focused results remain attributed to their original runs; no suite/build was repeated here. Source presence does not establish owner acceptance of each refinement, failed-import rollback, destructive deletion or hosted safeguards in a browser. No relevant deletion/extension/evidence-link audit was present in this named paper/template evidence.

Remaining owner checks, to the extent not already explicitly covered by the Stage 1 checklist (do not replay its accepted ten checks):

1. **Manuscript evidence lifecycle:** officially Approved same-paper evidence, link -> awaiting queue -> explicit Main verification; replacement warning and verification reset. Neither current manuscript is Approved/linked.
2. **Deadline/overdue and archived/read-only presentation:** one authorized extension and preserved baseline/reason; overdue behavior; archived access/read-only restrictions. No extension, overdue or archive case exists in this snapshot.
3. **Other manual/authority UI paths:** direct Main manual verification without a request; visible pending queue entry and post-resolution refresh; appropriate Student/ordinary-Adviser restrictions and stale/uncertain guidance where not yet accepted. Current empty-queue SQL consistency and completed return/resubmit history do not prove these UI states.
4. **Later refinements, only if outside Stage 1's accepted scope:** owner-visible Draft replacement/revision/Delete Draft protections and PDF/remarks change/recovery. The 10/10 report does not identify which of these were included; do not assign invented passes. Revision-response entry/freezing is also not demonstrated by the two empty-response histories.

Legacy-paper manual coverage is waived, not a remaining required owner test. Hosted/physical-device and Preview operational readiness retain their separate existing gates; no hosted acceptance or publication is authorized. This review changes only this handoff and CURRENT.md; all other pending bytes are preserved.

## Excel-first creation and workbook compatibility correction (2026-12-03)

Owner decision: new institutional templates are Excel-only. The Templates page now exposes **Import Excel** and **Download Excel template**; the import dialog collects name/year, uploads, previews, confirms and saves. No empty Draft prerequisite. Existing Drafts use **Replace from Excel**, with the existing full-replacement warning. Optional Workbook help replaces lengthy always-visible instructions. Existing requirement details/removal/reordering and Draft revisions remain; individual addition and the public `operation=create` schema/service branch are removed. Manual edits must use unique IDs belonging to the selected Draft, so a forged payload cannot add requirements. Legacy individual paper milestones are untouched. The [approved specification](RESEARCH_TRACKER_DEVELOPMENT_SPEC.md#excel-first-template-creation--revised-owner-policy-2026-12-03) owns this revised contract.

### Confirmed workbook failure

Reproduced against the owner's exact `RT template/Research_Tracker_Template_Filled.xlsx`: **4,583 bytes**, SHA-256 `714bb10b72638681ff85027dda999d392e9528020174520eecfc34262d9d2b0b`. Original ZIP/XML security inspection passed. ExcelJS 4.4 then threw `Cannot read properties of undefined (reading 'sheets')`; the wrapper translated that to the reported malformed/unsupported message. Both workbook and worksheet XML use valid `x:`-prefixed SpreadsheetML elements. The installed/upstream [WorkbookXform](https://github.com/exceljs/exceljs/blob/v4.4.0/lib/xlsx/xform/book/workbook-xform.js) and [WorksheetXform](https://github.com/exceljs/exceljs/blob/v4.4.0/lib/xlsx/xform/sheet/worksheet-xform.js) compare qualified `node.name` values, so the prefix prevents expected recognition. This was an XML namespace compatibility defect, not evidence of malformed requirements or a failing security envelope.

The Tracker-only adapter now parses namespace URIs and serializes standard SpreadsheetML elements/relationship attributes into names understood by ExcelJS, after original archive inspection. It rechecks the normalized archive before loading it. ZIP local/central agreement, CRC, allowed package parts, encryption/expansion/XML limits, external-link/macro/advanced-feature restrictions, formulas/rich values, strict headers and 200-row/1-MiB limits remain. Formula/rich content is never stripped to obtain acceptance. Unsupported namespace/invalid XML errors are actionable. The shared Academic Sections importer is unchanged. The exact workbook now yields **6 valid requirements, 0 row errors**; original bytes are unchanged and no workbook/academic content was copied into Git.

### Atomic save and confirmation integrity

Preview performs no template/requirement/audit write and needs no existing template read for creation. A 15-minute signed confirmation binds mode, normalized name/year, exact original workbook SHA-256, actor and server-generated UUID request identity. Confirmation rechecks authority, signature/expiry, metadata/content and every requirement. An internal service then uses the existing `withOwner` transaction/account/designation locks to create the Draft and all requirements and append its audit. Any requirement/audit failure rolls back the whole creation.

The UUID is stored as an audit marker, not a new schema column. Under the existing actor lock, the repository checks that actor's template-creation audit records before saving, preventing duplicate same-token creation, including serialized concurrent confirmations. This requires existing activity-log SELECT in addition to INSERT; no grants or roles were changed. Failed acknowledgements are reported uncertain and never automatically retried. Draft replacement retains its revision/count/year/state and explicit replacement binding. Active/Historical immutability, single-active lifecycle, explicit activation and future-matching-paper assignment/no backfill remain unchanged. The pending RT-C.3B local-only activation checks/private setting are preserved.

### Focused evidence and limits

- **9/9 new focused offline groups PASS** across the initial run and affected additions/reruns: direct read-only preview/atomic save; invalid input without writes; creation rollback; content/metadata/actor/mode/expiry binding; same-token replay/concurrency doubles; authorization/manual-add denial and valid detail edits; prefixed XML/formula/namespace cases; actual repository creation/audit rollback on a transaction double; actual-component SSR/direct metadata preview and removed controls. A dialog-title assertion was corrected to inspect the SSR stub's captured title prop; this was a test-harness assertion issue, not an application defect.
- **18/18 existing focused Excel-import groups PASS**, including Draft replacement/stale-token/authority/audit rollback, formula/rich-value/ZIP protections, row bounds and dates. This affected import suite was reused; comprehensive Tracker/PostgreSQL/browser suites were not repeated.
- **7/7 RT-C.3B offline guard groups PASS** after service/UI integration changes. No template activation occurred. Runtime PostgreSQL authority/concurrency and browser/session/device evidence are not inferred from these doubles/SSR checks.
- Final TypeScript `tsc --noEmit --incremental false`, focused ESLint on the 14 task-changed TS/TSX/CJS files, changed-line/new-file whitespace and **50 local documentation references: PASS**. The prior RT-C.3B runbook, import unit file, activation helper and guard test remain byte-identical to task entry; five overlapping pending files were deliberately extended. Every prior pending path remains present; migration/dependency artifacts and the private local setting are preserved. Final tree includes 17 modified tracked files and four untracked files (including prior pending work), with empty index and unchanged HEAD; nothing was staged or committed.
- Foundation/disposable/browser fixtures were narrowly adapted to retained internal fixture creation, existing requirement IDs and replacement/edit controls. These adaptations preserve reusable assets; the broader suites/disposable harness were not executed and establish no new PostgreSQL/browser PASS.
- No database connection, schema/migration/dependency/environment change, real template creation, seeding, hosted/provider operation, staging, commit, push or deployment. Source entry HEAD remains `a60f7e0a79860c6ebc9a643b7484aa75934498cb`; all prior pending work is retained.

UI reference comparison (2026-12-03): [Mantine FileInput](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/FileInput/FileInput.tsx) for labeled single-file selection, filename/state and concise associated guidance; [MIT license](https://github.com/mantinedev/mantine/blob/master/LICENSE) inspected. Retain native input, ResearchDialog, existing tokens and optional native details; no external UI source copied or package installed. Current maintenance/security certification was not established. Bundled React guidance and installed Next server/client-boundary guidance were applied; no redesign or Anti-Slop rules.

**Restart Stage 1 owner manual acceptance** after restarting the development server (`Ctrl+C`, then the existing `npm.cmd run dev`). Replace the prior manual empty-Draft creation check with Import Excel -> name/year/workbook -> preview -> Save template. Saving must leave a nonempty Draft; activation remains a separate explicit owner action. Existing papers are not backfilled. Tracker manual/hosted acceptance and UI-06D remain OPEN; no acceptance begins automatically.

## Draft template deletion (2026-12-03)

Added a compact destructive-outline **Delete Draft** beside Draft management actions. The existing ResearchDialog identifies name/year and requirement count, warns that deletion cannot be undone, and puts Cancel first with safe initial focus. Success resets the directory to page 1, clears selection and reloads. No delete control is exposed for Active/Historical templates. The strict public mutation accepts only operation, ID and expected revision; current account/Main designation locks, template row lock and revision check enforce authority independently of the client.

The repository rejects non-Drafts and paper/milestone references (including references through owned requirement IDs), deletes only owned requirements before the conditionally matched Draft, then records the deletion audit in the same owner transaction. Empty/populated Drafts and independent Draft revisions are supported. Validated RESTRICT foreign keys provide a final race safeguard; child, parent or audit failure rolls back the entire deletion. Prior audits, other templates, papers, milestones and activation code are preserved. Unknown outcomes require reload/inspection and are never automatically retried.

**Read-only local inspection:** validated direct loopback configuration and actual identity matched `thesishs_ai`, `::1:5432`, cluster `7652422818440234372`, OID `16387`. Relevant paper/template, milestone/template-requirement and requirement/template foreign keys are validated RESTRICT constraints. Existing local runtime `postgres` has template/requirement DELETE, reference-read and audit-insert/sequence rights through its recorded superuser exception; this is not least-privilege runtime evidence. No schema migration is required. A future minimum-role runtime needs explicit DELETE on `research_milestone_templates`; the historical Tracker grant manifest lacks that right (requirement DELETE already exists). No grants, historical operator manifests or hosted settings were changed.

**Focused evidence:** `tests/rt-b1-delete-draft.unit.cjs` **5/5 offline groups PASS**: empty/populated revision Draft success and preservation; wrong-role/lost authority/invalid/stale requests; Active/Historical/paper/both milestone-reference paths; child/FK, parent-condition and audit rollback with no retry; actual-component SSR confirmation/action/selection reset. These use the actual service/repository with a transaction double and establish no new PostgreSQL mutation, concurrency, browser or owner acceptance evidence. TypeScript (`--noEmit --incremental false`), affected ESLint (four TS/TSX source files and the new test), tracked/new-test whitespace and **52 local documentation references PASS**. All 21 entry-pending paths remain present; the 14 nonoverlapping files are byte-identical, and seven overlapping files were deliberately extended. Final tree: 18 modified tracked files and five untracked files, empty index, unchanged HEAD `a60f7e0a79860c6ebc9a643b7484aa75934498cb`. No actual template deletion, academic mutation, migration, grant, comprehensive suite, staging, commit or hosted operation occurred. Stage 1 manual acceptance and UI-06D remain OPEN.

Focused UI references: [Radix AlertDialog source](https://github.com/radix-ui/primitives/blob/main/packages/react/alert-dialog/src/alert-dialog.tsx) for explicit destructive confirmation and safe Cancel focus; [MIT license](https://github.com/radix-ui/primitives/blob/main/LICENSE) inspected. [Mantine Modal source](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/Modal/Modal.tsx) for titled modal/focus restoration; [MIT license](https://github.com/mantinedev/mantine/blob/master/LICENSE) inspected. Reused local ResearchDialog and destructive-outline token patterns; no external code/dependency copied or maintenance certification inferred.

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
