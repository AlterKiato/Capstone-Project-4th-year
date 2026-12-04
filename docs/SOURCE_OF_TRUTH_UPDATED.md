# ThesiSHS AI --- Source of Truth

> Consolidation routing (2026-12-04): [SOURCE_OF_TRUTH.md](SOURCE_OF_TRUTH.md) is the concise authoritative entry point. This file preserves detailed contracts and dated evidence at existing anchors. Read only the affected section; superseded statuses, next actions, versions and permissions below are historical. [CURRENT](CURRENT.md) and [DEPLOYMENT](DEPLOYMENT.md) own current readiness and execution boundaries.

## Active contract routing ? 2026-11-30

This reference owns durable product/security requirements; [CURRENT](CURRENT.md) owns current status/next action and [the roadmap](THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md) owns future priorities. Read only affected contract sections.
The owner-selected improvement sequence supersedes earlier Production-first/demo-first ordering. WP4 owner-reported 53/53 PASS and WP5-A implementation/publication remain complete; WP5-B implementation/Production preparation are deferred. No completed migration or acceptance is reopened.
Explicit Google/Gmail OTP configuration is supported by HEAD source for Vercel Preview/Production; old Preview-only compatibility statements below are superseded. This does not establish Production configuration, activation or acceptance.
Anti-Slop is inactive historical guidance and must not be loaded/applied automatically, including for UI tasks, unless the owner explicitly requests it. Past assessments/dials/gates are historical evidence, not present requirements. Existing visual direction is subject to the overhaul; accessibility, responsiveness, usability, correctness, security and maintainability remain required.
Dated status, pending/next-action and aesthetic statements below are historical where superseded; unchanged functional/security contracts remain applicable. Preserve current authority checks, private Storage/history, disabled Supabase Data API, provider/privacy restrictions and separate operational approvals. No new implementation, test/build, database/hosted or Git execution authority is granted.

## Current WP4-PAC acceptance and release boundary (2026-11-30)

