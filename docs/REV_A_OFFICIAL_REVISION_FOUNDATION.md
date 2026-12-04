# REV-A — Official Revision Foundation

Date: 2026-12-03 (Asia/Manila).

## Notes notebook presentation refinement (2026-12-04)

Owner-authorized Group Workspace Notes polish uses minimal notebook cards, a two-column/expanded full-width reading layout, compact accessible icon actions, single metadata footer and one visible revision-note label. NoteDialog retains the existing create/edit/link/delete/restore and conflict workflows, with scoped responsive sizing, icon Close, scrolling fields and persistent spaced footer, including the embedded revision-editor creation form. Optional compact bookmark presentation leaves the existing revision/correction contract intact. Creator-only permissions, project scoping, soft deletion, draft protection and uncertain-save handling remain unchanged.

Conceptual references: [Mantine Accordion](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/Accordion/Accordion.module.css), [Primer IconButton](https://github.com/primer/react/blob/main/packages/react/src/Button/IconButton.tsx) and [Primer Dialog](https://github.com/primer/react/blob/main/packages/react/src/Dialog/Dialog.tsx); inspected MIT licenses, no code copied or dependency added. [CURRENT](archive/checkpoints/CURRENT_2026-12-04_PRE_CONSOLIDATION.md#group-workspace-minimal-notebook-notes-2026-12-04) owns the focused TypeScript/ESLint/three-check and synthetic browser evidence. Owner acceptance of this presentation remains pending; physical mobile PWA remains deferred to Preview / NOT TESTED. Prior accepted functional totals are unchanged.

## Scope and baseline

Initial scope: local source implementation, additive migration generation, focused offline verification and documentation. Subsequent owner authorization completed the regular-local installation recorded below. No hosted/Storage/provider connections, full build, browser automation or Git publication. Preview preparation remains paused. REV-B owns the responsive focused editor, bookmark presentation, Notes reference panel and excerpt insertion; REV-C owns the Adviser overhaul.

Incoming baseline verified: `feature/development`, HEAD `8bec80b2b4f13a9ae3bb44fb0e66a741058d8a86`, empty index, four ahead/zero behind the recorded origin without fetch. Incoming STU-OPT: 21 modified tracked files (+194/-160) and three untracked files (186 lines), cumulative +380/-160. Preserve all incoming work. Owner acceptance is 15 PASS / 3 FAIL / 1 NOT TESTED, not independently reproduced: STU-11 contextual selection, STU-12 refresh/history and STU-13 dirty contextual navigation failed; push acceptance remains NOT TESTED. Revision-save reset/reveal was an additional owner observation.

## Implemented behavior

- One persistent Student-layout navigation guard protects anchors, push notifications and browser history. Applicable programmatic project/Workspace navigation uses the same confirmation helper. History entries preserve Next state and carry positions; rejected traversal returns with `history.go` rather than inserting an entry or truncating Forward history. API presence alone no longer disables fallback. The Student guard owns beforeunload protection; shared dialogs retain their own protection outside that boundary. Confirmed discard emits an actual revision-draft reset; pending operations block departure.
- Submissions reads normalized live URL project/version/feedback state, including repeated-parameter rejection. Tab/history state is shareable, and stable paper/correction identities retain drafts. Explicit unavailable targets never fall back to another project. Tracker and Dashboard context follow the same explicit-selection rule. Reveal scrolling depends on actual hash/paper navigation, not refreshed object identities.
- Response saving updates the acknowledged DTO locally without active-route revalidation. Validation, stale revision, closed cycle, unavailable authority and unknown outcomes are distinct. Drafts remain for comparison; unknown outcomes require a read before another attempt. Explicit discard resets actual inputs. No automatic retry or private browser draft persistence was introduced.
- A minimum existing-layout official-response interface replaces individual editing. Other correction drafts survive a save. It exposes reusable DTO, draft and submission-precondition contracts for REV-B; no full interface overhaul or Notes insertion was implemented.

## Official response contract and authority

`revision_group_responses` has a stable serial ID, unique correction item, bounded 2,000-character plain text, positive optimistic revision, creator/editor user IDs, created/updated timestamps and nullable frozen-submission FK. Restrictive FKs preserve history. Unique item identity provides one official response per group correction; paper/group/source version derive through the immutable correction/feedback/submission chain.

Current eligible Student, active group, current membership and paper relationship are rechecked under transaction locks. Managed groups reuse `managedGroupAuthority(...).canSubmitPdfs`, including the current eligible leader and existing delegates; legacy groups retain their established eligibility. Leader/account IDs are locked in ascending order before group/membership, then submission rows before paper. Only the exact latest Revision Required decision window permits editing. Other eligible group members read official responses. Main reads under current designation authority; Co-Adviser/Admin/Panel gain no editing authority.

`revision_responses` is preserved. The new mutation path never inserts or edits individual text. Historical visibility remains own-only for Students and across authors for Main. Existing legacy freezing is retained. No merge, promotion, author substitution, backfill or authoritative selection from old responses occurs. Official responses start empty even for an already-pending round.

## Submission gate and atomicity

Resolve the highest existing numeric manuscript version and its single official Revision Required decision. First submissions and eligible revised submissions without structured corrections bypass completion requirements. Ambiguous/missing decisions for a Revision Required manuscript fail closed. Older correction sets are not substituted for the immediately preceding manuscript.

The client opens upload directly for a complete saved set. Incomplete sets open Revisions. Dirty inputs require Save / Discard / Stay; unknown saves require reconciliation. The existing upload dialog receives source-submission/feedback identity and an exact item/revision vector. These are concurrency preconditions, never authority.

Both upload-intent `submit` and retained legacy `createSubmission` independently recheck current scope, version eligibility, decision/correction set, completeness, exact revision vector and frozen state inside their existing paper transaction. Missing metadata cannot bypass a structured round. Successful persistence inserts the next manuscript, freezes applicable official responses to its ID, preserves historical individual freezing, writes audit records and completes the intent where present in one transaction. Failure rolls back these database changes; separately saved responses survive upload failures/cancellation.

Direct-upload uncertain-commit reconciliation and object retention remain. The legacy service now retains the final PDF after persistence has been attempted when commit outcome cannot be established; it asks the owner to inspect history instead of deleting a possibly committed document or retrying automatically. This may leave an unreferenced object after a confirmed rollback; no cleanup operation was executed or newly authorized.

## Notes foundation

`task_notes.revision_submission_id` and `revision_item_id` are nullable. Neither means ordinary Note; submission alone means a general revision Note; both mean a correction-specific Note. A composite FK enforces submission/paper identity, an item FK preserves correction identity, and a CHECK requires a submission whenever an item is present. Services validate the exact current pending round and correction-to-feedback-to-submission relationship under the submission lock.

Creation may accept an association; the server resolves and validates its actual round. `markWorkspaceNoteRevisionAction` changes associations with creator-only ownership, active membership and expected-version checks. Null explicitly unmarks both fields. A historical link cannot silently move to another round: explicit unmark is required first. Ordinary Note editing, soft deletion/restoration and Task links remain independent.

`readWorkspaceRevisionReferencesAction` returns the authorized pending version/corrections and active same-paper Notes, prioritized by selected correction, general current-round association, then other Notes. Existing Note reads expose the additive association metadata. No Note content is included in Adviser payloads. REV-A itself built no bookmark UI or insertion controls; the subsequent REV-B section records their implementation.

## Adviser compatibility

The existing Revisions tab adds a read-only preceding-response section while reviewing the subsequent manuscript. It reads official responses by `frozen_by_submission_id` equal to the manuscript under review and includes original reviewed version, correction/reference, frozen text and creator/editor attribution. New draft corrections remain separate. Existing correction creation, evaluation, official decisions and private Co-Adviser workflows are preserved.

## Migration identities and minimum privileges

Artifact: `db/migrations/0032_official_revision_foundation.sql`; journal idx 32, version 7, when `1796308689875`, tag `0032_official_revision_foundation`, breakpoints true. Snapshot ID `8ca54e3d-d6b8-42d8-8ae5-a25fae3a0a6a`; previous ID `8dbc4288-62de-446b-ad0d-b5f3c2b9ac30`.

SHA-256:

| Artifact | Digest |
| --- | --- |
| 0032 SQL | `66676abfab7a72d12a2e5b94c99c2d9309eee3286909e7cf370c58681349f0d4` |
| 0032 snapshot | `e7a8abf0504c1dfd512c80924c590f652ba3d30c0817618abd2fce35af2c91b5` |
| Journal | `faadf9b770d40c54265ad35c395e8b64dbcce52ed6e5178770cd17aecaee8b03` |

The migration creates one table, four restrictive FKs, its primary/unique indexes and three supporting indexes; adds two nullable Note columns, two FKs, one CHECK and two supporting indexes. It contains no data conversion, backfill, grant, destructive SQL or Task schema change. All preceding SQL/snapshots and original journal entries must remain unchanged.

The following is a future privilege plan, not execution authorization. Substitute only the separately verified runtime role:

```sql
GRANT SELECT, INSERT, UPDATE ON TABLE public.revision_group_responses TO <verified_runtime_role>;
GRANT USAGE ON SEQUENCE public.revision_group_responses_id_seq TO <verified_runtime_role>;
```

No DELETE/TRUNCATE, sequence SELECT/UPDATE, schema CREATE, grant options or browser/anonymous grants are needed. UPDATE is also needed for the official-response SELECT FOR SHARE/UPDATE row locks. Existing `task_notes` SELECT/INSERT/UPDATE and sequence USAGE cover the added fields when grants are table-scoped; column-scoped grants must explicitly include both new Note columns. Existing user/group/membership/paper/submission row-lock privileges and feedback/correction read permissions remain prerequisites. Immutable feedback/corrections are not newly row-locked; do not add UPDATE privileges on revision_items or feedbacks for this feature. Retain existing legacy-response UPDATE only for historical freezing and existing transactional audit INSERT/sequence permissions. Verify effective ACLs/default grants/Data API exposure on the approved target; no privileges were inspected or applied here.

Source generation is not applied state. This schema-dependent cutover must not be exercised against an unmigrated regular-development database. Existing exact-source Preview operators intentionally do not recognize expanded 0032 source; none was weakened or executed. Regular-local application is now completed under the later authorization below; Preview application and deployment remain separately gated.

## Regular-local installation (2026-12-03)

**0032 APPLIED / VERIFIED; local database ready for REV-B.** Verified the regular development target: `::1:5432`, database `thesishs_ai`, OID `16387`, cluster `7652422818440234372`, operator/runtime `postgres`. All 32 baseline ledger entries through 0031 matched source; no other database clients were connected. Reused existing local identity/catalog/archive checks and the installed Drizzle dialect with an outer transaction, advisory/table locks and nested savepoint. Only migration 0032 ran; no hosted operator/source pins were changed.

Private custom-format backup: `C:\Users\admin\.thesishs-private-backups\reva-0032-2041991504c54bcbb882ff5d6b81c6ca\database.custom` (206,048 bytes), SHA-256 `2a298047ea4fcdea8e0e1cc73cecc7285cfe63d372e6d080e83ce8f4173e25eb`. Existing private ACL checks, table/ledger archive inventory and full archive decoding passed; temporary password file removed. Restore execution remains NOT TESTED. Installation committed once; an initial independent-readback transaction-option syntax error was corrected with a read-only reconnect, without rerunning migration SQL.

Independent installed verification passed: 33 exact ledger entries, complete snapshot-matching table/column/FK/CHECK/index shape, new official-response table empty, both new Note fields nullable and initially NULL, and existing rows/catalog/ACLs/ownership/sequences preserved. All 12 legacy revision responses and four existing Notes were preserved. Local runtime is the existing `postgres` administrator exception; effective new table SELECT/INSERT/UPDATE and sequence USAGE passed, with no explicit new ACL or grants needed. This does not establish least-privilege hosted-role acceptance.

Essential checks used the existing PostgreSQL catalog and repository-injection patterns in a temporary bounded local runner, without repository tooling changes or disposable infrastructure. Real current repositories passed membership/role rejection; managed leader/member and legacy member authority; stale response saves; both writers' incomplete/stale submission gates, successful official/legacy freezing, first/no-correction submission compatibility and audit-failure atomic rollback; valid Note association, cross-paper composite-FK rejection and scope/revision CHECK rejection. All synthetic records, temporary failure constraint and transactional sequence restarts were rolled back; full before/after database capture matched. An initial failure-injection constraint was narrowed to the synthetic actor after it also matched existing audit rows; that attempt rolled back. The actual Next development environment loader and application database adapter successfully projected the new response and Note schemas.

No material database safety issue or remaining installation blocker. Existing offline suites were reused, not rerun; no source corrections. Browser/device, actual concurrent-client race acceptance and hosted checks remain NOT TESTED. REV-B and REV-C local implementation are recorded below; publication remains separately gated.

## REV-B Student interface (2026-12-04)

**CLOSED / OWNER-REPORTED LOCAL PASS: 15 PASS / 0 FAIL / 0 NOT TESTED on 2026-12-04.** One focused editor in the existing checklist serves both Revisions and the conditional PDF submission gate. It offers compact search plus All/Unanswered/Answered saved-response filters, mobile list/editor switching, desktop columns and icon-only Previous/Next. Switching corrections preserves drafts; save acknowledgements preserve selection even when filter membership changes. Existing conflict/unknown-outcome handling, read-only member access and saved-response persistence through upload failure/cancellation remain. No router refresh or scrolling was added to response saves.

Subsequent owner-directed UI polish (2026-12-04): correction count no longer wraps, navigator rows/scrollbars are compact, response/read-only content is grouped, and Notes use the existing theme surface. Save/New related Note are accessible icon-only controls; ambiguous insertion/conflict choices retain labels. Primer filtered-list and Mantine scroll/disclosure references were adapted as patterns only. TypeScript, affected ESLint, four affected editor checks and bounded desktop Dark/mobile Light synthetic browser checks PASS; new visual owner acceptance and physical installed-PWA acceptance remain NOT TESTED. Existing functional acceptance is not reopened or reclassified. [CURRENT](archive/checkpoints/CURRENT_2026-12-04_PRE_CONSOLIDATION.md#student-revisions-ui-polish-2026-12-04) owns this polishing checkpoint.

Existing Notes gain creator-only Bookmark/BookmarkCheck controls, automatic current-pending-version association and optional corrections from that version. Correction Notes reuse the existing Note form in place, with a read-only version and optional correction. The collapsible panel reuses REV-A's correction/general/project priority and supports full Note or selected-excerpt append, rejecting overflow without replacing/truncating existing response text. Open Note forms block correction switching, revision reload and PDF continuation. Notes remain internal; Tasks and Adviser workflows are unchanged. Reused REV-P GitLab NoteForm and Mantine panel principles conceptually; no copied external code, new research or dependencies.

Mobile treatment retains native document scrolling, theme tokens, 44px controls, existing PWA bottom-navigation/safe-area variables, desktop-only opening focus for the in-place form, and bounded PDF-dialog scrolling with persistent actions/native file input. The Notes panel can sit beside the response on wide desktop screens. No nested dialogs or new mobile infrastructure.

Verification: cumulative TypeScript PASS; affected ESLint PASS; six focused offline UI checks PASS (search/saved filters; non-overwriting insertion/limit; draft and selection retention; member read-only controls; unknown-save/overflow protection; current-version bookmark payload/conflict pause). Source UI review and affected whitespace checks PASS. These are source/hook-double checks, not rendered/browser evidence. No REV-A tests, database/recovery verification, full build or automated browser/device suite ran. No schema/server authorization changes or publication.

Original implementation handoff (superseded by REV-B.1 owner results below): acceptance was NOT TESTED for local desktop and responsive emulation for search/filter/navigation, save context and draft retention, read-only membership, marking/unmarking and related Note creation, full/excerpt append, upload gating/cancellation/failure and Light/Dark behavior. Actual installed mobile PWA, virtual keyboard, safe areas, focus, scrolling, touch selection and native PDF selection require separately authorized Preview and are DEFERRED / NOT TESTED. Preview remains paused; REV-C and publication require separate assignments.

Changed in this assignment: `revision-checklist.tsx`, `revision-editor.tsx`, `revision-editor.module.css`, `revision-notes-panel.tsx`, `revision-note-bookmark.tsx`, `student-research-notes.tsx`, `navigation-icon.tsx`, `research-dialog.tsx`, `submission-upload-dialog.tsx`, `submission-upload-dialog.module.css` (all under `components/dashboard/`); `lib/revision-editor-view.ts`; `tests/rev-b.unit.cjs`; this handoff and `docs/CURRENT.md`. All pre-existing pending work remains unstaged and uncommitted.

### REV-B.1 Note identification (2026-12-04)

Owner-reported acceptance: **13 PASS / 1 FAIL / 1 NOT TESTED**. Navigation, project persistence, responsive layout, editor, search/filter, draft retention, read-only access and unsaved-change protection passed. Note bookmarks failed for unclear identification; excerpt insertion was not tested. These accepted checks were not reopened.

Correction: move existing creator-only bookmark control above each collapsed Note; retain Bookmark/BookmarkCheck pressed states and add visible guidance. All readers see Revision note labels and a non-color bookmark indicator; ordinary Notes remain identifiable. Both interfaces offer All/Revision/Research filters. Editor labels distinguish this correction, general current version, another correction and another reviewed version, preserving server priority. Selected text has an excerpt preview and appends through the existing response helper; source Notes remain read-only. Existing reviewed-submission/optional-correction association (including historical links), project-scoped reads, creator permission, version checks and conflict/unknown handling are unchanged. No schema/server changes. Reused established GitLab NoteForm/Mantine principles with existing tokens; no copied code or dependencies.

Verification: TypeScript and affected ESLint PASS; five focused offline checks PASS for scoped labels/filtering, workspace visibility and creator controls/server-result reconciliation, mark/unmark payload/conflict behavior, excerpt selection/append/source preservation and overflow handling. Mock reads/mutations are not database persistence evidence. No database operations, authenticated browser/device checks, accepted-check replay or publication.

Original REV-B.1 retest instructions (subsequently owner-confirmed PASS): (1) In Workspace Notes, mark an ordinary Note, confirm the automatically selected read-only version and choose an optional correction, confirm the visible label/selected bookmark and Revision filter; reload, verify persistence, unmark and reload again. Check the same Note/context in the revision editor and read-only visibility as applicable. (2) In the revision editor, expand a relevant Note, select a short excerpt, confirm its preview and insert into a nonempty response: existing text must remain and only the excerpt append, with the source Note unchanged. Repeat Light/Dark and responsive checks for these controls; installed mobile PWA/touch-selection acceptance remains DEFERRED to Preview.

Changed: three Note TSX components, their two CSS modules, `lib/revision-editor-view.ts`, `tests/rev-b.unit.cjs`, this handoff and `docs/CURRENT.md`. Pending work preserved; nothing staged or committed.

Final local acceptance (owner, 2026-12-04): **15 PASS / 0 FAIL / 0 NOT TESTED**. REV-B and REV-B.1 are officially CLOSED for the local checklist, including bookmarks, labels, filters, persistence, excerpt insertion, project/navigation/draft protections and desktop/responsive layouts. Physical mobile PWA, touch selection, virtual keyboard and native file handling remain DEFERRED to Preview. This supersedes earlier local pending/failed labels without claiming device or hosted acceptance.

### Navigation guard runtime correction (2026-12-04)

Confirmed call chain: installed Next `HistoryUpdater` writes pushState/replaceState from an insertion effect; the guard synchronously dispatches `RESEARCH_LOCATION_EVENT`, whose `useSyncExternalStore` listener scheduled a React update. The local Chromium fixture reproduced the owner's exact warning with development React and the real guard/hook, using the same insertion-effect history-write sequence. [React explicitly prohibits state updates during insertion effects](https://react.dev/reference/react/useInsertionEffect). The installed Next native-history guide and runtime were inspected; no router integration was replaced.

Correction: defer/coalesce each location subscription's callback into a microtask, canceling queued callbacks on unsubscribe. This covers history, popstate/hashchange and explicit URL replacement notifications. The guard now has a stable per-window owner across module replacement; installing a new owner disposes the previous one. Retired wrappers delegate without stamping/notifying if a router wrapper still captures them, and cleanup restores methods only while it owns them. Strict Mode alone normally cleans up correctly; the owner's exact Fast Refresh sequence was not observed. The retained-wrapper regression was verified, rather than inferred solely from repeated stack frames. Next state, existing synchronous draft confirmation/discard and traversal restoration remain intact. Adviser review boundaries are unchanged; the guard remains Student-layout scoped.

Verification: warning reproduced before correction; corrected bounded local Chromium fixture PASS with zero console/page errors for normal project/replace navigation, discard/cancel and draft retention, rejected/accepted Back plus Forward, Strict Mode and repeated retained-wrapper remounts with one active notification. Nine selected existing/added navigation checks PASS; cumulative TypeScript and affected ESLint PASS. Browser evidence is an isolated local React fixture, not the authenticated Next app or installed PWA. Native computer-use transport was unavailable; esbuild required sandbox escalation for directory access before the bounded Chromium run. No app server, account or database was used. Fresh authenticated local owner retest and installed mobile PWA/Preview remain NOT TESTED. Fully reload the local app once to remove pre-fix wrappers retained by Fast Refresh.

Changed for this correction: `components/dashboard/research-navigation-guard.tsx`, `lib/hooks/use-research-location.ts`, `tests/stu-opt.unit.cjs`, `tests/rev-a.unit.cjs`, `tests/research-navigation-guard.browser.cjs`, `docs/CURRENT.md` and this handoff. Prior REV-B work remains intact. No dependencies, database operations or Git publication.

## REV-C Adviser revision review (2026-12-04)

**CLOSED / OWNER-REPORTED LOCAL PASS: 11 PASS / 0 FAIL / 0 NOT TESTED on 2026-12-04.** Combined revision acceptance is 26/26 local PASS, including REV-B/B.1 15/15. Physical mobile PWA acceptance remains deferred to Preview. Existing contracts explicitly exclude per-correction Adviser approval/resolution. Official corrections are immutable after the Main Adviser finalizes Revision Required; Approved excludes draft corrections. REV-C uses these established manuscript decisions and existing evaluation requirements; it adds no separate completion or Tracker-verification mechanism.

Main Revisions now has three explicit contexts: responses actually frozen with the selected manuscript ID, corrections issued for that manuscript, and project correction history. Exact frozen identity includes official group answers and separately labeled historical individual responses; neither an unfrozen answer nor a response frozen with a different version is inferred as submitted. Search and official-answer filters preserve author/editor timestamps, original correction/reference/version, legacy authors and freeze identity. Origin links open the recorded version/reviewer. All response inspection is read-only and reuses the existing currently-authorized Main read action; no Student Note content or Co-Adviser authority is added.

Draft correction creation/edit/removal still uses the existing provider and 30-item/2,000-character/120-character-reference bounds. The selected version is explicit; Continue to official review returns/focuses the existing Review tab without discarding drafts or duplicating evaluation/decision controls. Published corrections stay immutable. Inspection remains lazy until Revisions is visited, stays mounted across tabs, and remounts after official decision/status transitions to show newly published corrections. PDF/version navigation, private recommendation imports and Main/Co supervision predicates are unchanged.

A directly affected failure-path correction adds an explicit uncertain decision result: a server/transport outcome that cannot be confirmed retains feedback/correction/rubric drafts, locks another decision attempt and offers reload/readback. Known validation failures remain editable; no automatic mutation retry.

Verification: cumulative TypeScript and affected ESLint PASS. Five focused REV-C view/UI/action tests and one selected Student-save/submission-to-Main service/repository transaction-double test PASS: exact frozen/version identity, read-only scope/search/failure/revocation, payload/uncertain outcomes, lazy/status-refresh tab integration, retry protection, current authority/Co/Admin/Panel/cross-paper denials, official/legacy attribution and unchanged correction history. No accepted Student checklist replay or full database/build suite. A bounded ignored local Chromium fixture using actual affected components and synthetic actions passed frozen inspection, draft retention, Review handoff/focus, lazy reads/search and 1280px Light / 390px Dark with no horizontal overflow or console errors; screenshots inspected. Initial sandbox esbuild resolution denial was resolved through approved local execution; an ASCII pipe matcher issue was corrected before the passing run. These results do not establish authenticated app, real PDF/database, hosted or physical-device acceptance.

Reference: re-inspected [Mantine TabsPanel](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/Tabs/TabsPanel/TabsPanel.tsx) and [MIT license](https://github.com/mantinedev/mantine/blob/master/LICENSE); compared its mounted/hidden semantics with the existing REV-P pattern. Retained the local lazy/hidden tab architecture and existing theme/control tokens; no code copied or dependency added. Installed Next client-boundary guidance, bundled React and local UI guidance applied.

Original owner walkthrough (subsequently owner-confirmed 11/11 local PASS): on an existing revised manuscript, inspect Submitted with this version, origin links, authors/frozen answers and historical individual responses; compare current corrections and history/search. While Under Review, add/edit/remove a small correction draft, switch tabs and Continue to official review, complete the existing rubric and confirm Revision Required; verify the exact corrections become read-only and visible in the selected version. In an appropriate subsequent review, verify Approved does not publish draft corrections. Check an assigned Co-Adviser still has only private delegated recommendations and no official correction/decision controls. Keep actual academic decisions owner-operated. Physical PWA/keyboard/native PDF/file handling remains deferred to Preview.

No schema/migration/database operations, new dependencies, separate testing infrastructure, hosted work, staging, commits or deployment. Main files: new `AdviserRevisionReview.tsx` and `lib/adviser-revision-view.ts`; existing Adviser ReviewTabs/RevisionDraft/FeedbackForm/detail page/CSS; `adviser-feedback.action.ts`; focused tests and affected current contracts. No material blocker; per-item resolution would need a separately approved academic contract. Local acceptance is closed; no automatic publication or hosted/device PASS follows.

## References and review

Reuse REV-P's inspected implementations: [PKP ReviewResponseHandler](https://github.com/pkp/pkp-lib/blob/main/pages/reviewResponse/ReviewResponseHandler.php) for exact round/context authority; [GitLab NoteForm](https://github.com/gitlabhq/gitlabhq/blob/master/app/assets/javascripts/notes/components/note_form.vue) for focused text editing and conflict retention; [Moodle grading selector](https://github.com/moodle/moodle/blob/main/public/mod/assign/templates/grading_navigation_user_selector.mustache) for explicit record context and named navigation; [Mantine TabsPanel](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/Tabs/TabsPanel/TabsPanel.tsx) for draft-preserving panel composition. These are suitable non-shadcn pattern references; their PHP/Vue/framework machinery was not adopted. GPLv3/GPL-3.0-or-later references are conceptual only; GitLab client JavaScript and Mantine are MIT. No code copied, dependencies installed, fresh maintenance/security audit or browser reference run claimed. Installed Next guides, PostgreSQL guidance, bundled React guidance and local UI guidelines were applied.

## Offline verification and limits

Completed offline results: cumulative TypeScript PASS; affected ESLint PASS; Drizzle artifact check PASS; REV-A 17/17 and affected STU-OPT 11/11 PASS (28/28 in their combined final run); four selected existing upload finalization/rollback/uncertain-acknowledgement checks PASS. Affected local documentation references and tracked/new-file whitespace checks PASS. All 64 preceding migration SQL/snapshot files are byte-identical, original journal entries are preserved, and both environment files and package manifests/lockfile match the incoming hashes. Thirteen incoming STU-OPT files remain byte-identical; overlapping authorized source/docs/tests retain the incoming work alongside REV-A changes. Nothing is staged.

Evidence uses actual service/repository code, generated Drizzle SQL, transaction doubles, hook/event doubles and synthetic records. It does not establish PostgreSQL constraints/privileges, actual concurrent connections, authenticated Next/browser behavior, Storage/network behavior or physical-device/PWA acceptance. Initial loader/module-resolution, synthetic timestamp and asynchronous hook-settling fixture issues were corrected before the final passing run; an initial affected ESLint finding was corrected by deriving conditional state without synchronous effects. Existing historical R2 tests of individual editing are not current group-response acceptance evidence.

The earlier proposed disposable PostgreSQL prerequisite is superseded by the owner-authorized essential regular-local installation checks above. No disposable infrastructure or exhaustive race matrix was created.

Browser acceptance remains NOT TESTED: STU-11/12/13 retest; cancelled/accepted Back and Forward including browser fallback and preexisting unmarked entries; no duplicate prompts or Forward loss; save context/scroll retention; explicit dirty discard; unknown-result read/retry; member read-only UI; frozen-response review; representative mobile keyboard/focus/PWA behavior. History restoration has offline evidence for entries created during the persistent boundary; older unmarked-history and actual router event ordering need manual acceptance. The original push manual obligation remains NOT TESTED.

REV-B depends on the official DTO/draft/precondition contracts and Notes association/reference actions; regular-local schema readiness is now verified above. REV-C implementation is recorded above; no publication or automatic next phase follows this report.

## Implementation-checkpoint changed-file inventory and Git status

REV-A touches 49 paths; 13 incoming paths remain byte-identical. The cumulative pending inventory below includes all incoming STU-OPT work. HEAD remains `8bec80b2b4f13a9ae3bb44fb0e66a741058d8a86` on `feature/development`; index empty; no fetch/publication.

Implementation-checkpoint statistics (before the local-installation documentation update): 52 modified tracked files (+728/-366); 10 untracked files (+5980); 62 total pending files, cumulative +6708/-366. The generated 0032 snapshot contributes 5208 added lines. These include the generated 0032 snapshot and incoming STU-OPT changes; untracked files are counted as additions separately from tracked Git diff statistics.

```text
 M DESIGN.md
 M app/dashboard/adviser/submissions/ReviewTabs.tsx
 M app/dashboard/student/layout.tsx
 M app/dashboard/student/notifications/page.tsx
 M app/dashboard/student/page.tsx
 M app/dashboard/student/tracker/page.tsx
 M components/auth/logout-button.tsx
 M components/dashboard/notification-bell.tsx
 M components/dashboard/notification-list.tsx
 M components/dashboard/research-dialog.tsx
 M components/dashboard/research-navigation-guard.tsx
 M components/dashboard/revision-checklist.tsx
 M components/dashboard/revision-widget.tsx
 M components/dashboard/revisions.module.css
 M components/dashboard/student-group-workspace.tsx
 M components/dashboard/student-progress-widgets.tsx
 M components/dashboard/student-research-notes.tsx
 M components/dashboard/student-research-tracker.tsx
 M components/dashboard/student-research.tsx
 M components/dashboard/submission-upload-dialog.tsx
 M db/migrations/meta/_journal.json
 M db/schema/revision.ts
 M db/schema/task-note.ts
 M docs/CURRENT.md
 M docs/R2_LEAN_REVISION_MANAGEMENT.md
 M docs/SOURCE_OF_TRUTH_UPDATED.md
 M docs/UI_06C_STUDENT_DASHBOARD_REPORT.md
 M lib/actions/collaborative-workspace.action.ts
 M lib/actions/revision.action.ts
 M lib/actions/submission-upload.action.ts
 M lib/constants/notification.ts
 M lib/messaging/messaging-client.ts
 M lib/repositories/collaborative-workspace.repository.ts
 M lib/repositories/revision.repository.ts
 M lib/repositories/student-workspace.repository.ts
 M lib/repositories/submission-upload.repository.ts
 M lib/repositories/submission.repository.ts
 M lib/revisions.ts
 M lib/services/collaborative-workspace.service.ts
 M lib/services/revision.service.ts
 M lib/services/student-feedback.service.ts
 M lib/services/student-workspace.service.ts
 M lib/services/submission.service.ts
 M lib/student-research-view.ts
 M lib/student-tracker-view.ts
 M lib/uploads/contract.ts
 M lib/uploads/submission-upload-workflow.ts
 M lib/utils/research-navigation.ts
 M lib/validations/collaborative-workspace.ts
 M lib/validations/revision.ts
 M lib/workspace/contract.ts
 M tests/phase975-student.unit.cjs
?? components/dashboard/student-project-links.tsx
?? db/migrations/0032_official_revision_foundation.sql
?? db/migrations/meta/0032_snapshot.json
?? docs/REV_A_OFFICIAL_REVISION_FOUNDATION.md
?? lib/hooks/use-research-location.ts
?? lib/repositories/revision-round.repository.ts
?? lib/repositories/student-feedback-access.ts
?? lib/revision-workflow.ts
?? tests/rev-a.unit.cjs
?? tests/stu-opt.unit.cjs
```
