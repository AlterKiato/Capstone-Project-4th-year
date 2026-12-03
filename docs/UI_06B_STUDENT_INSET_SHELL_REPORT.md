# UI-06B/B.1 - Student Inset Academic Rail local checkpoint

Tracker-related local acceptance update (2026-12-03): the owner reports final Tracker RT-F01?RT-F18 18/18 PASS, including independent PDF submission, Student navigation and Light/Dark usability; see the [Tracker closure](RT_B_IMPLEMENTATION_HANDOFF.md#local-acceptance-closure-2026-12-03) for exact scope. This does not reclassify blocked automated browser fixtures, deferred broader mobile/PWA checks or prior hosted coverage.

## Student PDF submission dialog refinement (2026-12-03)

**Owner follow-up: recovered upload editing (2026-12-03).** Screenshots showed step 2 with an existing upload intent: the controller deliberately locks its bound file/remarks, but the native empty file picker and blank disabled remarks looked editable. Added **Change PDF or remarks**, using the existing authorized cancellation action; only confirmed cancellation clears the intent and reopens file/remarks for a fresh upload/request identity. A restored uncertain intent must be checked first; uncertain cancellation stays guarded, and an already-completed result refreshes the submission instead of reopening it. The locked picker is replaced with the recovered filename and concise editing guidance. Same-dialog remarks remain mounted, retaining their entered value; restored remarks are not fetched or fabricated. References/Next/UI guidance from this same component refinement are reused; no server, schema, upload-capability or authorization changes. The affected offline controller checks now pass **6/6**, including replacement metadata/new request key, restored/failed cancellation and completed-result handling. No actual upload/cancellation/submission was performed; rendered visual acceptance remains pending.

Owner screenshot refinement: redesigned the Submit Research PDF dialog with a borderless outer surface/header, clearer academic project title, two concise upload/submit steps, grouped file selection, compact remarks and content-width actions. Cancel upload uses a secondary outline treatment with spacing from the primary action. Theme tokens, native file selection, 10 MiB PDF limit, separate explicit upload/finalization, recovery/cancellation, pending/dirty/focus protections and server authorization remain. The repeated ready-state message is shown once through the existing dialog result announcement. Shared ResearchDialog and other dialogs are unchanged.

Changed implementation: `components/dashboard/submission-upload-dialog.tsx` and its new scoped `submission-upload-dialog.module.css`. References inspected before implementation: [Mantine Dropzone](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/dropzone/src/Dropzone.tsx) for grouped file guidance/disabled states ([MIT](https://github.com/mantinedev/mantine/blob/master/LICENSE)); [Radix Dialog](https://github.com/radix-ui/primitives/blob/main/packages/react/dialog/src/dialog.tsx) for title/focus/modal structure ([MIT](https://github.com/radix-ui/primitives/blob/main/LICENSE)). Both license files were inspected; no external code or dependency was copied, drag-and-drop added, or maintenance certification inferred. Applied DESIGN.md and local Web Interface Guidelines to the scoped markup/styles.

Focused verification: TypeScript `--noEmit --incremental false`, affected ESLint, **3/3 existing offline upload-controller checks** (separate explicit submission, uncertain upload recovery and invalid-file rejection) PASS. No real upload, academic record mutation or hosted operation. A bounded synthetic visual attempt failed during esbuild resolution with filesystem access denied before browser launch; no screenshots or rendered Light/Dark/mobile/focus PASS are claimed. Owner visual acceptance remains pending. Existing pending Tracker work, Stage 1 acceptance and UI-06D are preserved; no staging, commit, push or deployment.

> Later owner-hosted closure (2026-12-01): UI-06B/C is accepted for the tested scope, **20 PASS / 0 FAIL / 4 NOT TESTED of 24**. See [the acceptance closure](UI_06BC_HOSTED_ACCEPTANCE_CLOSURE.md). Earlier implementation-stage pending statements below are historical and superseded only where this owner evidence covers the check. Four outstanding checks carry into UI-08; comprehensive accessibility/device acceptance is not established.

Date: 2026-12-01 (Asia/Manila). Status: implementation/reviewed refinements complete; authorized for one local commit. Compact desktop visual review in both themes is OWNER-REPORTED from submitted screenshots. Expanded navigation, live keyboard, hydration, mobile/PWA and hosted acceptance remain pending.

## Baseline and authorization

Branch `feature/development`; verified parent `845ff5b31b593b431a808d843a83ada98a30460b`. UI-06B began with a clean tree/index. Local finalization begins with exactly twelve approved pending paths and empty index, recorded 0 ahead / 0 behind upstream; no fetch. Earlier ten-path +255/-23 and subsequent refinement statistics are historical and omit later owner refinements. Final whole-commit statistics/SHA and clean-tree/divergence evidence are verified after commit in the owner handoff, not invented here.

The owner authorizes documentation consolidation and local commit `feat(ui): introduce student inset academic navigation rail`. No push, deployment, new implementation or next phase. Prior UI-04/UI-05 owner-hosted 23/23 acceptance applies to the earlier baseline, not this new shell.

## Exact reviewed files

| Path | Final scope |
| --- | --- |
| `components/dashboard/dashboard-shell.tsx` | Student variant/overview attributes from existing verified role; caller-specific preference fallback; compact hover/focus labels using the native top-layer popover mechanism, with dismissal/cleanup. Existing accessible control names remain authoritative. |
| `components/dashboard/dashboard-shell.module.css` | Student-only rail/workspace geometry, flat canvas sidebar, branding/toggle and navigation alignment, wrapping and messaging sizing. |
| `components/dashboard/dashboard-header.module.css` | Student-only borderless header and 64px minimum height; composition unchanged. |
| `components/dashboard/notification-bell.module.css` | Student-only borderless trigger; badge, panel and behavior retained. |
| `components/theme-selector.module.css` | Explicit owner-approved cross-role presentation exception: dashboard borderless triggers/menus and soft menu shadows under existing `#workspace-content`. |
| `components/brand-identity.module.css` | Opt-in gap/text/wrapping properties; other consumers retain defaults; actual SVG artwork unchanged. |
| `lib/pwa/navigation-preferences.ts` | Cache stored input, resolve fallback per consumer, retain shared keys/format/listeners and explicit selections. Required to avoid caching one role's fallback over another. |
| `components/dashboard/sidebar-preferences.tsx` | Settings consumes the same verified Student fallback so displayed selection matches the rail. |
| `tests/dashboard-navigation.unit.cjs` | Focused existing navigation/preference tests extended for saved/default/role/cache/server snapshots. |
| `DESIGN.md` | Final owner design/preference decisions and evidence boundary. |
| `docs/CURRENT.md` | Current local checkpoint and stop boundary. |
| `docs/UI_06B_STUDENT_INSET_SHELL_REPORT.md` | This consolidated record. |

No changes to server layout, navigation destinations/order/filtering, DashboardHeader TSX, authentication completion/security, authorization, messaging business logic, providers, Student dashboard content, dependencies, database/migrations or Research Tracker specification. Other-role shell layouts, default preference behavior and permissions remain unchanged by source review. The shared theme-selector exception changes only CSS, not Light/Dark/System selection, persistence, menu handlers or keyboard logic.

## Final presentation and geometry

Student isolation uses `data-shell-variant="student-inset"` only for `ROLE_IDS.STUDENT` from DashboardIdentity; the exact Student overview additionally receives `data-overview`. Desktop rules begin at 1024px and exclude installed-mobile navigation profiles. No parallel shell, renderer, provider or preference system.

Rail is 72px compact / 224px expanded, flush to safe-area canvas edges with no independent outer border/radius/shadow/floating offset. Sidebar and default sidebar control surface use `var(--background)` (#F6F4EE Paper Scholar / #0B1117 Midnight Scholar). Footer divider and visible active-item vertical border are removed; active/hover backgrounds, focus outlines and unread state remain.

Workspace retains 16px gap/inset/radius and its existing semantic surface/border; padding is 24px, 32px from 1440px. Only Student overview is capped at 1280px; other routes retain 1360px or specialized limits. Ordinary pages retain minimum height and natural document scrolling; no page clipping or new nested scroller. Student header loses decorative border/background/radius/shadow and redundant inline card padding while retaining headings/greeting/description and controls. Functional widgets and their boundaries remain; no DOM wrapper or widget was deleted.

Expanded sidebar places the 44px toggle beside branding: 28px Academic Mark, 16px wordmark, 10px portal subtitle, 6px identity gap. Navigation uses a 22px icon column and wrapping label column, with 10px gap. Compact mode retains centered mark/toggle stack and centered icons, at least 44px targets, account/logout and Settings access. Native visual labels avoid navigation scroll clipping and support hover/focus, Escape/outside/scroll/resize dismissal. Existing accessible names, current-page semantics and focus styles remain.

Existing mobile browser Sheet, installed Android/iOS bottom navigation/More, safe areas and focus restoration are retained. Student desktop messaging subtracts 34px (32px workspace inset plus 2px borders) and safe areas from the visible viewport. A defensive hidden-mode rule also subtracts the 64px menu row; messaging normally forces compact mode. Mobile formulas, composer/history scrolling and providers are unchanged. Workspace/header overflow remains visible for popovers/focus. At 1024px, source arithmetic leaves about 718px expanded / 870px compact for ordinary content after padding; this is not rendered proof.

## Final navigation preference decision

| Context | Behavior |
| --- | --- |
| Student browser without valid saved value | Compact fallback; no automatic storage write |
| Student browser with saved Expanded | Expanded respected |
| Student browser with saved Compact | Compact respected |
| Other-role browser without valid value | Existing Expanded fallback |
| Installed desktop | Existing Compact fallback and valid Expanded/Compact/Hidden |
| Messaging | Existing route-only Compact default/temporary expansion; saved preference unchanged |

Settings remains synchronized through the same store/hook. Browser/desktop keys remain shared across accounts/roles; a saved value from another role is still applicable. Defaults are not persisted; blocked storage retains explicit choices in memory; cross-tab updates/clear retain existing behavior.

**No login-time reset is required or implemented.** The owner's final decision supersedes the earlier reset request and closes that proposal without authentication changes; no pending reset implementation or marker alternative remains. Manual choices survive ordinary navigation/refresh and are respected at subsequent login.

Server/initial hydration use the caller fallback via the null server snapshot. Saved browser Expanded can visibly expand the initial compact rail after hydration. This is a retained client-storage initialization limitation, not independently tested browser hydration; no inline script or new persistent state was added.

## Evidence and final review

- Prior executed `node --import tsx --test tests/dashboard-navigation.unit.cjs`: PASS 13/13, covering role routes, installed profiles, Settings integration, stored validation, blocked storage, cross-tab updates/clear, Student fallback, saved choices, shared-role fallback isolation and simulated server snapshots.
- Initial plain Node invocation failed on existing `@/` imports; using the installed tsx loader resolved that tooling invocation. No dependency changes.
- Prior executed `node node_modules/typescript/bin/tsc --noEmit --incremental false`: PASS; focused ESLint on modified TS/TSX/test: PASS.
- Prior Lightning CSS CSS-Modules compilation: PASS for original three modules and subsequent shell/header/notification/theme refinements; final alignment shell compilation PASS. Later refinements were CSS/documentation-only; prior behavior/type evidence is reused.
- Source review confirms role isolation, retained navigation/account behavior, cross-role theme CSS-only scope, responsive exclusions, natural scroll, messaging geometry, effect cleanup and preserved focus/popover behavior. No unrelated changes detected.
- Local finalization reviews the complete pending diff including the new report, validates changed local documentation references and runs working/staged whitespace checks. No repeated application tests/builds or hosted acceptance.

## Owner screenshot review and remaining limits

The owner finalization assignment records compact desktop visual review in Paper Scholar and Midnight Scholar based on submitted screenshots. This is OWNER-REPORTED visual evidence, not an agent-executed browser or measured viewport/contrast result. No hosted URL, physical device, screenshot-file path or deployment ID is inferred from those images. Expanded screenshots informed alignment corrections; they do not establish acceptance of the final expanded implementation.

Pending / NOT TESTED for this checkpoint: expanded navigation in both themes, live keyboard/focus/tooltips and dropdown interaction, saved-preference hydration transition, mobile browser and installed-PWA safe areas/navigation, live messaging viewport/composer behavior, measured rendered contrast, zoom/long-content coverage and hosted acceptance. Comprehensive WCAG/device/PWA-lifecycle certification is not claimed. Compact screenshots do not close those gaps.

Owner review can cover the pending modes in a separately scoped acceptance task. UI-06C content recomposition, other-role shell redesign and RT-02 through RT-06 remain unauthorized/deferred. Stop after the authorized local commit/verification report; no push or deployment.