**WP4 CLOSED / PASS for the agreed protected Vercel Preview scope: OWNER-REPORTED PA-01 through PA-08, 53/53 PASS, no outstanding defects reported.** [WP4 closure](WP4_CONSOLIDATED_CLOSURE.md#wp4-pac-consolidated-preview-acceptance-2026-11-30) owns counts and evidence attribution. Owner-confirmed completed Preview prerequisites include all 30 migrations through 0029 and runtime privilege verification; no new database inspection or hosted execution is claimed here. Prior GitHub Vercel success belongs to source `deae128642d5383e17cd26fef031141964389ee3`; the final configuration-redeployment ID is unspecified.

Both configured Google callback URIs previously contained a trailing `?`, allowing differing authorization/exchange representations. The owner confirms correction of both configurations, redeployment and 4/4 final Google checks: linking, Sign-In, same-account identity and password fallback. The original specific provider error is not conclusively identified. Canonical OAuth callbacks must contain no empty query delimiters, tracking parameters, fragments or trailing whitespace. Retain sanitized diagnostics; the proposed configuration guard is deferred, not implemented. Google linking remains deliberate, password-confirmed and distinct from Student OTP; no automatic registration or merging.

The dated pending-hosted statements below are historical where superseded by the accepted Preview scope. H.5 remains cancelled, optional visual modernization/export explanatory copy and the noncanonical callback guard remain deferred; broader device, manual unlink/disconnected-account, activity-history and Production security limitations are not silently closed. **Next planning checkpoint: WP5 release-critical scope review.** WP4 acceptance is not Production R1 readiness or permission to provision, configure, migrate, merge or deploy. Production still requires isolated database/private Storage, controlled demo data/access, resolution of Preview-only Google/Gmail OTP gates and retained authorization/isolation/expiry safeguards with focused acceptance. Supabase Data API remains disabled. Documentation-only reconciliation; no new operational authority.

## Current authoritative rules through WP4 (2026-11-29)

Historical rules snapshot; current status and next actions are superseded by WP4-PAC above where applicable. Unchanged implementation/security contracts remain authoritative.

WP4-A–E and G are closed; H.1–H.4.2A and the current H.4.2B functional authentication layout are owner-accepted. H.4.2B.1 and broader modernization are deferred; H.5 intensive local verification is cancelled and outstanding checks transfer to manual Preview acceptance. [WP4 closure](WP4_CONSOLIDATED_CLOSURE.md) owns the consolidated evidence and deployment delta; [G closure](WP4_G_CONSOLIDATED_CLOSURE.md) owns detailed academic/import contracts. Historical WP4-not-started statements below no longer describe current progress.

Academic affiliation is informational and independent of research groups/institutional confirmation; active Admin management, initial-only Student selection, role-transition clearing and audit/transaction integrity remain mandatory. Excel confirmation binds exact bytes and current Admin authority. Analytics retain current service authorization, distinct snapshot/activity semantics, visible unavailable/zero states and historical coverage limitations; Main milestone charts are not academic evaluation. Automatic initial monthly activity reads do not grant new permissions.

Permanent release workflow: Local → feature/development → protected Preview → manual acceptance → separately approved main merge → stable Production; continue later Local/Preview development independently. First stable Production requires isolated database/Storage, controlled demo data and retained security gates, including a decision on Preview-only Google and OTP delivery restrictions. No new CI/CD infrastructure. Follow the [existing playbook](THESISHS_PREVIEW_DEPLOYMENT_PLAYBOOK.md); documentation closure grants no staging/commit/push, migration/configuration or deployment authority. Data API remains disabled.

## Retained authoritative WP3 rules (2026-11-27)

**WP1, WP2-A, WP2-B, M01 and WP3 are closed for their agreed local scope.** WP3 application checkpoint: `71c299112a76a1641cc65c983c293d08d287d664`. The [current Master Context](MASTER_CONTEXT_UPDATED.md#current-handoff-through-wp3-local-closure-2026-11-27) and [consolidated WP3 closure](WP3_CONSOLIDATED_CLOSURE.md) reconcile current implementation; overlapping pending statements below are historical. Preserve E4.1 hosted acceptance and its timestamp/coverage limitations.

- **Google authentication:** optional for existing eligible active accounts; no automatic registration, email-based auto-link, role creation or elevation. Settings linking/unlinking requires the current authenticated session and fresh password confirmation. Linking requires verified matching email without Gmail alias equivalence; approved confirmed mismatch feedback is `google=email_mismatch`. Later login resolves the stable linked Google subject, not mutable email. Bounded state/nonce/PKCE, exact-session binding, transactional identity/audit changes, current authority and existing password fallback remain. Unknown/unlinked, inactive, pending-verification Student and Panel accounts cannot obtain Google sessions through this flow. [Implementation contract](WP3_A2_GOOGLE_SIGN_IN.md).
- **Student registration/email verification:** public registration creates Student accounts under existing server validation and bcrypt rules; mandatory email verification continues before dashboard access. Google does not bypass OTP or mark the local email verified. Existing grandfathered accounts retain their documented behavior. Shared frontend/server rules require at least 8 code units, at most 100 code units and at most 72 UTF-8 bytes, without added composition requirements. No silent truncation. Field feedback, keyboard visibility controls, matching guidance and duplicate-submit protection preserve non-sensitive values and clear passwords on failure. Infrastructure/configuration failures are distinct from generic account-conflict responses; failed delivery resumes recovery without duplicate registration. Local Mailpit supports synthetic `.invalid` delivery only. [Registration and acceptance](WP3_A3_REGISTRATION_UX.md).
- **Soft institutional verification:** email verification and institutional confirmation are separate. Admin confirms/revokes only eligible Students; existing Students default unconfirmed. Both confirmation fields and the reviewed Activity Log event change atomically; unchanged state is idempotent. Confirmation is informational, granting no additional permissions and imposing no authentication/research restriction. Both `updateManagedUserForAdmin` and `updateUserRole` clear confirmation fields when leaving Student; returning to Student remains unconfirmed, while retaining Student preserves confirmation. Existing role/status restrictions remain. [Institutional contract and correction](WP3_A4_SOFT_INSTITUTIONAL_VERIFICATION.md).
- **Admin Activity Log exports:** PDF/XLSX use applied search/category across all matching pages, ordered consistently with the view, with one consistent selection snapshot. Limits are 500 PDF / 5,000 XLSX; empty/oversized requests are rejected, not truncated. Current active database-backed Admin authority is checked at selection, generation audit and delivery. Export fields are Event, current Actor name, Actor user ID, reviewed Description and Recorded timestamp. Exclude IPs, unrestricted metadata and credentials; XLSX text is never converted into formula/hyperlink objects. Label generation Asia/Manila and preserve unverified historical-timezone warnings. `Activity Log Export Generated` records successful generation, not confirmed receipt/opening; a failed render creates no generation event. Private/no-store attachment protections remain. [Export contract](WP3_B_ACTIVITY_LOG_EXPORTS.md).
- **Existing boundaries:** server-side service/repository authorization, group delegation, private PDF/version/history integrity, custom sessions, mandatory Student OTP and no sensitive logging remain authoritative. Institutional status, informal chat and assistive synthetic AI never constitute academic approval. Supabase Data API remains disabled; Groq/real manuscript processing stays hard-disabled and unauthorized. No external Skill grants operational authority or changes the approved architecture.

Accepted evidence: WP3-A3 owner-reported local 6/6, WP3-A4 owner-reported 7/7 and WP3-B owner-reported 7/7 PASS; independent Copilot review/reproduction/artifact inspection retain their specific scopes in the linked records. This reconciliation does not independently reproduce those workflows. Local `0027`/`0028` application is recorded through ledger entry 29, not re-executed here.

**Deferred:** hosted Google configuration/verification, real email delivery, hosted export packaging/font/download checks and optional export UI explanatory note. Manual unlink/disconnected-account rejection is not established by the six-scenario authentication closure; earlier synthetic/controlled unlink evidence remains bounded. Existing partial transport, broader device, hosted security and Production limitations remain. WP4 is next and needs separate implementation authorization; WP5 reliability/demo preparation and WP6 hosted demo deployment follow scoped approval. See the [sequence](THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md).

## AI-A1 hosted acceptance closure (2026-11-12)

**AI-A1.1.1 through AI-A1.1.3: PASS / CLOSED for agreed synthetic-only UI and hosted visibility scope.** **OWNER-REPORTED:** AI-A1.1.2 3/3 local visual PASS; AI-A1.1.3 local resizing PASS; Vercel protected Preview Ready at commit `ba95110`; hosted Main Adviser synthetic assistant visibility PASS; hosted assigned Co-Adviser synthetic assistant visibility PASS. Codex did not independently execute these hosted checks or refresh deployment status in this reconciliation. Previous implementation, local validation and automated evidence remain unchanged.

**NOT TESTED:** physical-device mobile/PWA behavior; physical software keyboard and safe-area behavior; screen-reader speech; hosted negative authorization; hosted synthetic question/response execution; concurrent multi-user activity; Production acceptance. **Live Groq remains DISABLED. Real manuscript processing remains NOT AUTHORIZED / NOT TESTED.** Prior UI-S, UI-R, R1/R2, Phase 10, AI consent/eligibility and governance classifications are preserved.

The [current closure handoff](MASTER_CONTEXT_UPDATED.md#ai-a1-hosted-acceptance-closure-2026-11-12) supersedes earlier AI-A1.1.1–AI-A1.1.3 pending acceptance and unpublished/next-publication wording below only within the accepted scope; earlier entries remain historical evidence. This is a two-document reconciliation left unstaged and uncommitted, with no additional testing or hosted research access.

## AI-A1.1.3 desktop chat resizing (2026-11-12)

Desktop chat now has a bottom-right resize grip using the existing local pointer handler, plus arrow-key resizing. Bounds are 340–680px wide and 380px–85vh high, constrained by the viewport and a 12px margin; accessibility takes priority when minimum dimensions do not fit. Default dimensions are retained, mounted React memory preserves adjusted bounds across close/reopen, and `Reset window position and size` restores both defaults. Header dragging, scroll/composer usability and context clearing remain intact. Mobile remains the existing modal sheet with neither dragging nor resizing.

**AI-A1.1.2: OWNER-REPORTED local visual acceptance 3/3 PASS, CLOSED for agreed local scope. AI-A1.1.3: implemented locally; owner visual acceptance pending.** Hosted and physical-device acceptance remain NOT TESTED. Main/exact assigned Co authorization, official review, deterministic synthetic tasks/limits and provider isolation are unchanged; live Groq remains hard-disabled. No backend/schema/dependency/environment change, database/Storage operation, academic write or transcript/coordinate persistence. The [AI-A1.1.3 handoff](MASTER_CONTEXT_UPDATED.md#ai-a113-desktop-resizing-and-preview-preparation-2026-11-12) records focused PASS evidence, reused historical checks and the three-commit publication chain. Prior phase classifications are preserved. Publication still requires separate authorization; this checkpoint stops after one reviewed local commit and readiness reporting.

## AI-A1.1.2 floating chat window polish (2026-11-12)

The authorized Main/Co synthetic review assistant now uses a compact 48px icon launcher and 44px clear/close icon controls with accessible names, native pointer tooltips, visible focus and existing outline conventions. Desktop is a fixed nonmodal window in the existing body portal, approximately 416px wide, with bounded height and no review gutter/backdrop/page pointer lock. The review page remains interactive. Header dragging uses actual panel dimensions and a 12px viewport margin; resize/reopen/breakpoint checks keep it reachable. Position stays in mounted memory only. A keyboard-accessible `Reset window position` action in About is distinct from `Clear AI conversation`. Mobile retains the Radix modal sheet, navigation/safe-area clearance and focus/composer behavior; dragging is disabled.

Existing Help/notification overlays take priority through local chat dismissal with conversation retained. Native official dialogs retain their top layer and cancel guard; a chat-local Escape bridge prevents Radix capture from swallowing the native dialog's guarded cancellation. No shared primitive, navigation, notification, Help, route or backend change. Three review tabs, official drafts/decisions/recommendations/revisions/PDFs, current Main/exact assigned Co synthetic access and before-processing/before-delivery server checks are preserved.

The bundled fictional excerpt, three deterministic tasks, reviewed follow-ups, unsupported-input explanation, four retained exchanges and access/context-loss clearing remain unchanged. Live research AI is hard-disabled; no provider/credential access, transcript/coordinate storage, content logging, manuscript extraction, academic write, schema/dependency/environment or institutional consent/eligibility change.

AI-A1.1.1 local visual Step 1 is **OWNER-REPORTED PASS with enhancement requests**; it does not accept the refined AI-A1.1.2 window. New owner/hosted/device acceptance remains pending/NOT TESTED. Preserve UI-S1/UI-S1.1/UI-R1.1 closures, R1/R2/supervision PARTIAL PASS and all historical evidence limits. The [AI-A1.1.2 handoff](MASTER_CONTEXT_UPDATED.md#ai-a112-floating-chat-window-polish-2026-11-12) owns the five-file scope, focused validation, limitations and smallest next local acceptance action. This section supersedes only earlier launcher/header/desktop-gutter presentation; publication and live research AI remain separately authorized work.

## AI-A1.1.1 contextual synthetic research chat (2026-11-12)

The synthetic research assistant is a floating, chat-first tool mounted only in authorized submission-detail workspaces. It is outside official forms and absent from dashboards, directories and public/authentication pages. Review navigation returns to Review/Revisions/Co-Adviser. Desktop uses a nonmodal panel with wide-screen review-space reservation; mobile uses the installed Radix Dialog primitive as a focus-contained sheet with safe-area/mobile-navigation clearance. The launcher and panel identify synthetic-only use; detailed privacy/advisory notes and the fictional excerpt remain in compact disclosures. No shared navigation/dialog redesign or new dependency.

Synthetic access is limited to current active Advisers with either current designated Main submission authority or an independently authorized exact own open Co assignment for a Submitted/Under Review version. The latter uses the existing Co authority predicate, active distinct Main requirement and assignment/submission/paper relationship; it is not generic research-group membership or all-Adviser permission. Main-only helpers and official decisions, private recommendations and PDF access policies are unchanged. Only minimal existence IDs are read for AI; the client supplies no trusted actor, role or group authority. Account, authority mode and exact scope are rechecked before processing and delivery. Terminal assignments cannot use the demonstration.

Three starters load the bundled fictional excerpt internally and invoke the unchanged prepared task responses. One bounded composer, reviewed follow-ups, user/assistant bubbles and a four-exchange limit demonstrate conversation; unsupported questions are not semantically analyzed. Close/reopen and same-submission tabs retain temporary state; reset, selected submission/assignment changes, unmount/reload or detected loss of verified access clear it. Uncertain/denied responses hide the launcher until fresh context reload. No transcripts, browser storage, offline cache, content logs, academic writes or automatic feedback application. Existing 6,000/1,000-character excerpt/question limits, strict alternating history and 24 KiB bound remain; only optional positive `assignmentId` is added to the scoped contract.

Live research AI remains independently hard-disabled. No provider/credential path, legacy aggregate fallback, quota write, consent-version change or eligibility mutation is introduced. Existing aggregate-only privacy/suppression and immutable draft terms remain authoritative for those features; new Co permission is only for the controlled synthetic demonstration. Any live manuscript processing still needs separately approved institutional purpose/material authority, finalized research-specific consent/fresh acceptance, adult eligibility, provider/privacy/settings/limits and explicit activation approval.

The owner reports earlier AI-A1.2 Steps 1/2 PASS for the previous interface; this is historical owner evidence, not acceptance of the new design. New-design hosted/device acceptance remains NOT TESTED. UI-S closures, R1/R2/supervision PARTIAL PASS and all historical limitations are preserved. The [AI-A1.1.1 handoff](MASTER_CONTEXT_UPDATED.md#ai-a111-contextual-floating-adviser-research-chat-2026-11-12) owns exact files, local validation and the next separately gated publication/acceptance step. This section supersedes the earlier tab/Main-only mock UI contract below; the provider disclosure boundary is unchanged.

## AI-A1.1 local synthetic research-assistance contract (2026-11-12)

The existing Main Adviser submission workspace includes a compact fourth **AI Assistant** tab for a local synthetic-only research-assistance demonstration. Academic Writing Review, Research Consistency Review and Research Methodology Guidance use one reviewed fictional excerpt and prepared, clearly labelled responses, with bounded suggested follow-ups. This is not live AI or a semantic analysis engine. Manual text entry demonstrates the intended workflow; unsupported edited excerpts/questions receive no analysis and are not certified synthetic.

UI -> Server Actions -> strict Zod -> current active Main and exact-submission authorization -> deterministic mock -> validated response. A minimal existence-only repository query uses the existing institutional Main predicate; no research text or document is retrieved. Main and scope are rechecked before delivery. Adviser role or Co-Adviser assignment alone grants no AI access. Existing Co review and official Main decision permissions remain unchanged.

Requests are bounded to 6,000 excerpt characters, 1,000 question characters, four prior alternating exchanges and 24 KiB serialized UTF-8. Only the bundled excerpt, reviewed questions and canonical mock history receive prepared output. Conversation state is temporary and component-local, retained across tabs for the same submission and cleared on reset/context change/reload or detected loss of access. No persistence, browser storage, logging/analytics body, offline cache or academic write is added. Suggestions never populate official feedback, revisions, milestone verification, decisions, notifications or repository actions.

Research live availability is independently hard-disabled server-side. No credential, provider transport, hidden fallback, consent mutation or quota consumption is introduced. Existing Phase 8 aggregate-only payloads, k=5/complement suppression, strict DTOs, legacy provider/pilot disablement and immutable `ai-assistance-v2-draft` terms remain unchanged. Local demonstration permission is separate from institutional adult eligibility and future third-party manuscript-processing permission; old aggregate preparation consent does not authorize excerpts. Future live or real-material use needs separately approved purpose/material authority, finalized versioned consent and renewed acceptance, eligibility, provider/privacy/settings/limits and explicit activation approval.

No schema, migration, dependency, environment, hosted data or Production change. UI-S1/UI-S1.1/UI-R1.1 remain closed; R1/R2/supervision remain PARTIAL PASS with every existing NOT TESTED classification preserved. The [AI-A1.1 handoff](MASTER_CONTEXT_UPDATED.md#ai-a11-synthetic-adviser-research-assistant-foundation-2026-11-12) owns exact files, local synthetic validation, limits and the next separately gated checkpoint. This contract adds only the controlled local mock scope; it does not widen the historical provider disclosure policy below.

## UI-S1.1 manual acceptance closure (2026-11-12)

**UI-S1.1 — PASS / CLOSED FOR AGREED MANUAL SCOPE.** Five **owner-reported PASS** results cover full-width mobile project titles with readable status/Details controls and no reported horizontal overflow; compact Notes cards, disclosure/full content, accessible controls and Recently Deleted presentation; aligned semantic icons with readable labels/Help/values and accepted responsive presentation; desktop floating sidebar/navigation/modes across Student, Adviser, Admin and Panel; and floating drawer appearance/navigation/spacing/scrolling/dismissal in a **desktop browser resized to a mobile viewport**. Codex did not independently reproduce authenticated hosted acceptance. The [UI-S1.1 manual closure](MASTER_CONTEXT_UPDATED.md#ui-s11-manual-acceptance-closure-2026-11-12) owns the five results and precise evidence limits.

Retained local evidence: 15/15 focused offline checks, four synthetic Chromium scenarios, Notes interaction groups, cross-role navigation, keyboard/focus/responsive checks, current-source TypeScript, targeted lint and isolated production build (27/27 page-generation tasks), all PASS. The default TypeScript command's obsolete ignored build-snapshot failure remains documented; the current-source check and isolated build passed. Published commit `1afaeed011dccd63d4ecb9d5cb2788b9f81e153b`, `feat(ui): polish responsive layouts and floating navigation`; deployment `FuwuEt8KDHCBZ8ecLUZmZ6UjpG6t`. Integration-reported completion and HTTP 302 to Vercel SSO establish bounded publication/protection evidence, not independent Dashboard Ready verification.

**NOT TESTED / deferred, non-blocking for the agreed manual scope:** physical Android/iOS browser navigation; installed mobile PWA navigation; physical-device installed-PWA bottom navigation; physical-device safe areas; Adviser/Admin/Panel mobile drawer acceptance; installed desktop PWA hidden-sidebar behavior; broad device/browser compatibility. Synthetic checks do not establish device acceptance. All earlier NOT TESTED classifications remain intact.

**Unchanged:** UI-S1 and UI-R1.1 PASS / CLOSED; R1, R2 and Phase 10 supervision PARTIAL PASS; all research/workspace/deleted-note, assignment, feedback, evidence, notification and audit history. No hosted records were accessed or modified. Documentation-only edits remain unstaged and uncommitted, with no application/CSS, tests, database/Storage, environment or publication operation. Next: owner review of the closure updates; any commit or further checkpoint is separately authorized. This closure supersedes historical UI-S1.1 pending direction below while preserving prior evidence.

## UI-S1.1 responsive and visual refinement (2026-11-12)

**Historical implementation checkpoint:** the manual closure above owns current acceptance and next actions; original local validation and pending direction below are retained as history.

**Implemented and validated locally; hosted acceptance NOT TESTED.** Parent `b7f750e8c7481babcf0e1287f4142a8197c37953`; local commit message `feat(ui): polish responsive layouts and floating navigation` (resolve SHA from Git). The approved presentation-only delta gives mobile project titles a full row, refines existing Notes disclosures into compact single-column cards, extends the existing SVG primitive with optional 18px semantic heading icons while retaining its 22px navigation default, and insets the shared desktop rail/mobile Radix Sheet for all roles. Existing desktop widths/modes, safe-area handling, bottom navigation/Panel fallback, links, guards, focus, logout, metric structure/counts and complete Notes content remain preserved. No new UI state or navigation architecture.

Focused local evidence: 15/15 offline checks, four scoped synthetic Chromium checks, current-source TypeScript, targeted lint and final isolated one-worker production build PASS (27/27 page-generation tasks). Screenshots cover Light/Dark, mobile/tablet/desktop, long titles, Notes and role-specific navigation. No environment files or live service targets were used for the build; no database/Storage or hosted mutation occurred. The [UI-S1.1 implementation handoff](MASTER_CONTEXT_UPDATED.md#ui-s11-responsive-and-visual-refinement-2026-11-12) owns exact checks, ignored evidence and resolved environment limitations.

Both incoming UI-S1 closure records remain intact. **UI-S1 PASS / CLOSED, UI-R1.1 PASS / CLOSED, R1/R2/supervision PARTIAL PASS and all existing NOT TESTED scenarios remain unchanged.** UI-S1.1 addresses the recorded refinements locally; it does not establish hosted, multi-project or broader physical-device acceptance. Schema, dependencies, authorization, Notes/task rules, research workflows, configuration and historical records are unchanged. Next: separately authorized pinned protected Preview publication, followed by owner-led acceptance using existing records. No push/deployment is authorized by this local checkpoint; the handoff supersedes historical pending direction below without rewriting prior evidence.

## UI-S1 manual acceptance closure (2026-11-12)

**UI-S1 — PASS / CLOSED FOR AGREED MANUAL SCOPE.** Five **owner-reported hosted PASS** results cover compact Research Progress/Revision Checklist/Group Workspace Dashboard widgets; compact Research Submissions summary and History-first navigation; readable version rows, expansion and full adviser feedback dialog; borderless Help icons, anchored popovers, dismissal and compact Reload controls; and Workspace Tasks desktop columns, mobile stacking and existing task visibility. Codex did not independently reproduce these hosted checks.

Separate accepted local validation remains 44/44 offline checks, four scoped synthetic Chromium scenarios, TypeScript, targeted lint and production build PASS. Published SHA: `b7f750e8c7481babcf0e1287f4142a8197c37953`; Vercel deployment ID: `GZvNScwU8ZQs41soFcpx452XyhY1`. Integration-reported deployment completion and Preview authentication protection do **not** establish independently verified Dashboard Ready status.

Exactly three UI-S1.1 refinements are deferred: **High — Mobile Research Project Details:** narrow-screen vertical layout to prevent long-title fragmentation while preserving information/actions; **Medium — Group Workspace Notes:** compact cards, consistent spacing, short previews and expandable details, retaining functionality, creator permissions and Recently Deleted; **Medium — Floating island sidebar:** subtle external margins and rounded floating styling, retaining desktop collapse/expand and mobile drawer navigation, with Student/Adviser/Admin implications inspected before implementation authorization. These are UI improvements, not functional acceptance failures. The [current UI-S1 closure](MASTER_CONTEXT_UPDATED.md#ui-s1-manual-acceptance-closure-2026-11-12) owns the five results and exact problem/direction/priority backlog.

**Unchanged:** UI-R1.1 PASS / CLOSED; R1 PARTIAL PASS; R2 PARTIAL PASS; Phase 10 supervision S3.4B.5 PARTIAL PASS; all existing NOT TESTED scenarios. Multi-project switching and broader device coverage are not manually verified. Preserve Paper 1/v1–v5, v5 Under Review, official feedback/PDFs, R1 milestone/v4 evidence, R2 history, Main/Co-Adviser data, tasks/notes, notifications and audits. This documentation-only checkpoint makes no application/CSS, data, Storage, environment or deployment changes, runs no application tests and leaves edits unstaged and uncommitted. Next: approve one bounded UI-S1.1 scope, starting with the High-priority mobile project layout. This closure supersedes historical UI-S1 pending publication/acceptance and next-action wording below without rewriting earlier results.

## UI-S1 Student experience refinement (2026-11-11)

**Historical implementation checkpoint:** the UI-S1 closure above controls current acceptance and next actions; original local evidence and pending direction below are retained as history.

**Implemented locally; hosted UI-S1 acceptance NOT TESTED.** This approved UI-only refinement compacts R1/R2 Dashboard cards and adds one read-only Group Workspace status-count card using the existing authorized task-list action and shared project selector. Student Submissions uses a compact project summary and History-first tabs; visited Progress/Revisions panels retain local state, and existing project/version/feedback/hash deep links remain. Version rows align consistently; complete original feedback uses the existing safe renderer in a read-only, scrollable modal with focus/close/Escape handling. Private PDF access is unchanged.

Existing shared Help gains borderless accessible triggers, anchored scroll-aware/edge-adjusted positioning and native dismissal. Compact icon reloads preserve behavior/errors. Existing Tasks/Notes retain all controls and rules; task columns stack on mobile. No new dependency, route, schema, migration, grant, role, permission, environment or business rule; no database/Storage or hosted operation.

Local evidence: 44/44 focused offline tests PASS; scoped synthetic Student, Dashboard regression, taskboard and Notes Chromium checks cover the changed UI and retained controls. TypeScript and targeted lint PASS. Final isolated one-worker Next.js 16.4.3 webpack production build PASS (27/27 page-generation tasks), no environment files and synthetic non-routable services; no hosted runtime claim. Details, evidence limits, the fixed project-key regression and the lean owner-led Preview plan belong to the [UI-S1 handoff](MASTER_CONTEXT_UPDATED.md#ui-s1-student-experience-refinement-2026-11-11).

The incoming UI-R1.1 closure records remain intact. **UI-R1.1 PASS, R1 PARTIAL PASS, R2 PARTIAL PASS and S3.4B.5 PARTIAL PASS**, with all outstanding NOT TESTED scenarios, are preserved. Paper 1/v1-v5, v5 Under Review, official feedback, milestone/v4 evidence, R2 history, Main/Co-Adviser data, notifications and audit history are untouched. Data API/TLS/private Storage/Production isolation safeguards remain unchanged. Main Adviser discoverability and broader hosted/device acceptance stay deferred. Next is separately authorized pinned protected Preview publication after the one reviewed local commit, followed by owner-led acceptance without manufacturing evidence.


## UI-R1.1 manual acceptance closure (2026-11-11)

**UI-R1.1 — PASS / CLOSED FOR AGREED MANUAL SCOPE.** Owner-reported, not independently reproduced by Codex: both widgets display correctly; Paper 1 figures match milestone details; View Progress reaches the correct project/panel; Help opens, explains verification and closes; responsive layout is usable; and both cards reference the same authorized project. Help positioning and responsive visual inconsistencies are deferred UX observations, not functional failures. **Multi-project switching is NOT TESTED**, because no second existing project was used. Paper 1 showed **0/1 verified**, a **November 30, 2026** deadline and **0 overdue at acceptance**; linked v4 evidence remains unverified, with no completion or new evidence implied.

The [R1 manual closure](R1_MINIMAL_RESEARCH_PROGRESS.md#ui-r11-manual-acceptance-closure-2026-11-11) owns the concise backlog: Help trigger/scroll positioning and viewport-edge adjustment, icon alignment, Reload revisions placement, mobile history rows, version/status badges and Submit PDF hierarchy. The owner may add observations before approving the next bounded refinement scope; no fixes are implemented here. Paper 1/v1–v5, v5 Under Review, feedback, R1 milestone/v4 evidence, R2 history, Main/Co-Adviser data, audit and notifications remain preserved. **R1 PARTIAL PASS, R2 PARTIAL PASS and S3.4B.5 supervision PARTIAL PASS, with all existing deferred NOT TESTED scenarios, remain unchanged.** This documentation-only closure supersedes older UI-R1.1 pending wording below; next action is to consolidate observations and approve scope, with no automatic implementation or publication.

## UI-R1.1 Student Dashboard refinement (2026-11-11)

**Historical implementation checkpoint:** the closure above controls current manual acceptance and next actions; original local evidence and pending direction are retained below.

**Implemented locally; hosted UI-R1.1 acceptance NOT TESTED.** One compact read-only Research Progress card reuses existing R1 authorized milestone reads, explicit Main-verification counts and Manila deadline rules. It shows completed/total, progress, overdue count and nearest upcoming incomplete deadline. A shared local project selector keeps R1/R2 titles, data and links aligned; **View progress** opens the selected project's existing Submissions progress panel. Cards are responsive, with concise accessible Help and honest empty/loading/error states.

No schema/migration/grant, role/permission, environment or provider change; no database/Storage connection, hosted mutation or fixture generation. Paper 1/v1-v5, v5 Under Review and all feedback, supervision, milestone, revision, notification and audit history remain preserved. Existing Data API/isolation safeguards remain unchanged.

Focused local evidence: 16/16 offline tests, bounded synthetic Chromium, TypeScript and targeted ESLint PASS. Isolated one-worker Next.js 16.4.3 webpack build PASS (27/27 page-generation tasks), with no environment files and synthetic non-routable service settings; this is not hosted runtime evidence. Details and the short owner-led Preview plan are in the [R1 widget handoff](R1_MINIMAL_RESEARCH_PROGRESS.md#ui-r11-student-dashboard-widget-2026-11-11).

The incoming R2 closure records remain intact. **R1 PARTIAL PASS, R2 PARTIAL PASS and S3.4B.5 PARTIAL PASS, including all NOT TESTED scenarios, are unchanged.** No full R1/R2 hosted-workflow validation is implied. Main Adviser discoverability stays deferred; this is not R3. Next action is separately authorized pinned Preview publication after the local checkpoint, then owner-led read-only acceptance without creating evidence.


**Last reviewed:** 2026-11-11 (R2 partial acceptance closure; current progress/evidence in Master Context)\
**Scope:** This document defines the stable architecture, product rules,
design decisions, constraints, and long-term direction for ThesiSHS AI.
Current implementation progress, testing evidence, blockers, and
immediate next actions belong in `docs/MASTER_CONTEXT_UPDATED.md`.

## Group-level research project archives (owner decision, 2026-12-04)

Owner-reported local acceptance (2026-12-04): **16 PASS / 0 FAIL / 1 NOT TESTED**. The remaining confirmation-dialog project title, academic status and group-wide impact presentation check is a nonblocking visual acceptance item. Combined recent local acceptance is **42 PASS / 0 FAIL / 1 NOT TESTED** (REV-B/B.1 15/15; REV-C 11/11; archiving 16 PASS). Planned functional development is frozen; the owner confirmed manual UI/UX polishing complete on 2026-12-04. Consolidation is recorded in CURRENT; the contracts below remain preserved. Physical mobile PWA acceptance remains deferred to Preview / NOT TESTED. [CURRENT](archive/checkpoints/CURRENT_2026-12-04_PRE_CONSOLIDATION.md#manual-uiux-polishing-checkpoint-2026-12-04) owns the polishing checkpoint and later consolidation sequence.

Archive lifecycle belongs to the group's existing paper, independently of its academic status, manuscript decisions and repository publication. Only the current eligible designated Group Leader of an active leader-managed group may archive a Draft or Approved project; active upload/pending manuscript review work must finish or be cancelled first. Task/PDF/messaging delegates and ordinary members gain no lifecycle authority. Current Group Leader or current active institutional Main Adviser may restore; Main restoration does not grant a new archive power. Exact current account, group, membership, leadership/designation and paper ownership are rechecked server-side, with stale-state checks and atomic activity logging. Whole-group Admin archive/reactivation is unchanged.

Archiving removes the project from every member's ordinary active selectors and active Tracker aggregates, preserving all records, versions, feedback, official/legacy revisions, milestones, Tasks, Notes, original attribution and Storage objects. Authorized current group members retain read-only project/submission/Workspace history outside Tracker; existing private/deleted-record permissions remain. Archived Tracker access remains current-Main-only/read-only. Archived project mutations are denied server-side; restoration preserves the original academic status. A shared-impact confirmation precedes archive.

Student lifecycle management is located at **Group Workspace > Manage Projects** (`/dashboard/student/workspace?tab=projects`). Active/Archived views list every currently authorized group project independently of the selected project, including when none remain active. Each row separates academic status from archive lifecycle, explains Draft/Approved eligibility, links authorized history and reuses the existing confirmation/action with current server-projected leadership. Ordinary members can view permitted history but receive no lifecycle controls; Main Adviser restoration remains in the existing Adviser group interface. Research Submissions links to the shared management view. Presentation references: [GitHub archival](https://docs.github.com/en/repositories/archiving-a-github-repository/archiving-repositories), [Plane project settings](https://docs.plane.so/projects/project-settings) and [OpenProject project information](https://www.openproject.org/docs/user-guide/projects/project-settings/project-information/); patterns only, no external code or dependencies copied.

Protected archive confirmation (supplemental owner approval, 2026-12-04): exact `ARCHIVE` text and a trimmed nonblank reason of 1-500 characters are mandatory and validated server-side. The dialog names the exact project/title and academic status, warns if currently selected, and explains whole-group impact and preserved history. Existing dialog locking and paper locking prevent duplicate writes. The atomic Activity Log event stores the actor ID, paper/group IDs, original academic status and JSON-quoted reason in its existing description field. No migration or new reason-read endpoint; current Admin-only history access and reviewed-metadata redaction remain, and free-text reasons are omitted from notifications.

After a successful archive commit, existing in-app notification delivery resolves current active Student group members plus the current Main Adviser, deduplicates recipients and uses fixed role-appropriate destinations. Notification errors never roll back the archive or mark the committed mutation uncertain; partial delivery can be reported as saved with a delivery warning and no retry. Restore and no-op requests do not emit archive notifications. Delivery is best effort, with no automatic retry or durable delivery guarantee. Existing recipient-owned notification reads/mutations remain authoritative. Restoration still requires current Group Leader/Main authority and does not require an archive reason.

Active selection remains each account's browser cookie, not a group preference. Stale archived/unauthorized saved IDs fall back server-side to an eligible active project, or no project; the existing action updates the fallback or clears a no-active-project preference. Explicit authorized archived-history links stay historical and do not become the active preference. No real-time synchronization or permanent cross-device database preference. Migration 0033 adds only nullable archive metadata and was installed and verified on the regular local development database on 2026-12-04 under direct owner authorization; hosted installation remains outside this assignment. [CURRENT](archive/checkpoints/CURRENT_2026-12-04_PRE_CONSOLIDATION.md#group-level-project-archiving-2026-12-04) owns installation/evidence status.

## Student last-active research project (2026-12-04)

The four Student research pages share the last active project within the browser using the server-readable `thesishs-student-project` cookie (30-day lifetime; HttpOnly, SameSite=Lax, Secure in production). Its value is scoped to the authenticated account; it is a navigation preference, never resource authority. Each page resolves it only against its current server-authorized project list. A malformed, unavailable or other-account saved selection falls back to the first eligible project, or no project when none is eligible. A separately validated Server Action checks the expected current Student account and current authorized projects before setting it; stale old-account requests cannot overwrite another account's preference. No database preference or permanent default-project feature is introduced; shared project archive lifecycle is specified above. Permanent cross-device default selection remains deferred; the group-project archive assignment does not require duplicating accepted browser persistence with a database preference.

Explicit project/paper URL targets take precedence and retain existing unavailable-target behavior, including submission/feedback context. Confirmed project switches save before navigation; cancellation performs neither the preference write nor navigation. Committed explicit links and eligible fallback selections also become active; their preference write is serialized background work and never registers as a globally guarded academic pending operation. Selectors retain local switching/aria-busy state and double-click prevention; completion/failure releases local state. A late response cannot redirect after unmount or a URL change, and a final navigation check protects drafts or consequential operations started during the wait. Implicit selections are recorded with an in-place URL replacement, preserving other parameters/hash and the Back/Forward stack. Existing Next history integration, deferred/coalesced location notifications, guard ownership, draft retention and academic service/repository authorization remain. Shared shell navigation needs no route redesign because each destination server page resolves the same cookie. Latest Adviser Feedback remains its explicitly labeled group-wide summary.

Implementation is local; source/offline verification does not establish authenticated desktop/browser, installed mobile PWA or Preview acceptance. [CURRENT](archive/checkpoints/CURRENT_2026-12-04_PRE_CONSOLIDATION.md#student-active-research-project-2026-12-04) owns current evidence and owner acceptance.

## Student academic manuscript feedback access (owner decision, 2026-12-03)

Currently active Student accounts may read official narrative manuscript feedback (`feedbacks.comments`, decision, date and original reviewer attribution) for accessible submission versions of papers belonging to their current active research group. The current account, Student role, active group, paper/submission relationship and present membership must be checked server-side, including direct reads. Unrelated groups, removed/former members, archived groups and inactive/non-Student accounts receive no access. Original submitter attribution is preserved. Academic affiliation, leadership and PDF submission delegation do not themselves grant narrative access.

This supersedes original-submitter-only **narrative** visibility. It does not widen criteria-evaluation access, confidential evaluation fields, private Co-Adviser recommendations, internal Adviser notes, messages, PDF access, manuscript submission/review authority or publication rights. Criteria evaluations retain their existing submitter-only predicate. Structured corrections remain group-readable; official response authority and historical individual preservation now follow REV-A below. Tracker verification, completion and publication remain independent.

Source classification: the official narrative table and official decision writer contain no differently classified private field; Co-Adviser recommendations and criteria evaluations have separate storage/read paths. No live historical manuscript/content audit was performed. Newly found ambiguously classified content must remain narrowly restricted pending owner resolution. The [Student handoff](UI_06C_STUDENT_DASHBOARD_REPORT.md#stu-opt-practical-student-workflow-optimization-2026-12-03) owns implementation evidence and outstanding acceptance.

## REV-A official group revision responses (owner decision, 2026-12-03)

One official group response belongs to each immutable correction in revision_group_responses. Current eligible PDF submitters alone edit during the exact latest Revision Required decision window, reusing legacy/managed membership and leader/delegate authority. Current eligible group Students read; Main reads under current designation; other roles gain no editing authority. Preserve actual creator/editor IDs and timestamps, 2,000-character plain text, optimistic revisions and frozen subsequent-submission identity. Saved/Answered never means Approved.

Existing revision_responses remain historical, with own-only Student/across-author Main visibility and unchanged text/authorship. Stop new individual editing; do not promote, merge, backfill or select a historical response as authoritative. Existing legacy freezing remains.

First manuscripts and eligible immediately preceding reviewed versions without structured corrections bypass completion gating. Otherwise every applicable official response must be nonblank and saved; dirty drafts require save or explicit reset/discard, unknown saves require reconciliation. Both manuscript writers independently recheck current authority, version/decision/correction identity, exact response revisions, completeness and frozen state under existing lock order. Submission insertion, applicable official freezing, legacy freezing, audit and intent completion where present are atomic. Failed upload/submission preserves saved responses. Never retry an uncertain write automatically or delete a potentially committed PDF.

Notes may reference the current pending reviewed submission and optionally one of its corrections, with same-paper database integrity and server-side relationship validation. Creator-only ownership, optimistic versions, soft deletion and existing Task links remain. Associations do not silently transfer rounds. Internal Notes are not exposed to Advisers. The [REV-A handoff](REV_A_OFFICIAL_REVISION_FOUNDATION.md) owns migration/privilege details, local evidence and separate database/browser gates; 0032 is installed and verified on regular local development only (see the handoff installation receipt). Tracker verification, decisions, evaluation/privacy and publication are unchanged.

## REV-C Adviser revision inspection (2026-12-04)

Current Main Adviser revision inspection distinguishes responses frozen with the selected manuscript from corrections issued for that version and all project history. Official group answers and historical individual responses stay read-only, separately attributed and scoped by existing authority; unfrozen/differently frozen answers are never inferred as submitted. Draft corrections publish only through the existing Revision Required decision/evaluation transaction and become immutable; Approved excludes draft corrections. There is no per-correction Adviser approval/resolution policy. Manuscript decisions and institutional Tracker verification remain distinct. Unconfirmed official-decision outcomes retain drafts and pause retries until recorded-state reconciliation. The [existing revision handoff](REV_A_OFFICIAL_REVISION_FOUNDATION.md#rev-c-adviser-revision-review-2026-12-04) owns local implementation/evidence and owner acceptance.

## R2 revision management rules (2026-11-11)

The original individual-editing policy in this dated record is superseded by REV-A above; retain its historical acceptance and preservation evidence.

R2 is a bounded extension of official review: current Main alone finalizes immutable structured corrections with the existing Revision Required feedback/status/audit transaction. Approved does not publish draft corrections. Active group Students may view these structured corrections and edit only their own Action Taken during the exact originating latest Revision Required window. Narrative academic manuscript feedback visibility now follows the owner-approved same-group policy above; private Co-Adviser recommendations and criteria-evaluation restrictions remain separate. Nonempty saved text means Addressed, never Approved. Both existing manuscript submission transactions freeze previous responses to the next submission; historical corrections, feedback, responses and versions remain intact. Main can read responses; Co-Adviser/Admin/Panel gain no revision editing authority.

Main UI has Review/Revisions/Co-Adviser tabs with shared secure PDF/header and persistent local drafts. One Student Dashboard widget derives counts for one selected authorized project's latest correction cycle. No per-item approval, new upload/review workflow, R1 dashboard widget or AI scoring is introduced. Reused accepted evidence, recorded as reported, establishes implementation commit `cb2e7d00bdb1864e84e089ecfe204619b493447a` (`cb2e7d0`), 129/129 focused offline tests PASS, successful additive Preview migration 0019, verified runtime grants and backup integrity, completed GitHub branch publication, Vercel integration reporting deployment completed, and confirmed Preview authentication protection. Independent Vercel Dashboard Ready verification is not claimed. See the [R2 handoff](R2_LEAN_REVISION_MANAGEMENT.md#current-partial-acceptance-closure-2026-11-11) and [current Master Context](MASTER_CONTEXT_UPDATED.md#r2-partial-acceptance-closure-2026-11-11).

**R2 — PARTIAL PASS / CLOSED FOR CURRENT ACCEPTED SCOPE.** Owner-reported manual acceptance, not independently reproduced by Codex:

1. Main Adviser Review / Revisions / Co-Adviser tabs visible — PASS.
2. Tab navigation and existing review/delegation controls accessible — PASS.
3. Student Dashboard Revision Checklist widget displays its appropriate empty state — PASS.
4. Student widget navigation opens the relevant submissions area and Paper 1 history remains accessible — PASS.

**NOT TESTED in hosted manual acceptance:** Main Adviser creation and official finalization of structured revision items on hosted Preview; Student Action Taken persistence and Pending/Addressed transitions with actual revision records; Dashboard counts with real revision items; historical response preservation after a later manuscript submission. Local automated tests cover these scenarios; full hosted R2 workflow validation is not established.

Preserve Paper 1/v1–v5, v5 Under Review, existing official feedback, Main/Co-Adviser designations and recommendations, the R1 milestone and its linked evidence, notifications and audit history. Avoid unnecessary fixture creation; no additional test projects, uploads, revision items, responses or fixtures are authorized. Deferred acceptance can resume when legitimate eligible revision records exist and the specific owner-led actions are separately authorized. R1 PARTIAL PASS and Phase 10 supervision S3.4B.5 PARTIAL PASS remain unchanged; deferred R1 acceptance is not an R2 prerequisite. The next development recommendation is to agree one bounded, separately scoped R3 requirement; this documentation-only closure does not select or authorize a feature or further execution. This current closure supersedes older R2 future-work and next-action labels below; their historical acceptance results remain unchanged.

## Preview Web Push closure (P.3F.3, recorded 2026-11-05)

**CLOSED / PASS for the agreed synthetic Preview scope.** Migration 0015 and runtime grants, Preview-only VAPID, the configured Ready deployment at `f82a08105158713ffad5161c0235fac1d23327fd`, and Android Adviser enrollment are verified. The owner confirmed notification receipt after a synthetic Student submission and tap navigation to Adviser notifications. See the [current closure evidence and next phase](MASTER_CONTEXT_UPDATED.md#p3f4-web-push-closure-and-development-handoff-2026-11-05). This supersedes older disabled/unapplied/unverified P.3 status labels below within their historical checkpoints; missing configuration still defaults off in other environments.

Production readiness/release, iOS and broader device/reliability testing, and retained hosted security/Storage acceptance remain deferred. That November 5 recommendation is historical: P.4 and the owner-accepted S3 supervision scope have subsequent closure evidence in the [current Master Context](MASTER_CONTEXT_UPDATED.md#current-handoff-2026-11-10). R1's accepted partial closure is recorded below; R2's accepted partial closure is recorded above. R3 remains separately scoped future work, and no roadmap entry automatically authorizes execution.

## Future release policy (owner decision, 2026-11-05)

**R1 minimal tracker (owner-approved Option B): R1 — PARTIAL PASS / CLOSED FOR CURRENT ACCEPTED SCOPE**, 2026-11-11. Commit `1fe763d51c42e444494dc632e7de34dcced153e4` is published; Preview 0018/minimum grants are verified and deployment `48w9yguhD2iDAH4n4ZccTYLTsyPF` is recorded. Reused local evidence is 75/75 focused offline tests PASS. Owner-reported PASS covers nested Main access, milestone/deadline creation, Student visibility/permissions, linking v4 / Revision Required and remaining incomplete. Main navigation is Research Groups → group Details → Research Projects → Research progress for the paper title (`/dashboard/adviser/groups`). Main verification with Approved evidence and clearing verification after an evidence change remain **NOT TESTED** in hosted acceptance. Paper 1 has no Approved evidence; preserve v1–v5, v5 Under Review, official feedback, the milestone linked to v4 and audit/notification history. Additional fixture creation is deferred; resume completion testing later only with legitimately Approved same-paper evidence and separate authorization. Milestones remain paper-scoped/current-Main managed, with exact-evidence verification, clearing on real title/deadline/evidence changes, no-op/newer-upload preservation, Asia/Manila overdue dates and verified counts without weights/AI scoring. These implementation rules are not additional hosted PASS claims. Feedback/privacy/review/Co-Adviser boundaries are unchanged. The [R1 handoff](R1_MINIMAL_RESEARCH_PROGRESS.md#current-closure-and-evidence) and [current Master Context](MASTER_CONTEXT_UPDATED.md#r1-partial-acceptance-closure-2026-11-11) own detailed evidence and limits. Next development is separately scoped R2 revision management; R2/R3 implementation remains deferred.

**Workflow refinement (owner decision, 2026-11-10):** the [Preview playbook](THESISHS_PREVIEW_DEPLOYMENT_PLAYBOOK.md) is the canonical two-prompt procedure: approved feature implementation, dependency/operator preparation and focused checks with one local commit only if explicitly authorized; then separately authorized pinned fast-forward push/automatic protected Preview publication. The owner performs hosted manual acceptance one action at a time after publication stops. Reuse unchanged [configuration/fixture evidence](VERCEL_PREVIEW_BASELINE.md) and applicable [prevention entries](PHASE10_S34B1_PREVIEW_OPERATOR.md#preview-prevention-register); do not duplicate checklists here. Hosted migrations/grants, fixture creation/cleanup, sensitive configuration, destructive/unbounded writes and Production retain separate explicit approvals. Prompt count never overrides those boundaries.

| Change | Minimum release procedure |
|---|---|
| UI or backend behavior | Review the exact diff, run relevant existing focused checks, deploy the reviewed commit to Preview and perform focused acceptance of the changed workflow. |
| Additive migration | Verify the exact environment/target, applicable ledger and migration source; use the approved guarded operator path, apply only the intended migration/minimum runtime permissions, and validate schema, privileges and existing-record preservation. Do not replay historical migrations or reset sequences. |
| Destructive change | Add appropriate private backup/recovery precautions and verified restoration evidence before an explicitly approved destructive operation. |

Do not repeat the synthetic-account backup/export/restore setup for routine releases. Reuse existing tooling and evidence; avoid broad suites, new frameworks or repeated preparation without a relevant change or failure. Keep Preview separate from Production; Production readiness and release require their own approval. This policy supersedes blanket historical recovery/preparation requirements for routine releases, without weakening authorization, target verification or destructive-change precautions.

**P.3F.0 local source checkpoint (2026-11-01):** P.3C/D implementation and P.3E corrections are reviewed for one local commit, with the [owner activation checklist](PHASE10_P3_ACTIVATION_CHECKLIST.md). P.3E.2 passed 20 real PostgreSQL checks in a fresh disposable cluster with complete cleanup; this does not apply 0015 to any existing local/hosted project database. Push remains disabled and real VAPID/device delivery unconfigured/unverified. F.0 final smoke (83 reported tests), TypeScript, targeted ESLint, manifest/lock and offline migration-integrity checks pass. Full configured build/prerender, hosted identity/grants/provider exposure, protected worker behavior and Android/iOS delivery remain gates. Live Vercel settings were not inspected. Earlier preparation/unimplemented/unapplied wording below is historical within each checkpoint; latest Master Context controls current status. No push, merge, deployment or automatic P.3F.1.

**P.3E.1b dependency checkpoint (2026-11-01):** Next.js/eslint-config-next 16.4.3 and Zod 4.6.6 are pinned; compatible lock-only transitives source-map-js 1.2.2 and baseline-browser-mapping 2.11.34 address the prior runtime audit entries. React/ReactDOM 19.2.4 and web-push 3.6.7 remain unchanged. No source/schema/API compatibility changes were required. The post-update audit has zero runtime findings and 23 development-only affected package entries (three high, 20 moderate), retained for separate tooling review. This is not comprehensive security acceptance. The 118-test isolated compatibility bundle, TypeScript, targeted ESLint and credential-free production compile pass; complete build prerender/finalization still requires approved configuration. P.3E.1a's key-ID comparison remains authoritative. Push stays disabled, 0015 unapplied, and hosted/device/release gates remain. P.3E.2 requires separate scope; see the latest Master Context evidence.

**P.3D local delivery integration (2026-11-01):** server-only Web Push signing/encryption and post-commit research hooks are implemented with isolated verification. This supersedes older no-sender/no-event-hook wording only for local source. Push remains disabled by default; migration 0015 is unapplied and no real VAPID credentials or device delivery are configured/verified. The only payload is `{v:1,destination:'student-notifications'|'adviser-notifications'}`; existing worker text and in-app messages are unchanged. One optional attempt uses Next.js `after()` from the upload/feedback request adapter, never the generic notification creator. Initial/revised uploads require fresh acknowledged completion; review decisions require successful persistence. Exceptions never reverse academic success. Current active recipient role, subscription lease, generation and VAPID identity remain authoritative.

Enrollment and delivery now require the same validated matching `THESISHS_WEB_PUSH_PUBLIC_KEY`/`THESISHS_WEB_PUSH_PRIVATE_KEY`, `THESISHS_WEB_PUSH_KEY_ID`, `THESISHS_WEB_PUSH_SUBJECT`, trusted `THESISHS_PUSH_ORIGIN` and exact `THESISHS_WEB_PUSH_ENABLED=true`. No duplicate `VAPID_PUBLIC_KEY` source or public private-key variable is introduced. Missing/malformed material fails closed; public DTOs exclude private key/contact. A three-second delivery target includes lazy import/lookup/network/cleanup, with a conservative request cutoff and no late-start/late-send after detected expiry. Guarded database/pool/identity/commit waits and native DNS cannot all be forcibly cancelled; this is not an absolute three-second completion guarantee. No retries, queue, cron, analytics, public send endpoint or offline data cache. See the latest Master Context for dependency advisories, evidence and separately authorized P.3E prerequisites.

**P.3C.2 local client foundation (2026-11-01):** shared authenticated Student/Adviser enrollment UI, root push/click-only worker and explicit PushManager subscription/cleanup are implemented. Default-disabled configuration prevents new registration/permission/subscription; no worker fetch interception, private offline caching or sender exists. Controlled route keys pass through normal authentication and the Adviser draft guard. Browser operations never silently transfer an unmatched subscription between accounts. This supersedes P.3C.1's no-worker/UI wording only for this local source checkpoint; migration 0015, credentials/activation and actual device delivery remain pending. P.3D requires separate authorization; Web Push is not operational or device-accepted.

**P.3C.1 local implementation (2026-11-01):** the minimal Student/Adviser push-subscription backend is implemented but not activated. Additive migration 0015 is prepared and has not been applied. Enrollment defaults off (`THESISHS_WEB_PUSH_ENABLED=false` when absent); no worker, enrollment UI, VAPID key pair, sender dependency, delivery or research-event integration is included. One active enrollment per user is protected by unique constraints, serialized generation comparisons and capability-free disabled markers. This narrow backend scope supersedes older blanket P.3-unimplemented wording; it does not establish operational or device-tested push. P.3C.2 requires separate authorization; P.1/P.2 closure and other roadmap/security gates remain intact.

------------------------------------------------------------------------

## 1. Project Overview

**ThesiSHS AI** is a thesis/research evaluation and repository system
designed for Senior High School research groups. It provides a workflow
for managing research projects, student submissions, adviser feedback,
and a published repository of approved research.

### Target Users

-   **Admin:** System oversight, user management, group monitoring, and
    repository administration
-   **Adviser:** Create/manage research groups, manually assign/remove
    students, review submissions, provide feedback/decisions
-   **Student:** View their assigned group, create research projects,
    submit documents, receive and act on feedback
-   **Panel:** Role exists in the system but Panel Evaluation is **not
    actively developed** unless the roadmap is explicitly changed

### Project Goals

1.  Support the complete research project lifecycle: creation →
    submission → review → feedback → approval/revision
2.  Maintain research submission and feedback history without
    overwriting prior versions
3.  Provide role-based access control with strong authorization
    enforcement
4.  Offer a published repository of approved research accessible to
    authenticated users
5.  Provide limited adult-only AI interpretation of authorized aggregate
    administrative/workflow statistics, and a non-AI Student system guide

------------------------------------------------------------------------

## 1B. Capstone-Scale Development Principles (Owner Decision, 2026-10-09)

ThesiSHS AI is a college capstone deployment project. Prioritize a functional, secure, demonstrable system on the existing Next.js, PostgreSQL, Supabase and Vercel stack.

- Prefer free tiers, existing services, minimal dependencies and the smallest clear implementation within the current layered architecture.
- Avoid unnecessary dashboards, microservices, enterprise monitoring, elaborate infrastructure and excessive abstraction. Add infrastructure only for a demonstrated technical requirement; use the existing stack first.
- Keep Codex prompts, implementation, documentation and tests focused and token-efficient. Reuse verified work; do not repeat completed audits or introduce planning phases without an actual technical blocker.
- Test critical authorization, ownership/privacy, consent, database integrity, functionality and relevant regressions. Repeat or broaden checks only for changed code, failures or unresolved concerns.
- Capstone simplicity never relaxes active-account/current-role authorization, independent adult verification, explicit versioned consent, suppression, fixed-input/output validation, provider isolation or safe fallback. Student guidance remains static; AI never makes academic decisions.
- Separate a bounded local synthetic-data demonstration from deployment authorization. Local test evidence does not prove shared Vercel quotas, network controls or real-data readiness. Resolve genuine deployment blockers with the smallest feasible existing service, not a speculative enterprise platform.

### Research Before Implementation Policy (Owner Decision, 2026-10-27)

This permanent development policy applies to future Codex tasks within the owner's authorized scope. Operational instructions are in [AGENTS.md](../AGENTS.md#research-and-supplementary-skills). Research does not authorize implementation, dependencies, external services or separately gated database, Storage, environment, migration, AI or deployment operations.

**Research triggers.** Conduct preliminary research before implementing unfamiliar, technically uncertain, security-sensitive or architecturally significant features. Routine UI refinements, simple bug fixes and established project patterns do not require external research unless a material uncertainty is identified.

**Research priority.** Consult these sources in order, stopping when sufficient evidence is available:

1. Existing ThesiSHS AI source code and implementation patterns.
2. Canonical project documentation and approved architectural decisions.
3. Official framework, library and provider documentation.
4. Relevant, reputable open-source GitHub implementations.
5. Custom implementation when existing approaches are unsuitable.

Third-party examples must never override established project requirements. Existing source is evidence of implementation, not permission to bypass approved requirements or security rules. Retain the requirement to read the relevant installed Next.js guide in `node_modules/next/dist/docs/` before writing code.

**Exact use case.** Before searching external implementations, define the problem, expected feature behavior, relevant stack, existing architecture and integration constraints, authentication/authorization/privacy requirements, and performance/maintainability considerations. Formulate specific search queries from these details rather than generic feature names.

**GitHub evaluation.** When open-source comparisons are useful, shortlist approximately **2–3 relevant candidates** by default. For each, evaluate and report:

- Repository name and URL.
- License type, intended-reuse restrictions, attribution and compliance obligations.
- Most recent commit date and, especially, latest relevant implementation activity; distinguish unrelated repository activity from maintenance of the selected approach.
- Maintenance status and potential abandonment indicators.
- Framework and dependency compatibility with the actual project stack.
- Security concerns supported by verifiable evidence.
- Suitability for ThesiSHS AI's use case and constraints.

GitHub stars alone are not evidence of quality. Explicitly label license, maintenance or security information **unverified** when it cannot be verified; do not imply that absence of known findings proves security. Do not copy externally licensed code until the license permits the intended reuse and relevant attribution/compliance obligations are satisfied. Unknown or incompatible licensing requires owner approval and appropriate review before copying; owner approval does not replace valid license permission.

**Implementation selection.** Compare architectural compatibility, security/privacy, maintainability, performance, licensing, dependency complexity and implementation effort. Prefer adapting established patterns over copying entire implementations. Avoid new dependencies or architectural changes when the existing codebase can safely satisfy the requirement.

**Research efficiency.** Keep research proportional to the task. Prefer official documentation when sufficient, avoid unnecessary repeated searches and limit GitHub comparisons to 2–3 strong candidates by default. Do not conduct extended research for routine changes or add testing frameworks solely to validate a borrowed pattern. If external browsing is unavailable, report the limitation and rely on verified local resources, recording remaining uncertainties. Research should improve implementation quality without unnecessarily delaying development.

**Security and preservation.** All adopted approaches must preserve server-side role and ownership authorization; the existing PostgreSQL/Drizzle layered architecture; JWT authentication and established session security; Supabase private document access; research submission version history; Student, Adviser and Admin workflow rules; approved AI eligibility/privacy restrictions; and environment isolation/migration safeguards. Do not weaken security or introduce external services without explicit authorization. All existing non-negotiable security controls and separate execution gates remain in force, including hard-disabled Groq.

**Implementation reporting.** When external research materially influences a development task, include a concise summary of:

1. The exact use case.
2. Sources or repositories consulted, with links.
3. License and latest relevant commit information for shortlisted GitHub repositories, with supporting evidence and any unverified details.
4. Approaches compared.
5. Selected approach and justification.
6. Security or compatibility considerations.
7. Remaining uncertainties.

Do not claim a repository, vulnerability, license or dependency has been verified without evidence. Research findings and task-specific evidence belong in the task report and, when a current checkpoint actually changes, Master Context; this durable policy does not require duplicating it there.

Current model/terms findings, proposed limits, consent wording and approvals belong in Master Context; they do not constitute provider activation or completed deployment evidence.

------------------------------------------------------------------------
## 1A. Platform Strategy

**Installed PWA direction (P.1 foundation, P.2B authorized 2026-10-31):** Keep one Next.js application and shared backend. Regular browsers retain the responsive core workflow; standalone presentation adapts to available width and input capabilities using the shared dashboard shell. Display mode is presentation-only, never installation proof or an authorization boundary. Expo React Native is frozen. Adviser Desktop PDF review (P.2B) has owner-reported core acceptance; P.2C.2 passed 6/6 and P.2C.3a passed 4/4 owner checks. P.2C.3b is owner-accepted; P.2C.3c owner acceptance and P.2D remain pending. **P.3 is Minimal Research Push Notifications using Web Push API + VAPID for installed Mobile PWA Student/Adviser use; QR Code Research Navigation is no longer approved.** P.3 implementation, P.4 Admin Desktop Publication Oversight and R.1-R.3 Research Progress Tracker and Revision Management remain separately authorized future work. See the [P.1 handoff](MASTER_CONTEXT_UPDATED.md#phase-p1-installed-pwa-platform-foundation-2026-10-30) and [P.2B handoff](MASTER_CONTEXT_UPDATED.md#phase-10p2b-adviser-pdf-workspace-implementation-2026-10-31).

**Adviser PDF review contract:** Reuse the existing authenticated Adviser detail route and shared review/signing services. The owner reports native private-PDF iframe compatibility PASS in Edge and Brave; this is owner-led evidence, not a new Codex execution. Native viewer appearance can differ. No PDF.js or public PDF endpoint is required. The P.2C.2 design uses approximately 58% PDF / 42% review, excluding gap, with a wider route-specific desktop cap and taller reading viewport. It requires P.1 standalone presentation, a fine pointer with hover and sufficient container space; ordinary browsers and compact windows stay stacked without remounting feedback. Width refinements must stay scoped to this detail route and preserve sidebar behavior. Future criteria/rubrics require separate approval. P.2C.3a reserves only an honest, noninteractive Assessment Criteria notice; it does not implement or require assessment criteria, grades or scores, and completed reviews omit it.

P.2C.3 preserves those proportions and uses shared content rows where supported, plus a compact labeled PDF toolbar. Manrope is the principal shared application font via the root Next.js font loader, with variable weights, swap display and sensible system fallbacks. Native controls inherit it; native PDF fonts are excluded. Retain the full OFL notice and do not add font packages or checked-in font binaries merely to style the application.

Adviser comments/decisions use explicit two-phase confirmation: Review & Confirm Decision validates and captures the immutable submission ID/comments representation/decision; confirmation shows the actual decision and full, safely formatted feedback. Back to Edit preserves the complete draft. Only Confirm & Submit dispatches the existing action, once, after rechecking the snapshot. No review countdown or automatic submission. Edits and navigation/disposal invalidate confirmation. After dispatch cancellation is unavailable. Failures retain drafts; success comes only from the Server Action result. Ignore stale UI responses, and require reload for a restored form whose already-sent outcome is unknown. This client safeguard does not replace server authorization or duplicate-decision protection. PDF-expiry timers remain independent and required.

P.2C.3b supports only bold, italic, underline, bulleted lists and numbered lists within feedback. Existing `feedbacks.comments` remains PostgreSQL `text` and API/DTO comments remain strings. Legacy text is literal, including Markdown/HTML-looking symbols; no records are converted. New formatted content uses the explicit versioned `\u001eTHESISHS_FEEDBACK:1\n` JSON envelope defined in `lib/utils/feedback-content.ts`. Only flat paragraphs/lists and text runs with three boolean marks are accepted. Both action validation and the service enforce meaningful nonblank text and the existing 5,000-character trimmed UTF-16 length rule, excluding encoding overhead, plus strict structure/size limits. All three existing feedback readers and confirmation use the shared React text/element renderer; arbitrary HTML, links, media, arbitrary fonts/colors and nested lists are not supported. Paste is plain text. No migration or assessment functionality. P.2C.3a acceptance is owner-reported 4/4 PASS; P.2C.3b is owner-accepted without a supplied case breakdown; P.2C.3c is owner-reported 5/5 PASS. P.2C.4 extended-window/manual renewal and P.2C.4a 6/6 are owner-accepted. P.2D is locally CLOSED — PASS.

P.2C.3c adds only formatting presentation: the official React Bits Warm Tooltip grouped around the same five icon-only native controls, using separately authorized and pinned Motion 12.43.0. Keep accessible names, native command state/selection/undo, 38px fine-pointer desktop / 44px touch targets, focus-visible hints, shared theme/font tokens and live reduced-motion support. Retain upstream source provenance and full MIT + Commons Clause notice; Motion's MIT notices are separate. Do not market or redistribute the vendored component as a standalone library. Only existing Adviser editor/review scroll surfaces receive thin, discoverable native scrollbars with hover/focus emphasis and accessibility/native fallbacks; no global hiding, scroll-state timers or PDF viewer scrollbar changes. Tooltips and icons must not change feedback data, review authorization or explicit confirmation semantics. Production chunk sizing and physical-device/assistive-technology acceptance remain separate checks.

PDF access starts only with an explicit preview, separate-open or renewal action. Signed URLs are bound to immutable submission IDs and held in component memory, never browser storage, logs or a service-worker cache. Under P.2C.4 the Adviser review workspace alone selects a fixed, validated `adviser-review` purpose: the server rechecks active Adviser ownership and persisted document binding before requesting a 1,800-second URL. Its conservative 1,680-second local renewal threshold starts before signing, includes latency and is not server-expiry metadata. Local expiry clears the active URL/iframe and requires explicit renewal; no automatic signing or polling. Foreground checks reassess expiry, and stale responses are ignored. Default Student/legacy Adviser downloads, Admin/publication and all repository view/download paths retain 300 seconds. No client-supplied expiration is accepted. Clearing local state cannot revoke an issued URL or bytes already loaded/downloaded; existing capabilities may survive session/authorization changes until provider expiry, while subsequent signing requests repeat authorization. An iframe load event alone is not rendering acceptance; keep the separate-opening fallback available. Owner evidence now records P.2C.3c 5/5 PASS, P.2C.4 extended-window/manual-renewal acceptance and P.2C.4a 6/6 PASS; P.2D final verification is recorded in the current Master Context.

Version navigation uses minimal server-filtered ID/version/status metadata for the selected, currently owned project. Feedback remains tied to its exact submission, with in-memory dirty-state guards for version changes, ordinary links, logout and page unload. Native browser Back/Forward, other programmatic App Router navigation and mobile process termination do not have universal draft protection; page controls provide the conservative confirmation flow. No browser-storage draft persistence is introduced. Start Review must still match `Submitted` in the SQL update; zero affected rows return a safe conflict instead of overwriting a later state. Atomic group-ownership revalidation during concurrent reassignment remains a separate deferred security review.

**Phase 10.P1 closure (2026-10-30): CLOSED — PASS for the agreed local implementation and manual acceptance scope.** The owner reports six manual checks, **6 PASS, 0 FAIL**, with no observed browser, navigation, layout or runtime errors; these were not independently executed by Codex. Earlier Codex automated/static evidence remains separate. Production build and broader cross-device/browser acceptance, including physical Android/iOS, remain pending/deferred. This closure authorizes the reviewed local eight-file commit only; no push, deployment, provider activation or P.2 implementation. See the [closure evidence](MASTER_CONTEXT_UPDATED.md#phase-10p1-closure-and-local-git-checkpoint-2026-10-30).

ThesiSHS AI follows a **PWA-first platform strategy**. Phase 10.2F records owner-reported physical-device acceptance on protected Preview: Windows 6/6 PASS and Android Chrome 6/6 PASS, total 12 PASS, 0 FAIL, 0 BLOCKED; Codex did not independently execute these checks. The tested scope covers installation/launch, Student session reopening and logout protection, plus Windows standalone launch and Android mobile layout/navigation. This acceptance does not establish offline support, push notification reliability, Expo React Native readiness or production release approval. Existing 10.2E hosted-security deferrals and synthetic-data restrictions remain unchanged. See the [PWA acceptance handoff](MASTER_CONTEXT_UPDATED.md#phase-102f-pwa-acceptance-closure-2026-10-29).

-   **Primary platform:** The system is developed for delivery as a
    Progressive Web App (PWA), providing the main experience across
    desktop and mobile devices.
-   **Mobile:** Mobile users should initially access ThesiSHS AI through
    the responsive PWA rather than through a separate native mobile
    application.
-   **Desktop:** Desktop users should initially use the PWA. A separate
    desktop application is deferred.
-   **Electron:** Electron may be considered in the future only if
    substantial desktop-specific requirements demonstrate capabilities
    that the PWA cannot reasonably provide.
-   **Push notifications:** Device push notifications may be added to
    the PWA in the future. Push notifications are not currently
    implemented; the current notification system is in-app only.
-   **Shared platform:** Any future client application must use the same
    underlying ThesiSHS AI backend, authorization rules, research data,
    submissions, repository records, and shared platform services rather
    than becoming a separate system.

**Platform direction clarification (owner, 2026-10-21):** The professor expects specialized or unique Mobile and Desktop functionality beyond the ordinary Web experience; no explicit PWA prohibition or Electron requirement was reported. Preserve the existing Next.js PWA while evaluating that requirement. The separate Expo React Native repository `https://github.com/Genryux/thesishsai` is a candidate standalone Mobile client, not an approved or integrated application. Desktop initially remains the PWA; specialized capabilities and Electron require separate justification and authorization. No platform-specific feature is approved by this direction alone.

Future clients must share the existing services, PostgreSQL, server-side authorization and private Supabase Storage. Expo cannot be assumed to reuse browser Server Actions directly: secured API contracts and compatible authentication must be designed and approved first. External mobile ZIP-audit findings are unverified against the actual mobile source; retain their provenance and integration risks in the Master Context. Do not attribute those findings to the Next.js application.

------------------------------------------------------------------------

## Approved Preview-first deployment and testing decision (2026-10-22)

The owner-approved deployment sequence is **minimal test-environment preparation -> isolated Vercel Preview preparation -> separately approved Preview deployment -> owner-led manual acceptance -> focused corrections -> production readiness -> separately authorized production release**. It supersedes the earlier proposed 10.3 deployment / 10.4 smoke-test sequence. Current checkpoints and evidence belong in Master Context; roadmap approval alone does not authorize execution.

- Keep Preview and production database/Storage targets and secrets isolated. Preview uses synthetic data only and never establishes production readiness by itself.
- Standing owner security policy (2026-11-09): **ThesiSHS AI requires the Supabase Data API to remain disabled in Preview and Production. Database migrations and runtime access must not depend on enabling the Data API.** Keep it disabled for development and testing too; use approved PostgreSQL workflows, never a REST/PostgREST workaround. If observed enabled, STOP and report a security-policy violation; do not toggle or change configuration without separate authorization. Dashboard evidence and any post-refresh confirmation must retain their actual provenance/date.
- Approved reuse clarification (2026-10-23, R4A): local Development PostgreSQL remains separate from the initialized hosted Preview PostgreSQL in existing test Supabase project `cbkplqkkjuoglpimwmib`. Development/Preview intentionally share test Storage and its privileged-key trust boundary; Production receives separate clean database/Storage resources. Hosted connections require explicit server-only CA trust with certificate and hostname verification. The unused Data API is disabled; detailed verification limits and completed initialization evidence are recorded in Master Context.
- Local preparation is complete: migration 0014 applied/verified, distinct operator/private recovery PASS and private PDF-only exact-10-MiB bucket configured. **PHASE 10.2E — ACCEPTED FOR CONTROLLED PREVIEW TESTING, WITH DEFERRED HOSTED SECURITY GATES.** The owner reports hosted Student/Adviser workflow PASS (19/19); the retained read-only Storage result confirms signed 206 and three unsigned 400 responses, four GETs, zero writes/database connections. These results cover their tested methods only. Actual synthetic group is `PreviewGroup` (ID 1), research project ID 1. Production is not deployed. See the [current closure](MASTER_CONTEXT_UPDATED.md#phase-102e-closure-and-handoff-2026-10-28); earlier requirements to complete all security checks before any Preview testing are superseded only for this owner-approved controlled synthetic scope.
- Hosted anonymous submitted-document action denial, cross-group Student/Adviser isolation, signed-upload capability path isolation, actual capability expiry enforcement and Storage policy review remain NOT VERIFIED and are deferred to production readiness. 10.2E.5H was blocked before a hosted request, not a demonstrated authorization failure. Controlled Preview acceptance does not authorize public production, real Student research data, unrestricted external users or comprehensive hosted-security claims. Production readiness must revisit these checks before institutional rollout.
- Application upload intent lifetime is 15 minutes; the documented provider upload capability lasts approximately two hours; requested download TTL is 300 seconds. An issued capability may remain usable after intent expiry/cancellation. Finalization rechecks authorization and validity; cancellation does not revoke the provider capability. Treat this as an architectural limitation requiring production assessment, not a confirmed exploit.
- Preparation requires the existing guarded migration tooling, a private restorable backup, record-preservation checks and separately authorized migration execution. Operator credentials must remain distinct from runtime credentials; do not bypass target or recovery safeguards.
- Supabase documents remain private, PDF-only, with an exact **10 MiB (10,485,760-byte)** bucket/file limit and server-side validation before academic finalization. Bucket and resource changes need their own approved scope.
- Prefer owner-led manual browser acceptance of visible workflows. Use focused security/regression tests and appropriate TypeScript, lint, build and migration-integrity checks. Reuse explicitly approved synthetic accounts safely; avoid unnecessary fixtures.
- Necessary browser automation must be sequential and bounded in time/concurrency; stop after significant infrastructure failure. Defer extensive Playwright matrices, repeated full-system acceptance, large fixture environments, parallel browser sessions, demo-stage load tests and generalized frameworks. Preserve useful tests/tools and historical evidence. Broader concurrency, reliability and load evidence may be required before genuine production use.
- Mandatory Student email verification is deferred for initial deployment. Stage 1 verification remains optional; real outbound email is deferred. Groq remains hard-disabled. Production release, provider activation and native-platform work retain separate approval gates.

------------------------------------------------------------------------

## 2. Technology Stack

### Core Framework & Language

-   **Next.js:** 16.3.8 (App Router; verified package checkpoint)
-   **React:** 19.2.4
-   **TypeScript:** 5.x
-   **Node.js:** Required by the Next.js application/runtime

### Backend & API

-   **Server Actions:** Next.js native server-side functions called from
    client components
-   **Zod:** Input validation and schema enforcement
-   **Jose:** JWT token generation and verification
-   **Bcrypt:** Password hashing

### Database

-   **PostgreSQL:** Primary database
-   **Drizzle ORM:** Query builder and database access
-   **Drizzle Kit:** Schema management and migration generation

### Storage

-   **Supabase Storage:** Private bucket-based document storage
    -   Bucket: `research-submissions` (private)
    -   Document format: PDF only
    -   Maximum file size: 10 MB
    -   Access method: Server-generated signed URLs with 300-second / five-minute default expiry; authorized Adviser review uses 1,800 seconds under P.2C.4

### Frontend & Styling

-   **Tailwind CSS:** 4.x
-   **React Components:** Server and client components through the
    Next.js App Router

### Testing

-   Owner-led manual browser acceptance is preferred for visible workflows. Focused security/regression and static/build checks remain appropriate. Playwright is available for necessary bounded, sequential checks; extensive suites are deferred under the approved testing decision above.

### Deployment

-   **Target:** Isolated Vercel Preview first; production release separately authorized.
-   Preview and production require separate database/Storage mappings and secrets; configuration or local evidence alone does not establish deployed readiness.

------------------------------------------------------------------------

## 3. Application Architecture

### Layered Architecture

``` text
┌─────────────────────────────────┐
│  Pages / UI Components          │ React Server Components & Client
├─────────────────────────────────┤
│  Server Actions                 │ Direct server-side entry points
├─────────────────────────────────┤
│  Validation (Zod)               │ Input validation & normalization
├─────────────────────────────────┤
│  Services                       │ Business logic, authorization, workflows
├─────────────────────────────────┤
│  Repositories                   │ Database access through Drizzle ORM
├─────────────────────────────────┤
│  Drizzle ORM & PostgreSQL       │ Data persistence
└─────────────────────────────────┘
```

**Key principle:** Authorization is enforced **server-side** in
services. UI hiding is not access control.

### Core Modules

#### Authentication & Authorization

-   **Location:** `lib/auth/`
-   `jwt.ts`: Token creation and verification
-   `session.ts`: HTTP-only secure cookie management
-   `roles.ts`: Role ID constants and helpers
-   `authorization.ts`: `requireAuth()`, `requireRole()`, and
    access-control helpers
-   `hash.ts`: Password hashing utilities

#### Services

-   **Location:** `lib/services/`
-   Business logic, authorization, workflows, and domain rules are
    implemented here.

#### Repositories

-   **Location:** `lib/repositories/`
-   Thin data-access layer using Drizzle ORM.

#### Server Actions

-   **Location:** `lib/actions/`
-   Public async functions using `"use server"` and serving as
    server-side entry points for client interactions.

#### Validation

-   **Location:** `lib/validations/`
-   Zod schemas for input validation.

### Client-Side Pages & Routes

#### Authentication Routes

-   `app/(auth)/login/page.tsx`
-   `app/(auth)/register/page.tsx`
-   `app/page.tsx`

#### Protected Dashboard Routes

-   `app/dashboard/`
-   `app/dashboard/admin/`
-   `app/dashboard/adviser/`
-   `app/dashboard/student/`
-   `app/dashboard/repository/`

------------------------------------------------------------------------

## 4. User Roles & Permissions

### Role IDs

  -----------------------------------------------------------------------
  Role ID                 Role Name               Description
  ----------------------- ----------------------- -----------------------
  1                       Admin                   System administration,
                                                  oversight, and
                                                  repository management

  2                       Adviser                 Group
                                                  creation/management,
                                                  student assignment, and
                                                  submission review

  3                       Student                 Assigned-group research
                                                  creation and submission

  4                       Panel                   Defined in the system
                                                  but not actively
                                                  developed
  -----------------------------------------------------------------------

### Key Authorization Rules

#### Admin

-   View/manage users, groups, and research papers within administrative
    permissions
-   Publish/unpublish approved research
-   Access administrative oversight and reporting features

#### Adviser

-   Create groups
-   Add/remove students from own groups
-   Review submissions belonging to own groups
-   Provide feedback and review decisions

#### Student

-   Work within their assigned group
-   Create research projects
-   Submit documents
-   View feedback and review outcomes

#### Panel

-   Panel Evaluation is not implemented in the active development scope.

------------------------------------------------------------------------

## 5. Major Features & Workflows

### Authentication & Session Management

-   User registration and login with password hashing
-   JWT-based sessions
-   Seven-day session expiry
-   HTTP-only secure cookies
-   Role-based access control

### Research Group Management

-   Adviser creates groups with strand, section, and school year
    metadata
-   Adviser manages group membership by assigning/removing students
-   Students do not self-join groups
-   A student may have one active group membership

### Research Project Creation

-   Students create research projects within their assigned group
-   Research metadata includes title, abstract, category, and keywords
-   New research begins in Draft status

### Submission & Versioning

-   Students submit PDF documents
-   Submissions are versioned (`v1`, `v2`, `v3`, ...)
-   Previous submission history is preserved rather than overwritten
-   The database enforces unique `(paper_id, version)` values

### Adviser Review Workflow

-   Adviser starts a review, moving the submission into review status
-   Adviser provides feedback and a decision
-   Decision options are:
    -   **Revision Required**
    -   **Approved**
-   Related research/submission status is kept consistent with the
    review workflow
-   Students receive the resulting feedback/notification

### Notifications

-   Notifications are currently **in-app only**
-   Adviser is notified when a student submits a new version
-   Student is notified when an adviser makes a decision
-   Notification failure must not block the primary research operation;
    failures are logged/handled separately

### Activity Logging

-   Important adviser review decisions are recorded for audit purposes
-   Logged actions include approval and revision-required decisions

### Published Repository

-   Admin publishes approved research to the repository
-   Authenticated users can browse published research
-   Search fields:
    -   Title
    -   Abstract
    -   Keywords
-   Filters:
    -   Category
    -   School year
    -   Strand
-   Ordering: newest first only (owner-approved lean Phase 6, 2026-10-08)
-   Pagination: 10 results per page
-   Document access uses temporary server-generated signed URLs

### Repository Publication Rule

Only research that satisfies the project's approval/publication rules
may be published to the repository.

Repository publication does not replace the underlying research paper or
submission history. Repository records reference the approved research
rather than creating an independent copy of the research workflow.

------------------------------------------------------------------------

## 6. Database Design

### Core Tables

-   `users`: User accounts
-   `role`: Role definitions
-   `research_groups`: Groups created by advisers
-   `group_members`: Group membership
-   `research_papers`: Research projects
-   `submissions`: Versioned document submissions
-   `feedbacks`: Adviser feedback
-   `repositories`: Repository publication records
-   `notifications`: User notifications
-   `activity_logs`: Audit trail

### Important Constraints

-   Unique `(paper_id, version)` in submissions
-   Repository records are associated with a research paper and must not
    create a duplicate research workflow
-   Foreign-key constraints enforce referential integrity
-   One active group membership per student is a system rule

------------------------------------------------------------------------

## 7. Storage & Document Handling

### Supabase Storage

-   **Bucket:** `research-submissions` (private)
-   **Path pattern:** `research/{paperId}/{version}/{sanitizedFileName}`
-   **Format:** PDF only
-   **Maximum size:** 10 MiB (10,485,760 bytes)
-   **Access:** 300-second / five-minute default server-generated signed URLs; authorized Adviser review uses 1,800 seconds under P.2C.4

### Upload Flow

Phase 10.2C.2 supersedes the File-bearing submission transport. The active Student interface creates an authenticated, durable upload intent from validated metadata, uploads directly to its exact private `staging/submissions/<intent-id>/upload.pdf` capability, then requires an explicit Submit research action. Uploading alone creates no academic submission. The old File-bearing action is blocked.

Finalization accepts only the intent ID. The server rechecks current account, group membership and revision eligibility; verifies provider metadata, actual bounded PDF bytes, size, signature and encoding; persists a final-path/SHA-256 plan; writes those bytes without overwrite; and atomically inserts the existing submission record and completes the intent. Short per-paper transactions surround Storage I/O. Existing version uniqueness, review/history, publication and signed document access remain.

Intent lifetime is 15 minutes, with two live intents per Student, one per Student/paper and ten new intents per rolling hour including cancelled/failed issuances. Signed upload capabilities can outlive the intent: persist their trusted provider expiration before exposure; never assume single use or revocation. Browser credentials are limited to the necessary publishable key and exact staging capability, held in memory. Only the opaque intent locator may be retained in session storage.

Migration `0014_submission_upload_intents.sql` is **APPLIED and verified only on the approved local development/test database**, with all 15 ledger entries matching. Existing academic records/schema/public sequences were preserved; private backup and verified recovery evidence remain outside Git. The owner-approved development/test bucket metadata is private, `allowed_mime_types = ['application/pdf']`, `file_size_limit = 10485760`; only those two restrictions were changed. Policy catalog visibility is **NOT VERIFIED**, and no policy preservation claim follows from metadata. Live signed uploads, anonymous document denial, unrelated-path capability isolation, CORS and hosted acceptance remain unverified. Cleanup is operator-only, read-only dry-run, with a 25-intent batch and eligibility after the later intent/capability expiry plus ten minutes; destructive execution is deferred. See the latest Master Context for evidence and remaining gates.

### Submitted Document Access Flow

```text
Authenticated request
→ submission ID validation
→ active-account/database-role verification
→ Student membership or Adviser ownership authorization
→ persisted submission/file metadata verification
→ storage path bound to submission paper/version
→ server-side signed URL: 300-second default; 1,800-second fixed Adviser review purpose
```

Submitted-document access requires an authenticated Student/Adviser session, positive submission ID validation, current active-account/database-role verification, Student group membership or Adviser group ownership, persisted submission/file metadata verification, and a storage path bound to the submission paper/version. Admin and Panel are denied under the submitted-document rules. Only the persisted path is passed to the existing server-only signer in private bucket `research-submissions`: 300 seconds by default, or 1,800 seconds for the validated Adviser-only review purpose introduced in P.2C.4. No client-supplied paper, path, version, identity, role or expiration is trusted. Repository and publication lifetimes remain 300 seconds.

Missing/invalid metadata, unauthorized access, and storage/database failures return controlled results without sensitive details. No permanent/public storage URL or credentials are exposed. The DB retains the storage path, not signed URLs. Published-repository access is a separate existing flow governed by publication eligibility; its rules do not grant submitted-document access to Admin/Panel.

Already issued signed URLs may remain usable after authorization is revoked until provider expiry: normally 300 seconds, now up to 1,800 seconds for Adviser review. Local clearing and the 28-minute renewal threshold do not revoke capabilities or already loaded content. Legacy/nonconforming paths outside the established naming convention are intentionally rejected; do not weaken validation. Full submission/review regression evidence is service-level; browser acceptance specifically covered document access. These are known limitations, not blockers.

------------------------------------------------------------------------

## 8. Important Architectural Decisions

1.  **Layered Architecture:** Maintain clear separation between
    pages/UI, actions, validation, services, repositories, and
    persistence.
2.  **Server-Side Authorization:** Authorization is enforced in
    server-side services; UI restrictions are not security boundaries.
3.  **Signed URLs:** Private research documents are accessed through
    temporary signed URLs rather than public storage URLs.
4.  **Version Preservation:** Research submission history is preserved
    and prior versions are not overwritten by later submissions.
5.  **Notification Failure Tolerance:** Notification failure does not
    block the primary operation.
6.  **Unique Version Constraint:** The database enforces unique
    submission versions per research paper.
7.  **Status Consistency:** Related submission and research statuses
    must remain consistent with the defined workflow.
8.  **Role-Based Navigation:** The interface may expose different
    navigation paths based on role, but authorization remains
    server-side.
9.  **PWA-First Delivery:** Web/PWA is the primary client experience
    across desktop and mobile. Separate native/mobile/desktop clients
    are deferred unless a later requirement justifies them.
10. **Shared Backend:** Future client experiences must use the same core
    backend, data model, authorization rules, and business services.

------------------------------------------------------------------------

## 9. Important Constraints & Non-Features

### Constraints

-   **Panel Evaluation:** Not implemented in the active scope.
-   **Self-service group joining:** Students are assigned to groups by
    advisers.
-   **One active group per student:** Students do not maintain multiple
    active group memberships.
-   **No email delivery:** Notifications are currently in-app only.
-   **AI deployment gate:** Adult-only Admin/Adviser AI is approved in scope
    but unimplemented and disabled pending eligibility, privacy, usage/cost
    and deployment approval. The Student guide is static and uses no provider.
-   **No separate mobile application currently:** Mobile access is
    provided through the PWA-first strategy.
-   **No separate desktop application currently:** Desktop access is
    provided through the PWA; Electron is deferred.

### Security Rules

-   Secrets such as JWT and Supabase credentials are server-only.
-   Passwords are hashed with Bcrypt.
-   JWT sessions expire after seven days.
-   HTTP-only secure cookies reduce exposure of session cookies to
    client-side JavaScript and help protect session credentials.
-   All authorization checks must occur server-side.
-   Private research documents must not be exposed through permanent
    public storage URLs.

------------------------------------------------------------------------

## 10. Deployment & Environment

### Required Environment Variables

``` text
NODE_ENV=production|development
DATABASE_URL=postgresql://...
JWT_SECRET=<secure-random-string>
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SECRET_KEY=<secret-key>
```

### Commands

-   **Build:** `npm run build`
-   **Development:** `npm run dev`
-   **Production:** `npm start`
-   **Lint:** `npm run lint`
-   **Seed roles:** `npm run db:seed:roles`

### Test and Production Environment Separation

The database and storage environment used during development and
acceptance testing is a **test environment**.

-   Synthetic/test records must not be treated as production data.
-   Acceptance artifacts must not be assumed to represent real student
    data.
-   Production must use a separate clean production
    database/environment.
-   The development/test database must not simply be converted into the
    production database.
-   Production migrations and initialization must be evaluated
    independently against the production environment.
-   Test fixtures and acceptance-only data should remain isolated from
    production data.

------------------------------------------------------------------------

## 11. Phase 8 — Approved Role-Separated AI Scope (Owner Decision, 2026-10-09)

This section **supersedes** any earlier proposal for a generative **AI
Chatbot Guide**, optional AI explanations for Student topics, and **AI
Research Summarization**. Those generative feature proposals are retired,
not deferred implementation tasks. The completed Phase 8.2 static guide
foundation is retained. This is an approved **design/scope decision**,
not evidence that Groq integration is operational.

### Approved experiences

1. **Admin — AI Administrative Report Interpretation:** Groq may explain
   approved, minimized, non-identifying *aggregate* metrics already
   available from authorized administrative reporting. It may not view
   private research content or make administrative decisions.
2. **Adviser — AI Workflow Assistant:** Groq may explain permitted
   aggregate submission/review workflow counts for the authenticated
   Adviser's authorized scope and provide procedural guidance. It must
   not grade, approve/reject submissions, create official feedback, or
   replace human judgment.
3. **Student — Static Rule-Based Chatbot:** Predefined clickable topic IDs
   and reviewed answers only. No free-text prompts, AI provider calls,
   chat history submitted to AI, or external AI requests. Preserve the
   existing Phase 8.2 static guide; ensure role-filtered authorization.
4. **Panel:** No Phase 8 AI/guide entitlement unless separately approved.

### Provider and activation gate
- Fixed text-only model: `openai/gpt-oss-20b`; native server REST endpoint `https://api.groq.com/openai/v1/chat/completions`. No automatic model fallback, SDK, browsing or tools. Account settings/verification and pilot progress belong in Master Context; selecting this model does not authorize requests.
- Any future approved key loader must use dedicated server-only `GROQ_API_KEY` configuration, never `NEXT_PUBLIC_`, client code, payloads or logs. Codex must not inspect/request the key or environment-file contents. Current code remains hard-disabled; runtime key loading requires separate implementation authorization. No other credentials may be made available to the provider.

- **Selected provider:** Groq API **Free tier** for eligible adult Admin
  and Adviser features only. Groq is an approved *candidate deployment
  choice*, **not** authorization to activate it.
- Groq integration remains **disabled by default**, including in
  production, until the owner expressly approves the provider's
  applicable age/eligibility terms, privacy/data processing, quotas and
  cost exposure, and deployment controls. Do not claim the free tier's
  terms or allowances have been verified merely from this decision.
- Eligibility requires verified active account, approved role, and
  verified adult status. Role alone is **not** proof of age. Design and
  approve an appropriate eligibility mechanism before enabling AI.
- Static guidance and normal system operations must work when Groq is
  absent, unavailable, rate-limited, or disabled.

### Non-negotiable AI data/security boundaries

- AI/provider modules have **no direct** PostgreSQL, Supabase Storage,
  PDF, private research, signed-URL, credential, or arbitrary internet
  access. They must not receive database/storage clients, tools,
  function-call capabilities, browsing, or user-chosen URLs.
- A **separate trusted server-side authorization and aggregation layer**
  may access only appropriately scoped data, then construct a fixed,
  approved, minimized, non-identifying aggregate payload. This layer
  must independently validate session, active account, role, resource
  scope, and adult eligibility before any Groq call.
- Avoid identifiers, student names, paper titles/abstracts, PDF text,
  feedback text, signed URLs, secrets, raw records, and arbitrary user
  input in provider payloads. Small or identifying groups must be
  suppressed or withheld; set the exact privacy thresholds during design.
- Server-side allowlists, strict request validation, role isolation,
  safe output handling, request quotas/concurrency controls, and graceful
  fallback are required. Do not rely on prompt instructions as the
  primary security boundary.
- Only an explicitly approved Groq API endpoint may be used for provider
  traffic; arbitrary browsing/network egress must be restricted at the
  deployment level where supported. An application-level rule alone is
  **not** a network firewall. The app itself must still communicate with
  its backend and approved infrastructure for ordinary features.
- AI is supplementary and must never grade research, make final academic
  decisions, approve/reject submissions, or generate official Adviser
  feedback. AI outputs are explanatory, not authoritative.

### Decision longevity / change control

These are **durable owner-approved requirements**, not a request for
ongoing documentation churn. Do not revise this section for routine test
runs, wording tweaks, or provider experimentation. Change it only on an
explicit owner-approved change to stable scope, provider, privacy,
architecture, or security. Implementation evidence belongs in the Master
Context or actual repository, not in this section.

------------------------------------------------------------------------

## 12. Long-Term Product Direction

**Historical owner-aligned proposal (2026-10-21), superseded by the approved Preview-first decision above:** retain Phase 8's static/mock-only boundary and hard-disabled Groq. Phase 9 **UI/UX Refinement & PWA Integration** moves to closure without further scope expansion; verified results and limitations belong in the Master Context. Phase 10 is proposed as **Deployment Preparation, Authentication Hardening, and Multi-Platform Feasibility**: 10.0 platform feasibility review, 10.1 Student email verification/authentication readiness, 10.2 production environment preparation, 10.3 Vercel deployment, and 10.4 deployment smoke testing. This is a working sequence subject to owner approval, not implementation or deployment authorization. Expo integration and desktop-specific/Electron implementation remain separately approved future work. Phase 11 **Final Testing, Evaluation & Documentation** retains final QA, user evaluation, capstone demonstration and documentation. The detailed roadmap and immediate next action belong in the Master Context.

Retain the PWA-first shared research lifecycle, repository, in-app
notifications, user-facing improvements, security, QA, release preparation,
and thesis evaluation support. Phase 8 consists only of the three approved
role-separated experiences described above; the original generative
student Chatbot Guide and AI Research Summarization are no longer planned.
The precise implementation sequence and verified completion state belong
in `docs/MASTER_CONTEXT_UPDATED.md`.

------------------------------------------------------------------------

## 13. Change-Control & Authority Rules

This document is the authoritative reference for **stable project
architecture, product rules, constraints, and durable design
decisions**.

When project information changes:

-   Update `docs/SOURCE_OF_TRUTH_UPDATED.md` when a stable architecture, product
    rule, security rule, or durable design decision changes.
-   Update `docs/MASTER_CONTEXT_UPDATED.md` for current phase status, completed work,
    blockers, testing evidence, commits, and immediate next actions.
-   Update `docs/ARCHITECTURE_UPDATED.md` for detailed technical architecture,
    component relationships, and data flows.
-   Update `docs/DATABASE (1).md` for schema, migrations, database-specific
    rules, and database state.
-   Update `README.md` when the documentation/handoff process itself
    changes.
-   Future coding agents should verify the actual repository/git state
    before implementing changes and must not infer missing requirements
    from the retired historical development chat.
-   Historical chat is supporting context only and is not required
    project state when the authoritative project documentation is
    available.
-   If two documents conflict, prefer the document responsible for that
    type of information and reconcile the conflict explicitly rather
    than silently choosing one.

------------------------------------------------------------------------

**End of Source of Truth**


---

## Current Implementation Boundary

This document defines stable product, architecture and security rules; current implementation evidence and historical tests belong in `docs/MASTER_CONTEXT_UPDATED.md`. Git inspection during the 2026-10-09 merge confirmed `feature/development` at `ca95fd3` (`feat(admin): complete Phase 7 reporting`), with Phase 8 edits unstaged/uncommitted. Application tests were not rerun. Phase 8.2 static-guide acceptance is recorded in the existing master handoff; revised adult-only AI scope is a design decision, not an implemented provider.

Inspect actual source/schema/migrations before making implementation claims. Stable rules alone do not prove functionality. Migration 0009 remains development/test-only; production migration state is unverified. CI remains deferred.

Publication requires an authenticated, active database Admin and validated identifiers. The service verifies approved research, an approved submission, its persisted paper/version path, and private object existence. A per-paper transaction row lock plus `UNIQUE (paper_id)` serialize requests and prevent duplicate rows; repeated publication preserves the original timestamp. All 14 Phase 5.4 cases and Chromium authorization coverage passed, including Student/Adviser/Panel/anonymous denial and safe database failure. The Student upload -> Adviser review -> Revision Required -> v2 -> Approved -> Admin publication regression passed with history and Phase 5.3 protections preserved. Synthetic database/storage fixtures were removed and independently checked. Detailed accepted evidence is recorded in `docs/MASTER_CONTEXT_UPDATED.md`.

Known non-blocking publication risks: storage verification holds the database transaction during a network request; an object can be deleted after publication; repository records dynamically resolve an approved submission. Production migration state is unverified.

Phase 5.5 repository document access is complete and runtime-accepted: authenticated active Student, Adviser, Admin and Panel accounts are permitted through database-account checks, published/approved database eligibility, shared strict persisted paper/version path validation, and existing server-only 300-second signing. Chromium view/download, exact PDF retrieval, failure/denial checks, Phase 5.3/5.4 regression, and independent cleanup passed. No schema/migration changes. Actual signed-token lifetime was exactly 300 seconds (exp - iat); Phase 5.5 did not repeat the full expiry wait already verified in Phase 5.3. Repository eligibility is independent of group ownership and does not weaken the separate Phase 5.3 Student/Adviser ownership rules. Unpublished research is denied. Issued URLs remain bearer access until expiry, including after unpublication; legacy path validation remains strict. See the latest Phase 5.5 handoff in `docs/MASTER_CONTEXT_UPDATED.md`.

Phase 5.6 practical final verification and Phase 5.7 documentation closure passed: upload -> revision -> v2 -> approval -> Admin publication -> authenticated repository listing/detail/view/download, basic security, preserved history and independent synthetic cleanup. Phase 5.1 through 5.7 and Phase 5 overall are complete. No schema/migration changes in this final pass; existing 0009 remains development/test-only. Known limitations remain: issued URLs last until expiry; objects may be removed after publication; strict nonconforming paths are rejected; approved-document resolution is dynamic. This is capstone-level validation, not enterprise production hardening. Phase 5 closure evidence is historical; the current next design target is in the Master Context. CI remains deferred.

------------------------------------------------------------------------

## 14. Planned Authentication and Account Management Improvements — Post-Phase 9.6

**Owner-approved design direction (2026-10-21): planned improvements, not implemented functionality.** Finish Phase 9.6 manual core workflow testing first. This plan supports a practical 3–5 week college capstone deployment using the existing PostgreSQL-based authentication architecture. Implementation requires a separate review and authorization; current registration/login behavior is unchanged by this decision. Preserve earlier decisions as historical context. Detailed implementation progress and test evidence belong in `docs/MASTER_CONTEXT_UPDATED.md`.

### A. Student registration

- Students may register with personal email addresses, including Gmail, Outlook, Yahoo or other valid providers. Institutional email addresses are also acceptable but are not required.
- Students continue to log in using email and password. The future implementation must require email ownership verification before permitting normal login.
- Prefer a time-limited, single-use email verification link. Do not implement email OTP and verification links simultaneously.
- Self-registration assigns the Student role only. After successful email verification, no additional Admin approval is required.
- Advisers remain responsible for assigning Students to research groups.
- Email verification proves mailbox ownership; it does not establish official enrollment status.

### B. Admin account management

- Preserve Admin-controlled creation of Admin and Adviser accounts. Each Admin and Adviser should use an individual email address under their control.
- Future improvement: invite Admin-created users to verify their email and establish their own password.
- Admin User Management should display registered email, email verification status and account status.
- Admins must not be able to view plaintext passwords, verification tokens or personal inbox content.
- A new Super Admin role requires separate owner approval.

### C. Authentication security

Preserve the existing PostgreSQL-based authentication architecture and server-side role protections. Future implementation must plan for:

- Secure verification-token hashing and storage, with single-use, expiring verification links.
- Reasonable verification resend and request limits.
- Duplicate-email handling and email-change re-verification.
- Secure transition of existing accounts when verification is introduced.
- Consistent enforcement in authentication services; UI-only restrictions are insufficient.
- Appropriate password recovery support and protection against unauthorized role assignment.

The exact schema, email delivery provider, token lifetime, rate limits, existing-account transition and recovery workflow require implementation review. This decision does not select those technical details.

### D. Deferred features

The following require separate owner approval:

- Google Sign-In.
- Migration to Supabase Auth.
- Multiple simultaneous verification methods.
- Enterprise SSO.
- A new Super Admin role.
- Unnecessary authentication redesign.

### E. Implementation sequence

1. Finish Phase 9.6 manual core workflow testing.
2. Review the existing authentication implementation and email delivery options.
3. Implement Student email verification as a focused feature.
4. Test registration, verification, login and existing research workflows.
5. Implement Admin/Adviser account invitations only if approved and practical before deployment.
6. Verify deployment readiness.

Phase 9.6 remains manual-first. Gate A.2 remains **FROZEN — OPTIONAL TEST SUPPORT TOOLING**; this plan does not authorize Gate A.2b-VII, fixture provisioning or account/database/Storage writes. Preserve existing fixture files and protections. Live account preparation and testing require separate authorization.


---

## 2026-10-21 - Superseding Phase 9.6 closure and fixture-tooling removal

Phase 9.6 is **PASS / CLOSED for the agreed owner-performed manual core-workflow acceptance scope**: the owner reports 11 PASS, 0 FAIL and no errors. Codex did not independently execute these steps. Production-load testing, hosted deployment verification and physical PWA installation are outside this result; detailed evidence and remaining deployment checks are recorded in the latest Master Context handoff.

The owner has discontinued Gate A.2. The abandoned `tests/fixtures/phase96/` provisioning framework, dedicated tests and supporting scripts are removed from the current codebase to keep the project within practical capstone scope. Earlier frozen-tooling and preserve-fixture instructions above are historical and superseded by this removal authorization; the utility is no longer available. Existing useful acceptance tests and shared lifecycle/navigation/server helpers remain. External protected enrollment state is left untouched and requires separate authorization for deletion. Do not rebuild or restart Gate A.2.

The approved authentication plan above remains preserved and unimplemented: Student personal-email registration with email/password; planned time-limited single-use verification links; no extra Admin approval after verification; Adviser-controlled group assignment; future Admin/Adviser invitations; deferred Google Sign-In; and existing PostgreSQL authentication. Student email verification is the next planned authentication improvement, requiring separate review and implementation authorization. This closure changes no authentication behavior, schema, database data or Storage objects.

## 2026-10-21 — Phase 10.1B.1 Student verification backend foundation

Owner-authorized Stage 1 backend implementation adds verification schema definitions, a generated **unapplied** migration, server-only request/explicit-confirmation services and a development/test delivery seam. This supersedes older statements that no verification code exists; it does not establish operational email delivery or mandatory verification. Detailed files, checks and limitations are in the latest Master Context handoff.

Registration still creates a Student session immediately. Existing/new Students and Admins/Advisers retain their current password-login behavior, active-account checks and authorization. No registration/login hook sends verification messages; no verification UI, route, mobile API, normal-session creation on confirmation, real sender or enforcement is implemented. Existing accounts are not backfilled as verified. Email ownership remains separate from active status, enrollment and AI eligibility/consent; Groq stays hard-disabled.

The approved policy for this foundation is a 60-minute opaque link, 60-second resend cooldown and five requests per account per rolling hour. Requests require a current authenticated active Student; confirmation requires the valid token and matching current active Student/email. Endpoint/IP abuse protection, link/referrer/log hygiene, delivery configuration, existing-account/session transition and any login enforcement must be reviewed before separately approved integration. No database migration was executed and no live account, membership, research history or Storage object was changed.


## 2026-10-21 ? Phase 10.1B.1 development database acceptance

The separately owner-authorized PostgreSQL acceptance supersedes the preceding UNAPPLIED status **for the verified local development/test database only**. Migration 0012 was applied once through Drizzle after local identity verification, exact 0000?0011 ledger reconciliation and explicit owner confirmation that the dataset contains no real Student data. Resulting schema/13-entry ledger and 15 focused PostgreSQL acceptance groups passed; run-owned synthetic records were cleaned and all pre-existing records preserved. See the latest Master Context for evidence and limits.

Stage 1 remains unchanged: no required verification, automatic sending, UI/route, production provider or normal session creation on confirmation. Existing accounts were not automatically verified. Production/staging migration and email delivery remain unverified. Phase 10.1B.2 requires separate owner approval.


## 2026-10-22 - Phase 10.1B.2 optional local verification experience

The separately authorized checkpoint adds Student-only status/request UI, explicit public confirmation and development-only Mailpit capture using the existing foundation. Registration/login remain unchanged and verification remains optional. Settings is the sole new Student navigation entry; no research access gate or automatic send/verification is introduced.

Generated links carry tokens in fragments, removed by the browser before explicit confirmation POST; GET never consumes a token and confirmation never creates a normal session. Current active-Student/database email checks and the existing cooldown/rolling quota remain authoritative. Production mutations and delivery are disabled even when the local flag is enabled. Process-local shared/account attempt limits are deliberately not represented as distributed/per-IP controls.

Real local HTTP/cookies/PostgreSQL/SMTP/Chromium and production refusal/cache-header checks passed; complete evidence, exact changed files and limits are in the latest Master Context. Production responses are no-store/no-referrer; installed Next.js overrides development page caching to no-cache/must-revalidate, explicitly documented. No new schema/migration, existing-record mutation, real email, mobile API, deployment or mandatory enforcement occurred. Production sender, durable abuse controls, existing-account/session transition/recovery and dependency advisories require owner review before activation.

## 2026-10-22 - Phase 10.1D.2 authentication hardening implementation

Verified `feature/development` / `2e49983d3f63b059401d943db5cf66af641efdec`; pre-existing D.1 dependency changes preserved. Shared PostgreSQL/HMAC attempt budgets now guard login/Student registration and optional local verification actions. Production cannot disable shared limiting or fall back to process-local counters; local development/test has an explicit pre-migration activation gate. Unknown ingress uses account/global budgets; source headers require a separately verified direct-Vercel contract. Shared authorization checks current active database accounts/roles; notification and published-repository services enforce their own authenticated scope. JWT claims and new-password UTF-8 limits are strengthened while preserving seven-day HS256 cookies, legacy bcrypt login, immediate Student registration sessions and optional verification.

Additive migration **0013_auth_rate_limit_buckets.sql is generated/reviewed, UNAPPLIED**. No database/Storage/email mutations, migration execution, environment changes, deployment or staging/commit/push. Focused mock/driver tests (74/74 reported checks), TypeScript, clean lint, build and Drizzle history check pass; actual PostgreSQL contention/constraints/expiry and hosted source verification remain pending. Exact files, thresholds, recovery, validation and limitations are in [the D.2 report](PHASE10_1D2_AUTH_HARDENING.md) and latest Master Context. This is not an internet-readiness claim. Next requires owner review and separately authorized isolated migration/runtime acceptance; production sender, mandatory verification, mobile infrastructure and Phase 10.2 remain outside scope.

## 2026-10-22 - Migration 0013 APPLIED locally; real limiter acceptance FAIL

The separately authorized acceptance reverified the same owner-approved isolated loopback PostgreSQL database/cluster, exact 0000-0012 ledger and sole pending additive migration. Drizzle applied only 0013 once; the resulting 14-entry ledger/schema and actual constraint failures passed. This supersedes UNAPPLIED above for the verified development/test database only.

Real admission uncovered a blocker: raw SQL Date parameters in `auth-rate-limit.repository.ts` cause postgres-js `ERR_INVALID_ARG_TYPE`; enabled limiting therefore denies valid attempts. No application correction is authorized by this acceptance checkpoint, so live acceptance stopped after independent cleanup. Proposed narrow fix is encoding/serializing the two timestamp parameters, followed by real-driver acceptance using `--accept-applied`. Migration must not be reapplied. Actual concurrency/retention/authentication/verification acceptance remains blocked; isolated regressions still pass 74/74. Existing schema/complete row fingerprints across all 14 original tables are unchanged, and no synthetic limiter records remain. See latest Master Context and [D.2 report](PHASE10_1D2_AUTH_HARDENING.md) for exact evidence/changed files. No production readiness, deployment, real email, mandatory verification, mobile integration or Phase 10.2 claim is made.

## 2026-10-22 - Phase 10.1D.2F real limiter acceptance PASS

The owner-authorized narrow fix supplies the existing Drizzle timestamp column encoders for the two raw INSERT parameters, preserving timezone semantics, atomic counters, HMAC identifiers, thresholds and fail-closed behavior. The real first-admission regression fails before correction and passes after it. No schema/migration/dependency/environment changes; 0013 remains applied only to the same verified isolated development/test database, with all 14 ledger entries matched and no migration rerun.

Final PostgreSQL acceptance **18/18 groups PASS** plus independent cleanup; isolated regressions **74/74 PASS**, TypeScript, targeted lint and Drizzle history check PASS. Real contention/rollback/window cleanup, synthetic authentication/authorization and optional verification now pass. Cookie/request/navigation and delivery boundaries remain synthetic; no new browser/SMTP claim. All pre-existing fingerprints/structure across the 14 original tables are unchanged; zero owned fixtures remain. The earlier blocker is resolved. Recommend owner closure review for **scoped Phase 10.1D PASS WITH DOCUMENTED LIMITATIONS**, retaining hosted ingress/configuration/secrets/dependency/sender gates and existing abuse/session limits. Exact files/evidence are in the latest [D.2F report](PHASE10_1D2_AUTH_HARDENING.md). No deployment, real email, mandatory verification, mobile APIs, commit/push or Phase 10.2.

## 2026-10-22 - Phase 10.2B database initialization foundation

Canonical role initialization now enforces explicit IDs **1 Admin / 2 Adviser / 3 Student / 4 Panel**, inserts only compatible missing rows and rejects conflicts without renaming/renumbering. Operator-only first-Admin bootstrap requires verified target identity/complete ledger, interactive hidden input, canonical roles and no existing Admin (inactive included); it reuses current validation and bcrypt12. No default credentials, public endpoint or automatic hook.

Runtime database connectivity is server-only with explicit hosted environment/target pinning, separate privileged operator credentials, validated TLS, bounded pool/timeouts and direct/session mode only. Hosted runtime refuses privileged Admin URL configuration. All three environment profiles must identify separate data; operator verification of real provider identity/routing/grants remains necessary. Direct Drizzle Kit database commands are blocked; future production migration execution requires a separately reviewed operator procedure.

New disposable PostgreSQL replay passed all 14 migrations/ledger entries, 15-table schema with 51 application constraints/26 indexes, role/sequence/concurrency/conflict and first-Admin/bcrypt acceptance. Run-owned databases were removed; independent checks found all existing development rows/schema/sequences/ledger unchanged. Focused isolated tests, TypeScript, targeted lint, Drizzle check and production build pass; exact evidence/files/operator usage are in latest Master Context and Database reference. Schema/migration/dependency/environment/auth/research/Storage source remains preserved.

Recommendation: **scoped Phase 10.2B PASS WITH DOCUMENTED LIMITATIONS**, awaiting owner review. Provider selection/permissions (including cluster inspection), physical isolation, least-privilege grants, TLS/pool/transaction compatibility, backup/restore and production migration procedure are unverified. Earlier upload/Storage/ingress/secrets gates remain. No production infrastructure, existing-record writes, real email, mandatory verification, Expo, deployment, staging, commit, push or automatic Phase 10.2C.

## Collaborative Research Workspace decisions (C2, owner-approved 2026-11-05)

The Student Collaborative Research Workspace takes development priority over immediate P.4 implementation. It contains a Group Task Board and Shared Research Notes, each scoped by research paper because groups support multiple projects. Reference Library, Expo integration and Adviser/Admin/Panel workspace participation are excluded. C2 implements local backend source only; UI, workspace migration generation/application, database acceptance and release remain deferred. Current implementation evidence belongs in the latest Master Context.

Every read/mutation independently requires a valid authenticated active Student account, current group membership, an active group and a paper belonging to that group. Reuse existing memberships. Derive creator/actor identity from the server session; no client role/group/user claim grants authority. Assignment targets must be active current Student members of the same group. Preserve removed/inactive assignee attribution until an authorized reassignment; removal never preserves access rights.

Current members may read/create tasks and visible notes. Eligible task creators edit details and delete their own tasks; eligible creators/assignees update task status. Normal assignment is creator-controlled. **Approved orphan recovery:** when the original task creator is no longer an eligible active Student member, any current authorized group member may reassign/unassign that task only. Recheck eligibility atomically; no persisted orphan flag, general editing/deletion takeover or permission framework is approved.

**Approved deletion:** creators may hard-delete their tasks after confirmation in the future UI. Unlink and preserve all associated notes, including deleted notes, within the deletion transaction; advance their versions and timestamps without changing content/authorship/deletion state. Notes use creator-only soft deletion and restoration with expected-version protection. A task creator cannot edit another person's note. Deleted notes are absent from ordinary listings and visible for recovery only to their eligible creator. No permanent note purge is included.

Notes contain bounded plain text and may be independent of a task. Linked tasks must belong to the same paper, enforced by services and a composite database FK. Note editing/linking/deleting/restoring uses integer expected versions; stale saves return conflicts without overwrite. Task-driven unlinking also advances versions. Normal refresh/revalidation is sufficient; automatic merge, WebSockets/CRDTs and persistent browser drafts are excluded.

Workspace changes must not submit manuscripts, change academic/paper approval/progress, resolve Adviser feedback, publish research or trigger notifications/Web Push. Workspace content remains private and outside PDF access, published repository payloads, AI provider payloads and offline caches. Existing submission/review/Storage/signing/auth and P.3F.3 boundaries remain intact; Groq/Resend stay disabled and Expo frozen. P.4 retains its own milestone identity and later separate scope. C3 requires owner approval.


## Collaborative Research Workspace local closure (C6, 2026-11-06)

Collaborative Research Workspace is complete for the approved local demonstration scope. Preview activation and production-readiness checks remain separately gated. This current closure supersedes the earlier C2 planned/unimplemented UI and migration labels only for the approved local scope; dated checkpoints remain historical.

C1-C5 cover the Student-only project-scoped task/notes backend, additive 0016 schema, verified local migration/backup evidence, seven essential PostgreSQL functional scenarios, Task Board/Shared Notes UI and essential authenticated browser workflows. Existing per-operation current-account/Student/group/member/project checks, limited orphan assignment recovery, creator-only note changes, same-paper links, task-deletion note preservation, expected-version conflicts and private plain-text boundaries remain authoritative. Academic submission/review/publication, Web Push, AI and other roles are unchanged.

C5 evidence is 13 acceptance groups across a main run and focused follow-up, with real password login/cookies/Server Actions/committed local rows and independently verified fixture cleanup/original-record preservation. It is not an uninterrupted final green run of the corrected full harness. C6 reuses that evidence and performs offline source/Git checks only. See the [C6 implementation and commit inventory](MASTER_CONTEXT_UPDATED.md#c6-collaborative-research-workspace-local-closure-2026-11-06).

Deferred: Preview migration 0016 and minimum runtime privileges, Preview/Production deployment, restricted-runtime privilege verification, production concurrency/race testing, additional browsers/devices and an uninterrupted rerun of the corrected full C5 harness. No database/server/provider operation, push, merge or deployment is authorized by C6. Groq/Resend remain disabled and Expo frozen. The next separately gated checkpoint is Preview 0016/operator/runtime-permission readiness review before any explicitly approved activation.

## Preview workspace tooling preparation (C7.1, 2026-11-06)

Local preparation PASS; hosted workspace activation is not performed. The existing Preview initializer now has explicit `--inspect-upgrade-0016` (SELECT-only READ ONLY observation of exact 16/17 states) and separately gated `--upgrade-0016` (exact 16-to-17 transition). It retains source/TLS/target/operator guards and legacy 0015 behavior, prepares only the three approved task/note/sequence grants after catalog verification, preserves existing rows including Web Push/catalog/ACLs/old sequences, and independently verifies the durable result without retry. Canonical schema verification uses temporary objects only inside future execution, never inspection. No migration artifact, role, account, environment or business-rule change.

Owner-approved Preview exception: `thesishs_preview_runtime` retains TEMPORARY inherited through PUBLIC. It may create temporary objects; permanent application-schema DDL, ownership and application-table TRUNCATE remain prohibited. No PUBLIC privilege revocation or replacement runtime role. Production privilege policy is separately gated.

Focused offline validation: seven new operator tests and eight selected legacy 0015/driver regressions PASS; TypeScript and targeted ESLint PASS. Current Vercel project association, Git auto-deploy, variable-name availability/scopes, Node/build settings, protection and Supabase Data API setting remain UNVERIFIED because no working provider access was available. Prior Preview deployment/branch evidence remains historical. See the [C7.1 canonical handoff](MASTER_CONTEXT_UPDATED.md#c71-preview-workspace-migration-tooling-preparation-2026-11-06) for exact modes, confirmations, prepared grants, evidence, manual settings checklist and execution prerequisites.

Before activation: separately approve hosted migration/grants, confirm current provider/target/source/recovery readiness, apply and verify 0016 before publishing workspace code, then separately approve Git-backed protected Preview deployment and focused acceptance. C7.1 authorizes none of those executions; all changes remain unstaged and uncommitted.

### Owner-approved streamlined Preview activation (2026-11-06)

For this Preview-only activation the owner accepts no verified backup, confirms Vercel Preview settings and disabled Supabase Data API, and authorizes the scoped tooling commit, guarded 0016/three grants, independent checks, feature/development publication, Preview verification, focused Student workspace smoke testing and exact test-owned cleanup. No recovery setup, new infrastructure, subscription upgrade, Production change or unrelated phase. Use the explicit 0016-only `--accept-preview-no-backup-risk yes` alternative; never attest that recovery was verified when it was not. All identity/TLS/source/ledger and no-automatic-retry controls remain mandatory. Actual execution results must be recorded separately from this authorization.

## Streamlined Preview activation result (2026-11-06)

**CLOSED / PASS - Collaborative Research Workspace Preview milestone is closed for the approved functional scope.** The owner reports **9 PASS, 0 FAIL (9/9)** manual Preview checks: protected deployment access, authorized Student login, workspace/project selection, task creation/assignment/status, refresh persistence, note creation/editing, note task linking/unlinking, note soft deletion/restoration, and desktop/mobile layout/navigation. This is owner-reported manual acceptance, not independently executed Codex browser automation. It is the approved alternative to automated authenticated Preview browser smoke testing, which alone remains BLOCKED due to Vercel SSO access. Guarded Preview migration 0016, the exact three runtime grants, independent 17-entry catalog/permission/preservation checks, scoped C7.1 commit and feature/development publication retain PASS. No Production deployment occurred. The initial PARTIAL activation status is superseded only for this approved functional closure.

Published tooling commit: `dc6249c2032e404f38e1fb6cbc87bf9c8f179cae`, branch `feature/development`, parent C6 `da2c9114bedc40c12d5f987dde23152b68d6e80c`. The five-file commit excludes unrelated mixed-document changes; all ten unrelated modified paths remain unstaged and the index is empty. Actual-result/closure documentation is left unstaged. GitHub/Vercel commit status reports successful deployment completion for the published SHA and expected project. The owner's manual acceptance confirms protected Preview access and the nine listed functional checks. Codex's independent dashboard/served-artifact confirmation remains limited, and no automated browser PASS or unlisted workflow coverage is claimed. Codex created no automated smoke-test fixtures, so no Codex fixture cleanup was needed; cleanup of owner-created manual records is not asserted.

The live pinned Preview project/database/cluster and exact 16-entry baseline were reconfirmed before the one guarded execution; a new READ ONLY connection afterward verified exact 17 entries, workspace tables/sequences/constraints, effective minimum runtime permissions and preservation of existing application/Web Push rows, catalog/ACLs and old sequences. No automatic retry or partial state. No backup was verified or created: the owner explicitly accepted that Preview-only risk using the 0016-only no-backup option, with all identity/TLS/source/ledger guards retained. Runtime TEMPORARY through PUBLIC remains the approved Preview exception; permanent application-schema DDL, application-table TRUNCATE and note hard DELETE remain denied. Vercel settings and disabled Data API are owner-confirmed. This documentation closure repeats no application, database, migration, browser or provider checks. See the [execution and closure handoff](MASTER_CONTEXT_UPDATED.md#streamlined-preview-activation-result-2026-11-06) for the nine manual results, exact commit inventory, database evidence and deployment link.

Explicitly deferred, without blocking this scoped Preview closure: Production deployment/acceptance, Production concurrency/reliability testing, additional browser/device compatibility, the runtime TEMPORARY-through-PUBLIC policy exception, the accepted lack of a verified Preview backup/recovery mechanism, and an uninterrupted rerun of the corrected C5 browser harness. Retained hosted authorization/Storage/security gates remain separate. No Production deployment occurred.

Next planned milestone: **Small UI/UX Refinement — Scope Pending Owner Review.** Selected visual/usability improvements to the existing application await owner-defined scope. No screens, UI audit, redesign or implementation are assumed or started; no new design system/dependency. P.4 and other deferred work retain their separate scope. No staging, commit, push, deployment or database operation is authorized by this closure.

## Research Supervision S3.1 — administrative foundation only

The owner's S3.1 contract approves one database-backed Main Research Adviser designation selected/replaced by an active Admin, retaining Adviser Role ID 2, and one exact-submission Co-Adviser assignment table. Multiple distinct Co-Advisers may be assigned to a version in the later workflow; recommendations remain private and historical group ownership/feedback authorship must remain intact. No new authentication role or group ownership migration is approved.

S3.1 implements local schema/migration source and Admin User Management configuration only. The designation is **not yet academic authorization**. Existing per-group group/review/document permissions, Student notification recipients and Admin publication authority remain unchanged. S3.2 must complete the authority transition and S3.3 the delegation workflow before the model is ready for integrated deployment. No delegation actions, private recommendation reads, Co-Adviser PDF access, milestones/revision items or operational AI are activated here. See the latest S3.1 Master Context handoff for verification and the unapplied migration boundary.


## Research Supervision S3.2 - Main authority transition (2026-11-08)

S3.2 locally replaces historical per-group academic authority with the current active, database-designated Main Research Adviser. Role ID 2 and JWT claims are unchanged. Historical `research_groups.adviser_id` and feedback authors remain attribution, not ongoing authorization. Ordinary Advisers have no institutional group/member/project/review/private-submission-PDF or Adviser-assistant aggregate access until separately scoped S3.3 assignment projections exist. Admin archive/reactivate and repository publication authority, Student memberships/document rules and academic status/version semantics remain unchanged.

Main-only group creation/member management and official decisions recheck authority inside their transactions. Student submission success is independent of the configured Main: current-Main notification routing is best-effort after commit, with no historical-owner fallback. Main PDF review signing remains 1,800 seconds; ordinary download/Student/repository signing remains 300 seconds. Previously issued URLs retain their capability lifetime after replacement. Co delegation/recommendations/signing and operational AI remain inactive. S3.3 and focused integrated verification remain required before integrated deployment; existing development/hosted databases still have not received 0017.


## Research Supervision S3.3 - local Co-Adviser delegation (2026-11-08)

The approved local implementation now uses the existing 0017 assignment table for exact-submission delegation. Only the current active Main can assign active Adviser accounts other than themselves, cancel open assignments, inspect private recommendations and issue official decisions. Delegation is available for Submitted/Under Review versions, optional and non-blocking. Multiple distinct reviewers are supported; duplicate open pairs are rejected; Completed and Closed are terminal. A later assignment may be created for the same pair without overwriting history.

Active Role ID 2 Co-Advisers see only their own minimized assignment list/history. They may sign the exact open, academically eligible version for 300 seconds and submit one plain-text recommendation of 1-20,000 characters. They receive no institution-wide group/Student directory, official feedback, version navigation, other recommendations or AI aggregates. Completion, cancellation, deactivation/demotion or finalization denies future delegated access. Existing capabilities expire normally; immediate revocation is not promised. Main review signing remains 1,800 seconds; existing Student/Admin/publication contracts remain unchanged.

Finalization atomically closes still-open assignments for that submission with Main attribution and official-decision reason, preserving completed recommendations and all other versions. Assignment mutations and attributable activity records share their transactions; notifications contain no recommendation text or signed link and run best-effort after commit. No new schema, role, provider, status, migration or historical ownership rewrite.

S3.3 is local source/offline/component verified only: 46 focused offline checks and 11 synthetic Chromium groups pass. Transaction scheduling is simulated; PostgreSQL concurrency, authenticated full-app/PWA and hosted/runtime integration remain NOT TESTED for these new paths. The prior S3.2 disposable receipt records 17 real PostgreSQL PASS and cleanup; it does not establish S3.3 acceptance. Existing development/hosted databases still have not received 0017. No database/Storage/provider execution, staging, commit, push, merge or deployment in this checkpoint.

## Research Supervision S3.4B.3 - local release checkpoint (2026-11-10)

This current handoff supersedes older pending migration/retest labels. S3.1-S3.4 Main designation, current-Main authority, exact-version Co delegation/private plain-text recommendations, shared PDF workspace, recommendation imports and the Main feedback formatting correction are included in the reviewed local checkpoint. Local supervision 7/7, UI refinement 6/6 and formatting retest 7/7 PASS are owner-reported. Formatted Co-Adviser recommendation persistence remains deferred and is not a deployment dependency.

The separately authorized guarded Preview migration 0017 execution and independent durable readback PASS: 18 exact ledger entries, the two additive tables, exactly three minimum runtime grant statements and preservation of all 19 existing application tables' records/catalog/ACL/sequence state. The singleton was unconfigured and assignments empty at that receipt. SQL and historical migration sources are unchanged. Details and evidence limits are in the [operator execution handoff](PHASE10_S34B1_PREVIEW_OPERATOR.md#s34b2c---verified-preview-execution-2026-11-10). No database operation occurs during the local Git checkpoint.

Supabase Data API must remain disabled permanently; owner-provided November 9 Dashboard evidence is retained with independent post-refresh confirmation unconfirmed. The one local closure commit has parent `ff95cd2f00a4ec0df80953c9c47132db2db59b1e`; resolve its resulting SHA from Git. Source publication, protected Preview deployment, authenticated acceptance and real private PDF verification require separate owner scope/authorization. No push, deployment, provider activation or subsequent phase follows automatically.


## Supervision publication and accepted-scope handoff (2026-11-10)

The [current Master Context](MASTER_CONTEXT_UPDATED.md#current-handoff-2026-11-10) supersedes S3.4B.3's pending-publication/acceptance instructions: owner-supplied evidence records the supervision commit pushed, protected Preview published and S3.4B.5 **PARTIAL PASS / closed for the accepted scope**. Retained 0017/minimum-grant execution evidence remains unchanged. Automatic Open-assignment closure is NOT TESTED; full signed-URL expiry and formatted Co-Adviser recommendation persistence are deferred; no v5 completion is inferred. This workflow documentation task authorizes no Git write, hosted operation or next feature. Historical scope permissions above are not standing approval.


## AI-P1.2A - Disabled fictional research-pilot foundation (2026-11-12)

A separate server-only Action/service/adapter is implemented for the bundled fictional excerpt and reviewed task/question selectors only. Current Main/exact assigned Co scope, independent adult eligibility, finalized pilot consent, expiring participant authorization and existing shared quotas are required before dispatch and delivery. It has a dedicated false code flag and empty finalized-terms registry; development/test/CI/Preview and missing target configuration deny access. Existing synthetic UI/responses and aggregate provider contracts remain unchanged. No manuscript extraction, transcripts or academic writes are added. This is an offline foundation, not an approved provider-disclosure exception or live activation.

Institutional approval, final consent/acceptance integration and participant verification remain pending; provider configuration is unverified. Existing aggregate draft consent and the AI-P1.1 proposal cannot authorize the pilot. Live execution is NOT TESTED; real manuscript processing remains NOT AUTHORIZED. AI-P1.2B temporary recovery remains pending. The [AI-P1.2A handoff](MASTER_CONTEXT_UPDATED.md#ai-p12a---disabled-fictional-text-groq-research-pilot-2026-11-12) owns the exact 11-file delta, 62 offline PASS results, active-source TypeScript/targeted lint evidence, unfiltered historical-snapshot TypeScript failures and remaining gates. Existing AI-A1 acceptance records and three proposal files are preserved; no commit, push, deployment or provider activation is authorized by this status entry.


## AI-P1.2B - Temporary fictional chat recovery (2026-11-12)

The existing Adviser assistant now recovers at most four canonical fictional exchanges within the current browser tab using bounded, versioned `sessionStorage` selectors with a two-hour lifetime. Recovery requires fresh server-authorized account/submission/version and Main or exact Co-assignment context; Main/Co entries are separate and stored keys never establish permission. Deterministic responses are reconstructed from fixtures. No arbitrary text, manuscript/PDF/feedback content, unsent composer text or live Groq output is persisted; no database transcript, cross-device sync or service-worker cache is added.

Compact Finish Chat uses an accessible confirmation; Cancel/Escape preserve the draft, confirm and immediate Reset clear only the selected entry, and accepted explicit logout clears only this feature's tab-local namespace. Other authorized submissions remain recoverable across navigation. Invalid/stale drafts, account/version changes, response-account mismatches and detected access loss fail closed. Storage failures retain optional memory-only behavior. This chat-recovery scope adds no quota recovery, live provider path or academic write.

The [AI-P1.2B handoff](MASTER_CONTEXT_UPDATED.md#ai-p12b---minimalist-synthetic-chat-recovery-2026-11-12) records the exact 15-path delta, 61 offline checks and 15 synthetic Chromium groups PASS, active-source TypeScript/lint/whitespace/preservation evidence and the six-item Anti-Slop review. New owner and authenticated whole-app/hosted/device acceptance remain NOT TESTED. AI-P1.2A source/test files and all three proposals remain unchanged; prior AI-A1/phase evidence classifications are preserved. Institutional approval, final consent/participant verification and provider configuration remain pending/unverified. Groq remains disabled, live execution NOT TESTED and real manuscript processing NOT AUTHORIZED. No commit, push, deployment or activation occurs here.


## AI-P1.2C - Consolidated local closure (2026-11-12)

**AI-P1.2B: PASS/CLOSED for the agreed four-step owner-led local manual scope.** Owner-reported 4/4 PASS: refresh recovery; Finish Chat confirmation/cancel/clearing; submission isolation/return recovery; dragging/resizing/close-reopen/Reset. Codex did not independently execute those four manual checks. This supersedes pending local-acceptance wording only within that scope; prior AI-A1 hosted/synthetic and earlier phase classifications remain unchanged. Authenticated cross-account testing, physical-device acceptance and live Groq execution remain NOT TESTED.

AI-P1.2A disabled/offline source review and AI-P1.2B integration review PASS: strict fictional-only provider contract, independent eligibility/finalized-consent/expiring authorization, isolated canonical synthetic recovery, current Main/exact Co enforcement, quotas/timeouts and no academic writes remain intact. No environment value alone activates the false code flag/null final-terms registry. No source/UI/configuration change was made by this review. Retained overlapping offline/browser results were reused; fresh active-source TypeScript, targeted ESLint and diff/preservation checks PASS. The current production build is BLOCKED / NOT RUN because unchanged Google Manrope loading downloads files during build, outside the permitted no-network boundary; no configuration/workaround was introduced and no build success is claimed.

An interrupted worker can strand the shared unreleased quota slot; no automatic expiry or dedicated recovery command exists. The historical Phase 8 handoff already documents a guarded manual procedure: disable provider, stop/verify all affected workers and outbound requests, then release only the verified UUID under the shared advisory and row locks, preserving counted history. It is procedural guidance, not current-target verification or execution approval. This existing fail-closed limitation is deferred while Groq is disabled. Proposed AI-P1.3 reuses and reviews that procedure alongside final consent/acceptance and institutional/participant/provider readiness; it does not authorize quota resets, automatic expiry or activation. No migration/new lock service is needed for manual recovery; automatic multi-worker expiry needs separate design.

The [AI-P1.2C handoff](MASTER_CONTEXT_UPDATED.md#ai-p12c---consolidated-review-and-local-closure-2026-11-12) owns the exact 27-path combined inventory, owner acceptance provenance, retained/fresh validation distinctions, build limitation, quota assessment and local-commit readiness. Ready for a separately authorized local commit of this disabled checkpoint with the build limitation recorded; no staging/commit/push/Preview or Production action occurs here. Three original proposal files and all application/test bytes remain unchanged. Institutional approval, finalized consent/acceptance integration and participant verification remain pending; provider settings remain unverified. Real student manuscript processing remains NOT AUTHORIZED, and AI-P1.3 is not ready for live activation merely because local source/static checks pass.

## AI-P1.3B - Disabled protected Preview pilot wiring (2026-11-13)

**Local implementation and focused offline validation PASS; Live Groq remains DISABLED.** Existing Adviser assistant defaults to Demo with unchanged fictional tasks/answers/recovery. A small Demo / Live AI selector and reused pilot consent dialog prepare explicit live selection, unavailable while gated. Live accepts only canonical fictional selectors, displays generated advisory answers in memory, never saves them in recovery storage, and clears only its own conversation on Finish/Reset. Mode switches preserve Demo drafts; pending replies are invalidated on Reset/consent/access changes. Existing Main/Co review controls and academic workflows are preserved.

A separate pilot consent scope reuses existing append-only tables and dialog/service; version-namespace SQL filtering keeps aggregate and pilot histories independent. Aggregate `ai-assistance-v2-draft` semantics are unchanged; `ai-p1-fictional-v1-proposal` remains invalid. Final pilot version/digest/text stay null. Future immutable text must match its SHA-256, with fresh explicit acceptance bound to current eligibility. Withdrawal remains possible with missing final terms; eligibility changes withdraw both scopes atomically. No actual terms registration, consent acceptance or eligibility decision occurred.

The research-only guard now conditionally supports the approved protected Preview target, with **flag false and terms/text null**. Development/test/CI and Vercel Production deny. Future Preview requires exact trusted server project/deployment/Git SHA/branch identity, both Preview labels, an operator target manifest with protection evidence, expiring participant approval and all existing authorization/credential/quota checks before dispatch/delivery. Client headers are not evidence. Actual identity availability and Deployment Protection must be independently verified; the manifest alone does not attest protection. No environment/configuration setting changed, no production fallback or bypass added. Existing Groq model/endpoint, bounds/timeouts, quotas, no payload logging/academic writes and guarded manual recovery remain.

The [AI-P1.3B handoff](MASTER_CONTEXT_UPDATED.md#ai-p13b---disabled-preview-research-pilot-wiring-2026-11-13) records exact 18 paths, **42/42 Node results and 16/16 synthetic Chromium groups PASS**, active-source TypeScript, targeted ESLint, whitespace/preservation and Anti-Slop/React review. Account/SQL/action/provider boundaries are mocked; no authenticated runtime, current build, hosted/device or live-provider success is claimed. The mobile native-consent Escape interaction was corrected and verified. Prior acceptance records and production-build/ignored-snapshot limitations are retained.

The existing aggregate-consent browser regression also PASS with synthetic actions and zero external requests, preserving default first-use, explicit acceptance/withdrawal/decline and eligibility-dialog behavior. Canonical historical content is preserved; only this checkpoint's appended handoffs are added.

Institutional proposal remains unapproved, participant eligibility unverified, final acceptance unrecorded, Preview target inactive, and Groq ZDR/terms/limits/spend/egress/observability checks pending. Live execution NOT TESTED; real manuscripts NOT AUTHORIZED. **AI-P1.3C is approval/configuration readiness, not activation.** No hosted/database/Storage/provider operation, environment change, staging/commit/push/merge or deployment. All 18 paths are left unstaged and uncommitted.

## AI-P1.3C - Local acceptance preparation (2026-11-13)

**Ready for owner local acceptance and a separately authorized local commit of the disabled checkpoint; not Preview publication or live activation.** Codex verified `feature/development` at `a05120a10137d96c881eae1ea6d407f87f11e851`, the expected 17 modified / 1 untracked paths, empty index and 1 ahead / 0 behind stored upstream. AI-P1.3B source/test bytes and prior canonical prefixes are preserved; only this document and Master Context receive appended readiness evidence.

Source review confirms Demo default/recovery, fictional-selector-only Live action, memory-only generated responses, separate pilot consent with unchanged aggregate draft terms, Main/exact Co authorization and fail-closed Preview guards. Groq flag remains false and final pilot terms/text null. Reuse 42 Node PASS results, 16 synthetic Chromium PASS groups, aggregate-consent browser regression, TypeScript/lint and Anti-Slop evidence; no new browser/test phase. Owner local acceptance remains PENDING. The [AI-P1.3C handoff](MASTER_CONTEXT_UPDATED.md#ai-p13c---local-acceptance-and-preview-preparation-2026-11-13) contains the five-step procedure; begin with opening the existing authorized local synthetic review assistant and verifying Demo default plus disabled/unavailable Live.

**OWNER-REPORTED, screenshot-supported, not independently inspected:** Groq Free plan; organization allowance for `openai/gpt-oss-20b`; 30 RPM / 1,000 RPD / 8,000 TPM / 200,000 TPD; inference API ZDR enabled; dedicated Development Preview key created November 13, 2026, expiring February 11, 2027; no API usage at screenshot time. No credential values/private identifiers are recorded. These observations establish neither key validity, successful requests, accepted legal terms nor completed deployment configuration; billing/spend/egress/observability and exact protected target still require review. No provider account/API access or activation occurred.

**OWNER-REPORTED institutional scope:** the School Director's earlier signed physical document covers synthetic aggregate statistics, not fictional research excerpts. The prepared supplemental letter is unsigned; neither physical text/signature nor supplement was inspected here. Fictional processing remains NOT APPROVED. Obtain actual supplemental approval and complete personnel, adult roster, scope/window/limits/contact/withdrawal fields; finalize immutable separate pilot text/version/digest and obtain fresh explicit acceptance through the existing machinery under separate authorization. No final terms, eligibility or consent decisions were recorded; real manuscripts remain NOT AUTHORIZED.

**Current build BLOCKED / NOT RUN:** historical isolated build snapshots exist, but are old source and retain Manrope's build-time font downloads and synthetic child-process configuration needs. They cannot satisfy this checkpoint's no-external-services/no-environment-change conditions. The handoff records the later isolated `next build <fresh-current-source-snapshot> --webpack` command template and required separate authorization; no root build, network/config/font workaround or current build PASS is claimed. Anti-Slop PASS for the unchanged UI delta using retained synthetic evidence. Live provider execution NOT TESTED; no hosted/runtime/device success inferred.

Final inventory remains 17 modified / 1 untracked, unstaged/uncommitted, empty index, unchanged HEAD. No source/dependency/schema/environment changes, provider requests, actual database/Storage or governance mutations, staging/commit/push/merge or deployment. Smallest next action is owner local acceptance step 1, then PASS / FAIL / BLOCKED; publication and live execution stay separately gated.

## AI-P1.3D - Owner local acceptance closure (2026-11-13)

**AI-P1.3C: PASS / CLOSED for the agreed three-step owner-led LOCAL acceptance scope. OWNER-REPORTED 3/3 PASS on November 13, 2026; Codex did not independently execute the checks.** Step 1: Demo default, Live unavailable, assistant opened without visible errors. Step 2: Academic Writing Review/follow-up produced labelled synthetic responses; terms unavailable, confirmation unchecked, acceptance unavailable and no consent accepted. Step 3: close/reopen/refresh recovery and drag/resize worked; Finish Chat cancel preserved conversation, confirm cleared it including after refresh. This supersedes pending local-acceptance wording only for these three checks, not all five earlier preparation items or any broader phase scope.

Codex source review confirms Groq flag false, finalized pilot terms/version/digest/text null/unavailable, Demo default, memory-only Live responses, strict server-resolved fictional selectors, current role/Main/exact Co/eligibility/consent checks and fail-closed Preview guards. Provider evidence remains OWNER-REPORTED, screenshot-supported. The original signed physical authorization covers aggregate statistics only per the owner; the prepared supplemental fictional-pilot letter remains UNSIGNED. Preparation/upload is not approval. Fictional processing is NOT APPROVED; consent terms not finalized and no participant agreement/eligibility decision fabricated. Physical-device and cross-account acceptance, protected Preview validation, live inference and Production readiness are not established; live execution remains NOT TESTED and real manuscripts NOT AUTHORIZED.

Reuse 42 Node PASS results, 16 Chromium PASS groups, aggregate-consent regression and Anti-Slop PASS. No suites/build rerun. The [AI-P1.3D handoff](MASTER_CONTEXT_UPDATED.md#ai-p13d---owner-local-acceptance-closure-and-commit-readiness-2026-11-13) records scope, exact 18-path inventory reference, preserved incoming bytes/history, disabled/privacy review, no unexpected/environment/artifact paths, bounded secret review and `git diff --check` PASS. Entry/final Git: `feature/development`, HEAD `a05120a10137d96c881eae1ea6d407f87f11e851`, 17 modified / 1 untracked, empty index, 1 ahead / 0 behind stored upstream.

**Commit-readiness PASS for the disabled checkpoint only.** Recommended future message: `feat(ai-p13): prepare disabled preview live pilot and close local acceptance`. Smallest next action is separate owner authorization to stage exactly the reviewed 18 paths and create one local commit. No staging/commit/push/merge/rebase/deployment or environment/database/Storage/provider/governance mutation occurred. Only these two canonical documents are appended. Build, institutional/consent/provider/target configuration and live-execution gates remain separate; no publication or activation approval is inferred.


## AI-P1.3E closure and AI-P1.3F preparation (2026-11-13)

**AI-P1.3E: PASS / CLOSED for the agreed disabled protected Preview publication and basic owner-led smoke scope. OWNER-REPORTED November 13:** Ready / Preview / approved `c97d6f0`; incognito protection and authorized Adviser smoke PASS; Demo default; synthetic Academic Writing Review/follow-up worked; Live unavailable; no visible runtime errors. Codex did not independently execute browser acceptance or verify Ready. Earlier unknown/pending labels are superseded only within this scope, not for live inference, comprehensive security or Production. Retained independent Git evidence records the successful push and remote readback at `c97d6f0655b8687cd6c013bb54f0b8f4d1045934`; this preparation checks LOCAL branch/HEAD, initially clean tree/index and synchronized stored upstream only, without fetch.

**AI-P1.3F: preparation complete; live activation NOT AUTHORIZED / BLOCKED.** Original signed physical approval covers aggregates only per owner; fictional-pilot supplement is prepared but UNSIGNED. Existing package needs explicit Groq fictional-excerpt/three-task approval, adult verifier/participant confirmation, voluntary participation/withdrawal, inaccuracies/non-academic status, real-content/personal-data exclusion, at most two total supervised requests, provider/privacy disclosure and completed institutional contacts/window/limits. No terms/version/digest finalized or registered, no eligibility/acceptance fabricated. Aggregate consent and existing pilot dialog/ledger remain unchanged.

The [AI-P1.3F handoff](MASTER_CONTEXT_UPDATED.md#ai-p13e-closure-and-ai-p13f-authorization-preparation-2026-11-13) contains the minimum input map, unapproved wording and one A-E checklist: authorization; final consent/acceptance; protected configuration; two-request supervised execution; observation/shutdown/readback. Provider Free/model/limits/ZDR/key-purpose/dates/no-usage evidence remains historical owner-reported screenshot evidence, not current configuration/legal acceptance or inference success.

**Technical prerequisite:** the environment target manifest must match the exact deployment ID, while Vercel environment edits apply to new deployments. Source/platform-documentation inference: a deploy-then-set-ID-and-redeploy sequence is not established. Demonstrate supported exact-target provisioning or separately approve a narrow guard/provisioning adjustment; preserve trusted identity/protection. No fix or new subsystem here. Environment changes also cannot be assumed to disable old deployments immediately; retain explicit stop/revocation and existing guarded manual quota recovery.

Flag false, final terms/text null; Live NOT TESTED and real manuscripts NOT AUTHORIZED. Smallest next owner action: obtain signed explicit supplemental authorization and institutional fields, then separately scope consent/participants/provisioning. Only these two documents are appended and left unstaged/uncommitted; historical bytes preserved. No source/configuration changes, tests/build, Git staging/commit/fetch/push, deployment, secret access, database/Storage connection, governance/quota mutation or Groq request.


## AI-P1.3G - deployment identity resolution (2026-11-13)

**LOCAL technical correction PASS; activation NOT AUTHORIZED / BLOCKED.** The [AI-P1.3G handoff](MASTER_CONTEXT_UPDATED.md#ai-p13g---deployment-identity-resolution-2026-11-13) supersedes only AI-P1.3F's unresolved deployment-ID provisioning prerequisite. Expected deployment ID in environment configuration was circular because new deployments receive new IDs. The strict target manifest now pins `projectId`, `commitSha`, `branch` and mandatory `protectionEvidenceRef`; old manifests containing `deploymentId` deny. Runtime deployment metadata remains required and validated, alongside exact project/full SHA/`feature/development`, both Preview labels, production-mode Node and no CI. Production/Development/Test/custom environments and identity mismatches deny.

The intentional trade-off permits same-source redeployments within the same approved project/window; one deployment instance is no longer preselected. Independently verified effective protection, trusted platform metadata/operator configuration, all institutional/adult/participant/consent/expiry/revocation checks and shared quotas remain mandatory. Metadata/reference presence is not protection attestation. Future separately authorized provisioning pins the final reviewed commit before deployment, then records the resulting ID after publication; no deploy-copy-ID-redeploy loop or quota reset. Older deployments retain their configuration, so AI-P1.3F shutdown precautions still apply.

Codex offline verification: focused pilot tests **13/13 PASS**, active-source TypeScript, targeted ESLint and `git diff --check` PASS; no outbound test traffic. Synthetic enabled variants/transport doubles do not establish hosted/live success. Four modified tracked paths only: pilot config, focused pilot test and these two canonical docs; no untracked files, empty index, unchanged `feature/development` / `c97d6f0655b8687cd6c013bb54f0b8f4d1045934`. Incoming AI-P1.3F bytes/history preserved.

Groq false; finalized terms/text null; Demo default. Original institutional authorization remains aggregate-only per owner, fictional supplement UNSIGNED, consent unfinalized and live inference NOT TESTED. Provider evidence remains historical owner-reported. Obtain signed supplemental authorization/institutional details next; no approval, activation, configuration, staging/commit/fetch/push/deployment, credential inspection, database/Storage or consent/eligibility mutation occurred.


## AI Live readiness fast-track (2026-11-14)

**Local technical preparation PASS; activation BLOCKED / NOT AUTHORIZED.** The [fast-track handoff](MASTER_CONTEXT_UPDATED.md#ai-live-readiness-fast-track-2026-11-14) records the four-variable schema and safe order: signed scope/designations -> approved exact consent registration with code flag false -> independent eligibility and individual scoped acceptance -> separately authorized activation commit/SHA-pinned Preview configuration/publication -> at most two supervised attempts -> scoped withdrawal/key cutoff/disabled publication. Final consent/flag are code constants, not environment switches. Same-release redeployments retain the approved window and shared quotas; old deployments are not hot-disabled by environment edits.

No missing Live wiring or new technical defect identified. Source verifies scoped consent-change refresh, Main/exact Co/participant checks, fictional selector transport and memory-only generated presentation. Reuse 13 focused tests, TypeScript/lint and 16 Chromium groups; four relevant offline Node cases rerun PASS. One additional consent-transition browser attempt was BLOCKED before Chromium by esbuild sandbox access, with no browser assertions executed; label that added coverage NOT VERIFIED, not application failure. Historical owner Preview/provider evidence is retained, not refreshed.

Entry/final: `feature/development`, HEAD `c97d6f0655b8687cd6c013bb54f0b8f4d1045934`, four expected modified paths, no untracked files, empty index, 0 ahead / 0 behind stored upstream. Only canonical docs appended; incoming bytes/source/test preserved. Diff/credential checks PASS. Groq false and final terms/text null. Fictional supplement remains UNSIGNED, consent unfinalized, eligibility/participants unconfirmed and live inference NOT TESTED. No Git writes/publication, configuration/environment mutation, secret inspection, database/Storage, real consent/eligibility operation or provider request.


## AI-P1.3J - adapter correction and manual Preview preparation (2026-11-14)

**LOCAL offline PASS; original AI-P1.3I rejection cause remains UNCONFIRMED.** One prior isolated request returned HTTP 200/generated content but adapter fallback; the discarded response cannot be reconstructed. A synthetic valid JSON answer with explicit null tool/function metadata reproduced an envelope-validation rejection. Shared `wireSchema` now accepts omission/null only; every non-null call value, unsafe/oversized/malformed output and refusal still denies. No content coercion, authorization change or provider activation.

Focused pilot **15/15 PASS**, shared REST regression PASS, TypeScript/targeted lint/diff checks PASS, zero outbound test attempts; no Chromium/build/full suite. The [AI-P1.3J handoff](MASTER_CONTEXT_UPDATED.md#ai-p13j---adapter-correction-and-manual-preview-preparation-2026-11-14) provides the six-step owner Preview checklist and exact four-path commit scope. Disabled Preview acceptance covers Demo only; corrected-adapter live behavior remains NOT TESTED. Original institutional/consent/participant gates are unchanged.

Entry clean; final four modified tracked paths (shared REST validator, focused pilot test, both canonical docs), no untracked files, empty index. Branch `feature/development`, HEAD `713cc90f24e25816a1d52d7e68c37eaeab36f085`, stored upstream 1 ahead / 0 behind. Historical bytes preserved. Groq false; terms/text null. No Git writes/publication, environment changes, provider requests, database/Storage or governance mutations. Local commit, protected Preview publication and any Live execution each require separate authorization.


## AI-P2.2 Admin integration checkpoint (2026-11-14)

**Implementation-ready for disabled Preview review; NOT activated/institutionally approved.** Baseline verified: feature/development / 1d9c30a123f6aa279f5b2c4d5d7da33516cc5905, clean tree/index, stored upstream 0/0. Dedicated Admin action now reaches the existing interpreter/minimizer/shared REST; typed generated/denied/unavailable/loading feedback and human-review labels are present. Static guidance/report metrics and Adviser behavior remain intact; results use component memory only.

Independent GROQ_ADMIN_REPORT_ENABLED=false and FINALIZED_ADMIN_REPORT_TERMS=null deny dispatch. Future registration must match newly approved non-draft aggregate terms through existing consent machinery; existing draft/fictional acceptance cannot activate Admin AI. Current active Admin, independent adult eligibility, exact latest consent/revisions, explicit roster/window, protected Preview identity and durable quotas remain required/rechecked. No accepted text/version or eligibility record was changed. Only four suppressed/coarsened bands may leave the server; existing transport/output constraints remain with additional conservative Admin numeric/neutral-language checks, not a semantic-accuracy guarantee.

**Unresolved activation policy:** historical Phase 8.3 PROPOSAL requires frozen daily minimized bands; this owner checkpoint explicitly selects fresh reads without persistence. Cross-request differencing risk requires institutional/privacy confirmation before activation. Consistency rechecks do not substitute for snapshots. Earlier physical approval was owner-reported synthetic-aggregate-only; actual text and permission for external real institutional totals remain UNVERIFIED.

Future-only server names: GROQ_ADMIN_REPORT_TARGET_JSON and GROQ_ADMIN_REPORT_APPROVAL_JSON (exact shapes in Master Context), using independent protection evidence and the existing project/Preview/branch/full-SHA/runtime-deployment validator. Approved <=2-hour window, two-attempt window budget, daily/cooldown/concurrency limits and server-only GROQ_API_KEY remain separately gated. No new variable is required while disabled; legacy shared and Adviser flags stay disabled. Provider agreement/ZDR/spend/hosted readiness remain external gates.

**Offline PASS:** Admin tests 8/8, Adviser regressions 15/15, focused shared REST/static guidance, TypeScript and targeted lint; synthetic session/SQL/quota/fetch only, zero outbound calls. Scoped Anti-Slop source/render checks preserve existing layout/themes/focus and honest unavailable/static labels. R-35 click-through, responsive/device acceptance, current Preview readiness/protection and Admin live inference remain NOT TESTED. No browser suite/build, staging/commit/push/deployment, secret inspection, environment configuration or database/Storage/governance operation.

Owner checklist after separately authorized publication: protected Preview Admin -> Reports/metrics -> static explanation -> Live unavailable/disabled -> no fake generation. NOT EXECUTED. Eleven unstaged paths are enumerated in the AI-P2.2 Master record. Next authorize an exact-scope local commit, then separately authorize existing guarded Preview publication. Live acceptance requires separate approvals, finalized consent, operational configuration and execution authorization.


## AI-P2.5 range compatibility checkpoint (2026-11-14)

Admin-only comparison normalization accepts canonical ASCII ranges and equivalent adjacent en/em-dash integer ranges without rewriting generated output or numbers. Exact supplied-band equality, invalid/ambiguous-range rejection, unsupported-metric/trend/recommendation checks and fallback remain. Prompt/transport/governance/UI are unchanged. Synthetic Admin tests 9/9, TypeScript, targeted lint and git diff --check PASS. Four unstaged paths: shared REST validator, focused Admin test and both canonical handoffs. Historical content is preserved. No new Groq request or activation; corrected real-provider acceptance remains NOT TESTED. Commit and guarded Preview publication require separate owner authorization; institutional/final-terms/participant/target gates remain unresolved.


## AI-P2.8 application-owned Admin bands (2026-11-14)

**Offline correction PASS; no new provider request or activation.** The Admin prompt now requests neutral numeric-free explanations using existing metricId references. The strict provider output shape is unchanged; its JSON-schema metric enum is limited to supplied bands. The server alone attaches canonical band labels from the existing minimized input, the service requires them and the existing Admin UI displays them. Provider-authored band/bandId fields deny. Static guidance, transport and every authorization/consent/Preview/quota gate remain; both Live flags false, finalized terms null. Adviser behavior is preserved.

Exact supported ASCII/Unicode repetitions remain compatible; arbitrary values, non-ASCII numerals, English number words, unsupported metrics/bands, comparisons/trends/predictions/recommendations and malformed output fall back. Suppressed bands remain unavailable. No new parser, adapter, dependency, database schema or persistence. The prior discarded responses cannot establish their exact numeric formatting; no replay is claimed.

Evidence: 11/11 Admin tests, shared REST regressions, TypeScript, targeted lint and whitespace PASS with synthetic boundaries/zero outbound calls; canonical-label server rendering verified. Scoped source/render Anti-Slop review preserves existing styling/states; browser/device acceptance NOT TESTED. Eight unstaged tracked paths are listed in the AI-P2.8 Master record; historical bytes preserved. No Git staging/commit/push, configuration, provider, database/Storage or governance operation. Current contract still needs separately authorized isolated real-provider acceptance. Institutional approval, final consent, participant and protected Preview activation decisions remain external blockers.

## AI-P2.12 local developer terminal testing (2026-11-15)

Native interactive CLI preparation only; no institution-facing activation. scripts/groq-developer-test.cjs reuses existing Node/tsx marker loading, fictional writing inputs, synthetic Admin fixture/minimization, Groq adapters/validators and server-owned band binding. No new browser route/listener, DB/session/Storage access, provider abstraction or dependency. Explicit local enablement, development mode, react-server conditions and interactive terminal input/output are required; Vercel/Next runtime, CI, SSH and piped execution deny. There is no HTTP/CSRF/proxy surface. Local controls assume a trusted developer process; they do not attest a machine's physical location.

Run in a fresh private PowerShell terminal with the existing private GROQ_API_KEY already inherited: `$env:NODE_ENV='development'`; `$env:THESISHS_DEVELOPER_GROQ_TEST='1'`; `node --conditions=react-server --import tsx scripts/groq-developer-test.cjs`. No credential value belongs in commands, chat or Git; no dotenv files are loaded. Fixed Adviser/Admin selection plus explicit g confirmation dispatches at most two attempts per process, at least 120 seconds apart, with one in flight. Failed attempts count, no automatic retry; existing ten-second deadline/1,024-token ceiling remain. Process restart resets this budget; separate processes are not coordinated. No transcript files are written; terminal scrollback may retain displayed synthetic material. Exit and close the fresh terminal to stop.

Both dashboard Live flags remain false, finalized terms remain null, and no institutional gate or approval record changes. Prior isolated provider PASS and owner-reported Preview 5/5 remain scoped evidence. New focused offline checks exercise real adapters with synthetic responses only; actual owner-interactive CLI provider behavior remains NOT TESTED. Four pending paths: the CLI, tests/ai-p212-developer-groq.unit.cjs and both canonical documents. No provider request, DB/Storage/governance operation, staging/commit/push or deployment. Full evidence and limitations are in the matching Master checkpoint.

Verified offline result: 10/10 focused developer CLI tests PASS; targeted ESLint PASS; tracked/new-file whitespace and bounded credential/UTF-8 checks PASS; canonical historical text prefixes preserved. Standard project tsc --noEmit --incremental false reports five existing stale component/result-type errors only in ignored test-results/*/build-source copies. A separate in-memory TypeScript program excluding only those generated copies PASS; no compiler/configuration/artifact changes were made. This is a scoped current-source PASS, not a claim that the unfiltered project command passes. No browser suite, build or real Groq call was run.

## Restricted Preview dashboard developer evaluation (2026-11-15)

Distinct owner-authorized synthetic developer evaluation is implemented in the existing Adviser Research Assistant and Admin Reports. A shared minimal disclosure uses only fixed fictional writing questions or the existing four-band synthetic Admin fixture, existing adapters/validators and application-owned numeric labels. No actual report aggregates, manuscripts, academic writes or institutional governance records enter this path. Demo/static assistance and institutional Live remain unchanged; both institutional flags false, final terms null. No new route, dependency, schema or provider integration.

Fail-closed server configuration: GROQ_DEVELOPER_EVALUATION_ENABLED=1 plus GROQ_DEVELOPER_EVALUATION_JSON={target,origin,adminUserId,adviserUserId,startsAt,endsAt} and existing private GROQ_API_KEY. Preview/feature/development only; exact project/full approved commit, valid runtime deployment metadata, retained independent protection evidence, active authenticated allowlisted current role/account, adviser Main/exact Co access, correct feature, same-origin and supervised window are mandatory. Origin must equal https://thesishs-ai-git-feature-development-thesi-shs-ai.vercel.app; older immutable origins deny. Target shape and exact owner configuration/order are in the matching Master record; no account IDs, project values or private settings are invented or configured here. Hosted key presence, quota privileges/state and actual configuration are UNVERIFIED.

Existing durable PostgreSQL quota infrastructure is reused across both features/workers: same window <=2h, two total reservations, global 120-second spacing, one unreleased slot, failed attempts counted and existing daily limits. Only a read-only remaining/busy/cooldown status query is added. Missing table/grants/storage or blocked slot denies; no new persistence or memory-counter fallback. No hosted database operation was performed. No retries; existing provider deadline/token ceiling retained. Owner acceptance remains NOT TESTED: Ready/Preview/SHA/protection -> stable branch URL -> one Adviser response -> wait >=120s -> one Admin response -> Refresh shows zero and disabled Generate, without another provider request.

Focused offline checks: 12/12 new tests and existing durable-quota synthetic SQL contract PASS; targeted lint/current-source TypeScript/whitespace/credential checks PASS. Current-source TypeScript excludes only existing ignored stale test-results build copies in memory; unfiltered project command's prior limitation remains. Minimal source/SSR design review preserves existing styling; no browser suite/build/provider request or hosted mutation. Incoming CLI artifacts and AI-P2.12 documentation remain preserved and excluded from this scoped publication through selective staging; matching Master lists the exact 11 reviewed paths. Live hosted readiness and deployment completion are not implied by isolated tests or Git push.

Rollback requires flag off plus a Ready redeployment updating the stable branch alias, then checking both branch/older URLs. An environment edit alone does not retroactively disable older deployments; older-origin denial, shared quota and expiry remain. Revoke the dedicated Preview provider key for immediate provider shutdown if necessary; Production stays unchanged and dispatched content cannot be recalled. No institutional approval workflow is added or fabricated. Owner configuration, owner-triggered provider testing and manual acceptance remain outstanding.

Publication outcome: BLOCKED by automatic Git approval review, not by focused implementation/security/quota checks. Staging was rejected twice; the reviewer first cited earlier read-only restrictions, then stated that publication authorization appearing in the attached request is not accepted as explicit inline Git authorization. No Git write succeeded: index remains empty, no commit/fetch/push/deployment occurred, and HEAD remains 7a2fbab607336e375399b1ad7a85e9aeed41b13c. Do not bypass this gate. Exact next owner action is direct inline authorization for the 11 reviewed checkpoint paths, one scoped commit, fresh ancestry verification and one normal feature/development push, preserving the incoming CLI work and selectively staging only this checkpoint's canonical additions. Preview configuration/key/quota operation and owner manual generated-response acceptance remain unverified. No real provider request or activation occurred.

## Simplified Preview AI Evaluation (2026-11-15)

LOCAL IMPLEMENTATION / FOCUSED OFFLINE PASS; publication and new hosted evaluation NOT TESTED. Supersedes only developer dashboard manifest/window instructions above. New server-only settings: GROQ_DEMO_ENABLED=1, GROQ_DEMO_ALLOWED_USER_IDS (up to 16 distinct positive integer IDs), existing private GROQ_API_KEY. Old developer flag/JSON cannot enable this path. No manually supplied project/SHA/protection reference or two-hour manifest.

Trusted runtime Preview/repository/feature-branch/fixed branch-host identity plus valid project/deployment IDs and SHA are mandatory, with request-time rechecks; exact commit/project pins are replaced by this trusted target binding. Production/local/test/CI deny. Current active authenticated allowlisted role and Main/exact Co assignment remain authoritative; Origin is an additional guard, never authentication. Existing fixed synthetic inputs, adapters, canonical numeric bands and memory-only output remain. AI Evaluation — Synthetic Data includes external-provider/inaccuracy/no-sole-decision notice; eligible enabled accounts with unavailable key/quota see disabled Generate feedback.

Unchanged durable reservation policy: 3/account/UTC day, 10/global/UTC day shared ledger, 120-second account cooldown, one global concurrent request; failures count, no retries or memory fallback. Conservative existing alternative avoids schema/concurrency redesign. Availability query reports daily status. Both institutional flags remain false; finalized terms null; institutional consent/authorization unchanged.

14/14 focused offline tests, existing synthetic durable-quota SQL contract, targeted lint, current-source TypeScript and diff/credential checks PASS. TypeScript excludes only prior ignored build copies in memory; existing unfiltered-command limitation retained. Source/SSR Anti-Slop PASS; no browser suite/build/Groq/database/Storage operation. Hosted runtime metadata, quota privileges/state and actual generated dashboard evaluation remain UNVERIFIED/NOT TESTED. Existing protected Ready Preview is owner-reported evidence.

Matching Master record lists seven future publication paths. Incoming CLI files and earlier CLI documentation bytes remain unchanged; future selective canonical staging must exclude them. No staging/commit/push/deployment or environment mutation here. After separate publication authorization: owner verifies Ready/Preview/SHA/protection and system metadata, configures Preview feature/development key/allowlist, sets the flag last and redeploys; uses the stable protected branch URL. Flag-off requires redeployment and does not retroactively change older deployments; emergency immediate provider shutdown uses dedicated-key revocation. No institutional Live activation or fabricated approval.

## Synthetic Groq Preview evaluation closure (2026-11-15)

**PASS — Initial Admin and Adviser Groq synthetic Preview evaluation. CLOSED for this initial synthetic demonstration scope.** Published feature/development implementation: 5d21ebca40d026923308ba817f0ea49cd52caa06. Protected Preview Ready and dashboard acceptance are OWNER-REPORTED for November 15, 2026; Codex did not repeat hosted testing. This supersedes only earlier pending initial-evaluation/publication/quota-blocker wording, preserving historical records and deferred coverage.

Admin ID 1: genuine Groq interpretation of synthetic Accounts 5–9, Research groups 10–19, Research papers 10–19 and Published papers 5–9; canonical bands preserved, no observed exact-count fabrication, unsupported trends or administrative decisions. Displayed remaining budget 2/3 account and 9/10 shared, cooldown 119 seconds. Adviser ID 2: previously verified assigned submission entry, fixed fictional excerpt/question, genuine structured Observation/Explanation/Suggested improvement/Limitation, actionable feedback and fictional/non-authoritative limitations; no fabricated citations or empirical findings observed in the supplied output. Both are OWNER-REPORTED PASS, initial live-provider acceptance.

Prior CODEX-VERIFIED Preview permission correction resolved missing quota access: operator thesishs_preview_operator granted runtime thesishs_preview_runtime only SELECT(id,user_id,attempted_at,released_at), INSERT(id,user_id,attempted_at), UPDATE(released_at) on existing public.ai_pilot_attempts; independent new-connection readback passed. Advisory EXECUTE available, RLS unchanged (off/not forced, zero policies), no schema/new table or redeployment needed. No database operation repeated here.

Synthetic-only, Preview-only, role/allowlist restrictions and durable budgets remain. No real manuscripts/institutional report data sent in this evaluation. Both institutional Live features remain disabled and eligibility/consent unchanged. Production, institutional authorization, real-manuscript approval, comprehensive multi-user/full quota boundary/concurrency acceptance, general accuracy certification and institutional evaluator acceptance are not established.

Non-blocking Adviser follow-up: review grounding of added example methodology details and remove the unnecessary closing brace in suggested revisions; optional supervised synthetic evaluator demonstration remains separately scoped. Documentation-only closure, no tests/provider/hosted/configuration/Git writes. Incoming CLI files and earlier CLI documentation preserved; later selective two-document closure commit requires separate authorization and must exclude that unrelated CLI work.

## Phase 10.E2 Admin snapshot report exports (2026-11-20)

Local Admin Reports implementation adds Asia/Manila weekly/monthly/yearly calendar selection, server-defined All/custom sections, XLSX/PDF downloads and responsive accessible tables. Available sections: current users/roles, groups, paper statuses and eligible published repository papers. All are labelled **Current snapshot at generation time**; the selected historical period does not filter them. Shared section/category IDs and numeric rows support tables, both exports and future charts without a new analytics engine.

**Period submission/official-decision activity is BLOCKED and excluded from available selections.** Legacy timestamp-without-time-zone/default-now write paths, runtime configuration and existing safe test evidence do not establish historical timezone interpretation. No database connection, historical correction or migration was performed. Calendar boundary tests are not evidence of correct historical activity counts.

POST /api/admin/reports validates current active Admin and strict calendar/section/format input, reuses existing aggregates in one repeatable-read/read-only transaction, rechecks identity before delivery and returns private/no-store files. No documents, credentials, member records, comments, AI/provider call, Storage persistence or new schema. Dependencies: exceljs 4.4.0 and pdfkit 0.21.0; @types/pdfkit 0.17.7 is development-only. Next config externalizes PDFKit so its Node resource loading survives production bundling. Existing Admin AI, overview/navigation and non-Admin workflows remain unchanged.

Focused local evidence: 8/8 service/SQL-transport/renderer/HTTP checks and six synthetic Chromium groups PASS; valid reopened XLSX, independently parsed/rendered two-page PDF with matching counts, actual browser blob-download checks, selection/denial/empty/error/calendar coverage, responsive Light/Dark, contrast and keyboard checks. Targeted lint and current-source TypeScript PASS; default TypeScript still includes unrelated ignored historical artifacts and fails there. Final isolated Next.js 16.4.6/Node 24 production build PASS (29/29 page-generation tasks), with synthetic non-routable settings and no environment files. Build/evidence and review gate: ignored test-results/phase10-e2/. These are synthetic/local checks, not hosted database, authenticated Next transport, native Excel or physical PWA acceptance.

Full scope, file inventory, evidence limits and smallest next action are in the [E2 Master handoff](MASTER_CONTEXT_UPDATED.md#phase-10e2-admin-report-exports-2026-11-20). Owner review and trustworthy timestamp evidence precede enabling activity. Any commit/publication requires separate authorization; no staging/commit/push/deployment, hosted operation, Main/Co report or automatic E3. Prior evidence classifications and incoming pending work are preserved.

## Phase 10.E2.1 snapshot reporting accuracy correction (2026-11-20)

**Local correction PASS / Case B; Research Activity Report remains DEFERRED.** Focused source/evidence inspection still cannot establish historical submission/feedback timestamp storage as UTC or Manila: naive DEFAULT now() columns and insertion paths omit the event timestamp; runtime/driver defaults do not pin a timezone. UTC decoding and the separately timezone-pinned quota test do not prove historical write convention. No database/hosted inspection or mutation was performed.

Admin Reports now presents **Current Research Summary** plus an unavailable **Research Activity Report** notice. Active period/date selectors are removed. Requests explicitly select current-summary and reject historical periods/activity types; snapshot responses and XLSX/PDF metadata carry no selected historical period. Exports identify report type, generation time, Asia/Manila timezone, scope, selected sections and current snapshot semantics; filenames use generation timestamps. Four existing section tables, All/custom selection, numeric chart-ready rows, authorization/download headers, layout/themes and Admin AI are preserved.

Current focused evidence: 7/7 selected existing service/export/HTTP tests and 4/4 synthetic Chromium delta groups PASS; valid XLSX/PDF and matching counts, accurate metadata, unsupported activity/period requests denied, non-Admin denial, selection/downloads and mobile/desktop Light/Dark checks. Targeted lint/current-source TypeScript/whitespace PASS; PDF pages rendered and inspected. E2 build/package-loading evidence is reused, not rerun; earlier default TypeScript errors from ignored historical artifacts remain separately recorded. No new package/config/schema, broad suite, build, hosted operation or Git write.

See [E2.1 Master handoff](MASTER_CONTEXT_UPDATED.md#phase-10e21-admin-reporting-accuracy-and-ui-finalization-2026-11-20) for the 11-path correction inventory and evidence limits. Recommend owner review and separately authorized scoped commit, then pinned protected Preview publication and owner-led snapshot/download acceptance. Timestamp evidence remains necessary only before enabling period activity. No Main/Co implementation, automatic next phase or upgrade of historical acceptance classifications.

## Phase 10.E2.2 Admin reporting Preview closure (2026-11-20)

**PASS for the agreed snapshot scope.** Approved commit 57e657258efd4dfbf34914ec133c019deec15540 was pushed normally to feature/development and independently verified remotely; main was unchanged. GitHub Vercel check success identifies deployment GSopY9SyMZLUB6Rr2dfTJh5x334v. Ready/Preview/correct source/Node 24.x/protection were OWNER-REPORTED confirmations. Seven hosted checks were **7/7 OWNER-REPORTED PASS**: report page/snapshot accuracy, XLSX All, XLSX custom, PDF, mobile layout, Admin dashboard and non-Admin denial. Codex browser inspection failed with timeoutMs; no independent authenticated hosted acceptance or physical installed-PWA acceptance is claimed. See the E2.2 Master handoff for provenance and limits.

## Phase 10.E3 Main Adviser supervision reporting (2026-11-20)

**Local implementation and focused synthetic validation PASS; E3 hosted acceptance NOT TESTED.** A Main-only dashboard entry and /dashboard/adviser/reports provide Current Research Supervision Summary with All/custom selection, current tables and XLSX/PDF. Five sections: groups including active/archived; current paper statuses; pending/reviewed/other submission-version workload; Revision Required versions; complete group-ID/status/project/pending/revision table including empty groups. No student information, private comments/documents or personal review attribution.

Authorization reuses current active institutional Main designation through getCurrentMainAdviser and currentMainAdviserPredicate, independently guards repository queries and rechecks delivery after reads/rendering. Historical group adviser attribution and Co delegation grant no access. Admin/Student/generic Adviser/Co access is denied. Strict supported requests reject periods/foreign sections; read-only repeatable snapshots, bounded JSON, private/no-store downloads and safe names remain. Existing Admin controls/tables, metadata, renderers and response handling are minimally shared; no new app dependency, schema, environment or authorization system.

Pending means Submitted/Under Review; reviewed means Approved/Revision Required across all versions. Revision versions overlap reviewed counts and do not represent paper totals or unresolved revision items. All outputs state snapshot-at-generation semantics, Main scope, generation/timezone/type/selected sections. No historical activity, grades, duration, charts, AI change or Co report.

Executed local evidence: E3 7/7 unit/SQL-transport/renderer/HTTP groups and 5/5 synthetic Chromium groups PASS; Admin regression 8/8 unit and 4/4 browser delta groups PASS. Targeted lint/current-source TypeScript PASS (434 roots, zero diagnostics); isolated Node 24/Next.js build PASS (31/31), native compiled PDFKit/font traces PASS, reopened XLSX and independently parsed/rendered PDF with 30 matching counts and complete 65-group pagination PASS. Browser sessions/HTTP and SQL transport are synthetic; no actual database or authenticated Next transport test. Evidence/review gate: ignored test-results/phase10-e3/. See the E3 Master handoff for the exact 19-path scope and limitations.

Next is local owner review and separately authorized scoped commit preparation, followed by separately authorized protected Preview publication and owner-led E3 acceptance. No Git write/publication, database/Storage/provider operation or migration occurred. Incoming CLI/OTP/untracked work and prior historical classifications remain preserved; E2.2 owner acceptance does not establish E3 hosted acceptance.

## Phase 10.E3.5 Main Adviser reporting SQL hotfix (2026-11-20)

**Local SQL correction PASS; protected Preview correction/acceptance PENDING.** E3.4 confirmed PostgreSQL 42702 from unqualified raw group-summary subqueries; the project count also lost correlation. Three expressions now use Drizzle count/correlated paper queries, preserving Main-only authority, all groups including archived/empty groups, snapshot/version semantics and unchanged services/UI/Admin exports. No schema, dependency or configuration change.

Focused local evidence: pre-fix SQL regression fails and corrected regression passes; E3 8/8 groups (including real loopback PostgreSQL read-only EXPLAIN and SELECT-only CTE accuracy/denial checks), Admin 8/8 regression groups, targeted ESLint, current-source TypeScript (434 roots, zero diagnostics) and whitespace checks PASS. Four PostgreSQL-derived group rows match reopened XLSX and 12 PDF numeric counts. This is local parser/fixture/export evidence, not an authenticated Next request or corrected hosted acceptance. See the E3.5 Master handoff for exact four-path scope, safeguards and limits. Incoming pending work remains preserved; no Git write/publication, hosted access, database mutation or migration. Next requires separately authorized scoped hotfix commit and protected Preview redeployment, followed by owner-led acceptance.

## Phase 10.E3 closure and E4 handoff (2026-11-21)

**Phase 10.E3 CLOSED / PASS for the agreed snapshot-only reporting scope.** Latest owner-confirmed protected Preview deployment: feature/development at d337ea012a1941f2e865d9b5d75a8dcc1962ee94. Ready, correct branch/commit and enabled protection are OWNER-REPORTED. E3.7 functional acceptance is **16/16 OWNER-REPORTED PASS**: Batch 2A reporting tables 6/6; Batch 2B Excel/PDF 4/4; Batch 3 authorization/Admin regression 6/6. The SQL-related 503 is corrected, Main tables load, tested exports work, generic Adviser/Co-Adviser/Student/Admin are denied Main-only reporting, and Admin reports/exports remain functional. Codex did not independently execute these hosted checks or repeat local tests. Earlier pending E3 publication/acceptance labels are historical; prior local evidence remains separate.

| Phase | Scope | Status |
|---|---|---|
| 10.E1 | Reporting architecture inspection | COMPLETE |
| 10.E2-E2.2 | Admin snapshot reports, tables, Excel/PDF and Preview acceptance | COMPLETE |
| 10.E3-E3.7 | Main Adviser snapshot reporting, SQL hotfix and Preview acceptance | COMPLETE |
| 10.E4 | UTC convention and weekly/monthly/yearly activity reporting | NEXT |
| 10.E4.1 | Simple Admin dashboard/report charts and table refinements | PLANNED |
| 10.E5 | Integrated reporting tests and Preview acceptance | PLANNED |
| 10.E6 | Documentation and final reporting closure | PLANNED |

E4 remains blocked on reliable interpretation of historical PostgreSQL timestamp-without-time-zone submission/official-decision fields; neither UTC nor Manila-local storage is established. Start with bounded read-only source/retained-evidence inspection of writers, defaults and historical timezone settings. Prioritize weekly/monthly/yearly submission and official-decision activity, reuse reporting infrastructure and preserve current snapshots. Do not rewrite uncertain historical values or add unnecessary migrations/dependencies. If history cannot be interpreted safely, define a forward-only UTC convention/cutover and explicit coverage limits. E4.1 reuses chart-ready data without unnecessary analytics infrastructure. See the [E3 closure and E4 Master handoff](MASTER_CONTEXT_UPDATED.md#phase-10e3-closure-and-e4-handoff-2026-11-21) for evidence and limits.

This owner-approved roadmap supersedes older Phase 10.E next-step wording only. Documentation-only update: unrelated AI/authentication/E2.2 hunks and pending files are preserved; no implementation, database operation, test execution, staging, commit, push, merge or deployment. Historical activity and Production readiness are outside the accepted snapshot closure; E4 remains separately authorized future work.

## Phase 10.E4.B1 UTC event-writer convention (2026-11-21)

**Locally implemented and verified; not deployed; cutover/activity reporting NOT activated.** Future submission creation (direct-upload finalization and legacy createSubmission) and official feedback creation (persistAdviserDecision plus exported legacy createFeedback) explicitly use (clock_timestamp() AT TIME ZONE 'UTC') in their existing INSERTs. Generic creators override caller event timestamps. Existing naive columns store UTC wall time; unchanged Drizzle UTC decoding returns the event instant. Timestamp means database insertion time within the successful transaction, not upload start or exact commit time. Asia/Manila remains presentation/calendar-period timezone.

Historical values and their existing decoding, schema/defaults, database/session timezone, locks/transactions, authorization, versioning, evaluation rules, snapshots and XLSX/PDF remain unchanged. Other timestamps retain their existing semantics. Current local Asia/Kuala_Lumpur evidence does not establish historical or Preview conventions. Older deployments/direct default-based writers remain a future cutover prerequisite, not covered by a database-wide UTC guarantee.

Focused local evidence: 11/11 new UTC checks, including 32 emitted INSERTs into rollback-only temporary fixtures with real PostgreSQL storage and Drizzle readback; equivalent offset inputs and the Manila midnight boundary agree. Session timezone unchanged; fixture history preserved, temporary objects removed, no application/public-sequence/persistent-schema writes. Five selected evaluation and five upload regressions, targeted lint and current-source TypeScript (443 roots, zero diagnostics; ignored historical test-results copies excluded) PASS. No hosted acceptance, broad browser/build run, migration, dependency or configuration change, commit or publication.

E4.B2 requires separate scope. E4.B3 must establish an owner-approved cutover only after deployment, verification of all applicable active writers and hosted timestamp acceptance. No current/fixture/deployment/commit time is a cutover. Exclude ambiguous historical events and label partial periods explicitly; do not rewrite history. See the [B1 Master handoff](MASTER_CONTEXT_UPDATED.md#phase-10e4b1-forward-only-utc-event-writers-2026-11-21).

## Phase 10.E4.B2 period activity implementation (2026-11-21)

**E4 IN PROGRESS: B1+B2 locally verified, uncommitted and undeployed; official activity activation UNCONFIGURED.** Admin and designated Main now have a separate compact Period Activity section and role-authorized activity subroutes. Shared service/repository counts successful submission-version rows and Approved / Revision Required feedback rows directly, using existing Asia/Manila ISO-week/month/year helpers and half-open UTC periods. Current Main designation and active-role checks remain enforced through read and export delivery; no Co/Student/Admin access to Main-only reporting.

Server-only typed activation requires a verified UTC cutover plus legacy source ID ceilings, preventing ambiguous old rows with future-looking naive dates from entering activity totals. No values are configured. Missing/malformed activation is unavailable, not zero; entirely pre-cutover periods are unavailable; intersecting periods explicitly have PARTIAL COVERAGE. New eligible timestamps are interpreted AT TIME ZONE 'UTC' in SQL, independent of session timezone. Tables/XLSX/PDF share totals, period/boundaries/timezone/cutover/coverage metadata. Export preconditions return 409 if displayed totals changed. Existing snapshot semantics and exports stay intact.

Focused evidence: activity **9/9**, SELECT-only local PostgreSQL **16 emitted queries**, synthetic component browser **4/4**, Admin snapshot **8/8**, Main snapshot **7/7 executed** PASS (unchanged optional Main DB check skipped); targeted lint and current-source TypeScript **450 roots / zero diagnostics** PASS, excluding ignored historical source copies. Partial/full exports reopened and counts checked; Admin/Main PDF renders and 360/1280 Light/Dark UI inspected, including keyboard/focus, >=4.5:1 contrast and 44px actions. B1 source/tests and incoming canonical prefixes preserved. No persistent records/schema/settings, dependencies, broad build/browser tests, hosted workflows, commit or deployment.

E4.B3 must separately authorize publication with activation still off, verify hosted UTC writers and drain older/in-flight writers, capture source ID ceilings at a coherent quiet boundary before/with an owner-approved UTC cutover, then review activation and hosted coverage acceptance. Historical interpretation remains unknown; no backfill/rewrite or automatic cutover. See the [B2 Master handoff](MASTER_CONTEXT_UPDATED.md#phase-10e4b2-forward-only-period-activity-reporting-2026-11-21).

## Phase 10.E4 simplified monthly/yearly Preview policy (2026-11-22)

**Locally implemented/verified; uncommitted, unpublished; reporting start UNCONFIGURED.** Owner-approved limited Preview coverage replaces the previous verified activation tuple and mandatory ID-ceiling/pause/drain procedure for this demonstration. Admin/designated Main activity requests and visible controls support Monthly/Yearly; reusable weekly calendar helpers/tests remain. Snapshot reporting and UTC event writers are unchanged.

The frozen server-only policy requires one separately owner-approved canonical reportingStartUtc (YYYY-MM-DDTHH:mm:ss.SSSZ), with strict precision and unchanged parse/serialize validation. Missing/malformed policy fails closed; no request, environment value, current time, deployment date or historical row activates it. Legacy ID ceilings are removed: period/start timestamp filters can include ambiguously dated historical rows and omit backdated events. Totals depend on eligible UTC writers; older writers/direct inserts can undermine accuracy. Historical accuracy and independent completeness are explicitly not guaranteed.

Pre-start periods are unavailable; intersecting periods show PARTIAL COVERAGE; later periods show WITHIN REPORTING WINDOW. UI and XLSX/PDF share counts and carry start/period/timezone/coverage/disclaimer metadata. No migration, dependency, historical rewrite, writer/authorization change or new reporting infrastructure. Focused activity 11/11 and 12 local SELECT-only SQL queries, Admin 8/8, Main 7/7 executed, four synthetic browser groups, targeted lint and current-source TypeScript (450 roots, zero diagnostics) PASS; the unchanged optional Main DB test was skipped. Real XLSX/PDF parity and rendered Admin/Main layouts PASS. No hosted workflow, database mutation, configuration change, commit, push or deployment occurred.

Next: owner chooses the explicit start and separately authorizes configuration/Git/Preview publication, followed by owner-led monthly/yearly/export acceptance. No actual start has been supplied. See the [simplification handoff](MASTER_CONTEXT_UPDATED.md#phase-10e4-simplification-monthlyyearly-limited-preview-coverage-2026-11-22); it supersedes older E4 activation prerequisites only for this limited Preview scope.

## Phase 10.E4.S3 limited Preview activity activation (2026-11-22)

**Owner-approved start configured locally; focused checks PASS; activation deployment verification and owner-led hosted functional acceptance pending at this handoff.** The S3 owner instruction explicitly authorizes the existing server-only configured policy with reportingStartUtc **2026-11-21T17:00:00.000Z**, relevant documentation/tests, one scoped commit and normal feature/development push with automatic protected Preview publication. Entry ada3a8a had a clean synchronized tree; Preview/Ready/protection and source metadata were owner-confirmed, while Vercel's GitHub success was independently read. Production/main are outside this activation publication scope.

This supersedes the earlier UNCONFIGURED/awaiting-start status for limited Preview only. November 2026 and 2026 yearly coverage is PARTIAL; earlier periods are unavailable and later ones WITHIN REPORTING WINDOW. Strict canonical UTC precision, fail-closed invalid policy, monthly/yearly controls, role restrictions, snapshots and UI/XLSX/PDF limitation metadata remain unchanged. Historical timestamp interpretation is still uncertain; timestamp-only eligibility is not proof of historical completeness or independently verified event timing. No legacy ceilings, environment override, writer/aggregation change, migration or record rewrite.

Focused activity 11/11 executed PASS (optional DB test skipped), including the real approved policy, pre-start/partial boundaries, Admin/Main authorization and actual XLSX/PDF metadata/count parity. Targeted lint, current-source TypeScript (450 roots, zero diagnostics; ignored historical test-results copies excluded) and whitespace PASS. Unchanged SQL/snapshot/component evidence is reused; no new local production build, hosted acceptance, database mutation or configuration-service operation occurred. Post-push deployment verification and **PENDING OWNER-LED MANUAL ACCEPTANCE** remain distinct. See the [S3 handoff](MASTER_CONTEXT_UPDATED.md#phase-10e4s3-owner-approved-limited-preview-activity-activation-2026-11-22).

## Phase 10.E4 closure and E4.1 Admin chart refinement (2026-11-22)

**E4 CLOSED / PASS, limited-coverage protected Preview only.** Owner-reported manual acceptance **7 PASS, 0 FAIL** confirms operational monthly/yearly tables and XLSX/PDF within the tested scope; Codex did not independently execute those hosted workflows. Vercel's GitHub check for 07c5050 succeeded, while Ready/Preview/protection and source metadata were owner-confirmed. Reporting start stays 2026-11-21T17:00:00.000Z; historical timestamp interpretation/completeness and absolute event-time verification remain limited. This acceptance does not establish Production readiness and supersedes S3's pending functional acceptance for the agreed scope.

**E4.1 locally implemented/verified; not committed or published.** Admin-only User Distribution reuses existing usersByRole dashboard metrics; Research Activity Summary reuses the successful activity report totals and is omitted for Main Adviser. Both share lightweight semantic CSS bars with visible counts. Monthly/yearly selection and chart/table values stay aligned; unavailable/error periods show no chart, genuine zeros have an empty message, and coverage labels/disclaimer remain visible. Existing dashboard loading/failure handling is retained. No new queries/endpoints/dependencies, export/aggregation/writer/start changes, migrations or workflow/authentication modifications.

Focused PASS: new dashboard service/chart check 1/1, activity 11/11 (optional DB check skipped), six isolated synthetic component browser groups, 360/768/1280 Light/Dark inspection, targeted lint, current-source TypeScript (451 roots, zero diagnostics; ignored historical test-results copies excluded), and whitespace. Existing snapshot evidence reused; no broad suites, database/hosted operations, staging/commit/push or deployment. No known local demonstration blocker; hosted chart acceptance remains pending separate publication authorization. See the [closure/chart handoff](MASTER_CONTEXT_UPDATED.md#phase-10e4-closure-and-e41-lean-admin-charts-2026-11-22).

## Phase 10.E4.1 final closure (2026-11-22)

**Phase 10.E4.1 CLOSED / PASS**, limited to the Admin dashboard/reporting chart refinements on protected Preview. Deployment commit **1b882ce47249a8526313b25bb4a4f6862511d342** on feature/development: Vercel GitHub check success was read during publication; Preview/Ready, expected branch/SHA and Deployment Protection enabled were owner-confirmed. Earlier implementation/test records remain historical evidence; their unpublished/pending-acceptance status is superseded by this closure.

**Owner-reported hosted acceptance: 4 PASS, 0 FAIL**: User Distribution chart PASS; Research Activity Summary chart PASS; historical coverage behavior PASS; desktop/mobile responsiveness PASS. Codex did not independently execute these hosted checks. Existing monthly/yearly reporting and XLSX/PDF exports are preserved within the accepted Preview scope.

The reporting start remains 2026-11-21T17:00:00.000Z. Historical timestamp interpretation/completeness and absolute event-time verification remain limited; timestamp-only eligibility can include ambiguously dated old records or omit backdated events. Production readiness remains outside this closure. Documentation only: no application/test, database/deployment, staging/commit/push or roadmap changes. Next development priorities remain undecided; no next phase is assigned or initiated. See the [final closure handoff](MASTER_CONTEXT_UPDATED.md#phase-10e41-final-closure-2026-11-22).
