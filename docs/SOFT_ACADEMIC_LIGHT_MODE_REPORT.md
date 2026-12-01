# Global Soft Academic Light Mode refinement

> Later owner-hosted closure (2026-12-01): UI-06B/C is accepted for the tested scope, **20 PASS / 0 FAIL / 4 NOT TESTED of 24**. See [the acceptance closure](UI_06BC_HOSTED_ACCEPTANCE_CLOSURE.md). Earlier implementation-stage pending statements below are historical and superseded only where this owner evidence covers the check. Four outstanding checks carry into UI-08; comprehensive accessibility/device acceptance is not established.

Date: 2026-12-01 (Asia/Manila). Implementation status: **PARTIAL - implemented locally, source/contrast checks PASS; rendered/owner acceptance pending**. Implementation-stage evidence below precedes the subsequent authorized local checkpoint. No push, deployment, hosted resource or database operation.

## Baseline and preservation

Branch `feature/development`, HEAD `a4fef0e303bec02c37675d201999b3765a20f554`. Entry contained 19 pending UI-06C files with an empty index. Preserved those implementation files and the consolidated UI-06C report; CURRENT alone receives the directly related status update. The UI-06C report now distinguishes its earlier pre-light-mode snapshot from the final cumulative implementation; outdated unapplied-palette statements are superseded.

No Tailwind configuration file is present; this project uses Tailwind v4 via the existing global import and inline theme mapping. Existing Light/Dark/System normalization, storage key, pre-paint script and ThemeProvider architecture remain. The one theme TypeScript change is the shared light chrome color constant, consumed by pre-paint/provider/root viewport/manifest metadata. No separate theme or setting added.

## Exact files modified by this assignment

| File | Change |
| --- | --- |
| `app/globals.css` | Central Light tokens, workspace surface and semantic sidebar aliases; Dark workspace alias resolves to its existing surface. |
| `components/dashboard/dashboard-shell.module.css` | Light-only shared workspace fill; Student inset uses workspace token with unchanged Dark resolution. |
| `app/(auth)/auth-layout.module.css` | Existing auth frame uses workspace token; its Dark resolution remains the old surface. |
| `lib/theme.ts` | Light browser/PWA chrome #F6F4EE to #DFE0DB; no logic changes. |
| `DESIGN.md` | Directly affected Light palette contract and report link. |
| `docs/CURRENT.md` | Current implementation/acceptance boundary and report link. |
| `docs/SOFT_ACADEMIC_LIGHT_MODE_REPORT.md` | This handoff. |

## Previous and updated semantic colors

| Role/token | Previous | Updated Light |
| --- | --- | --- |
| Application `--background` | #F6F4EE | #DFE0DB |
| Main `--workspace` | No separate token; Student inset/auth frame used surface | #E9EAE4 |
| Card/input/popover `--surface` | #FFFDF8 | #F1F2EC |
| Secondary/selected `--surface-secondary` | #E5EDF0 | #D7E2E3 |
| Hover `--surface-hover` | #E0E9ED | #CCD9DA |
| Primary `--foreground` | #203541 | #203743 |
| Supporting/placeholder `--muted` | #566A73 | #465D69 |
| Decorative `--border` | #D7D9CF | #C4CAC3 |
| Control `--border-strong` / input border | #708594 | #5D727B |
| Brand/action | #0B4A59 | Unchanged |
| Gold accent | #A17624 | Unchanged |
| Warning/success/error roles | Existing semantic values | Unchanged |
| Primary-button text `--on-action` | #FFFDF8 | Unchanged, intentional high contrast |

The initial palette refinement reduces near-white coverage without new gradients, geometry or typography changes; the subsequently approved outer-workspace shadow is recorded below. Muted text is darker. The old strong border gives only 2.89:1 on the new canvas, so its replacement was chosen separately from decorative borders. Sidebar aliases inherit the central roles; the Student desktop rail still uses the same outer canvas and remains borderless. Existing selected/taskboard/notice tints remain meaningful rather than adding more blue-gray panels. Shared tokens propagate across public/auth, Student, Main/Co-Adviser, Admin, repository, messaging, existing AI/help interfaces and installed-mobile/desktop CSS; this is source coverage, not live acceptance of each interface. No planned Tracker interface is implemented.

Hardcoded-color inspection retained Google Sign-In's white/branded control, the compact red/white unread badge, overlays/shadows and imagery. Unused bundled WarmTooltip/SwipeToast styles were not changed without a rendered caller. PDF rendering/colors and brand assets remain untouched. Existing application tooltip/popover/dialog/card components already use semantic surfaces and inherit the refinement.

## Representative calculated contrast

Checked 41 explicit source-token foreground/background pairs using WCAG relative luminance, unrounded pass thresholds. Text pairs use 4.5:1; control boundaries/focus use 3:1. Five backgrounds: canvas #DFE0DB, workspace #E9EAE4, cards #F1F2EC, selected #D7E2E3 and hover #CCD9DA. This is calculated solid-color evidence, not a complete rendered WCAG audit.

| Pair/group | Minimum checked ratio | Result |
| --- | --- | --- |
| Primary text across five backgrounds | 8.59:1 | PASS |
| Muted/placeholder text across five backgrounds | 4.79:1 | PASS |
| Teal links/focus across five backgrounds | 6.78:1 | PASS |
| Strong input/control boundary across five backgrounds | 3.49:1 | PASS |
| Primary button text on normal teal action | 9.66:1 | PASS |
| Button text on hover/pressed actions | Above 4.5:1 | PASS |
| Warning/success text across five backgrounds | Above 4.5:1 | PASS |
| Warning text on the existing 10% warning/card mixture | 5.12:1 | PASS |
| Error text and meaningful border on existing error surface | Above 4.5:1 | PASS |

Decorative separators/skeleton shapes are not treated as interactive boundaries. Gold is retained for existing decorative accents/large landing step numbers, not newly used for normal text. Disabled/pending states, photography/compositing, native checkbox indicators and every rendered combination are not certified by these 41 pairs. Status labels/icons and focus remain; color alone is not added as a new information channel.

## Technical and visual validation

- PASS: Lightning CSS compilation of all three affected CSS files (global stylesheet plus two CSS Modules).
- PASS: existing `tests/phase973-theme.unit.cjs`, covering saved/invalid/default preferences, System resolution and blocked-storage pre-paint fallback.
- PASS: focused ESLint of `lib/theme.ts`.
- PASS: source comparison confirms existing Dark palette values are unchanged after excluding the new workspace alias and separately approved workspace-shadow token. Dark alias is `var(--surface)`, so Student inset/auth frame resolve to their original background. Shared light-only content fill has no Dark match. Existing Dark palette is source-preserved; the approved outer border/shadow delta changes its surface treatment. Neither is browser visually accepted.
- PASS: `lib/theme.ts` differs only in the Light constant; both initialization and mounted provider reference the same exported color map. Dark chrome value remains #0B1117. Manifest metadata is static as before; installed clients may require normal refresh/update to receive changed chrome.
- PASS: whitespace, exact changed-path review, preservation of earlier UI-06C files/report and empty index verified.
- At the initial palette stage, full TypeScript/application build were not repeated: runtime logic, component props, typography/layout structure and dependencies did not change. Focused CSS compilation/theme checks/lint are proportionate to this delta.

No local application server was listening on ports 3000/3001 when inspected. An isolated browser fixture using actual ThemeProvider/ThemePreferences and CSS was attempted without accounts/database. Preparation failed before browser launch: esbuild reported filesystem Access is denied and could not resolve existing React/local imports in the restricted environment. No package installation, permission escalation or repeated preview attempt followed. Therefore no before/after screenshots or browser viewport/theme-switch PASS is available. No authenticated Student/Main Adviser/Co-Adviser/Admin page, account, database or hosted session was accessed.

Remaining owner acceptance: review public landing/auth, representative role pages/cards/forms/tabs/tables/dialogs/statuses, Student sidebar/canvas/workspace separation, desktop/mobile widths and installed-PWA surfaces; exercise Light/Dark/System and focus/hover/selected states; confirm Dark palette unchanged and its approved outer shadow readable; inspect photography/placeholder/status/disabled contrast in actual rendering. Layout/breakpoint source is unchanged, but rendered acceptance and medical comfort claims are not inferred.

## References consulted

[W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) provide the 4.5:1 normal-text and applicable 3:1 indicator thresholds. [Radix scale guidance](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale) separates background, component, boundary and text roles; no Radix package or color code copied. [NN/g polarity review](https://www.nngroup.com/articles/dark-mode/) supports preserving user theme choice rather than claiming one mode suits everyone. The supplied BDA webpage returned 404; the official [BDA 2023 guide](https://cdn.bdadyslexia.org.uk/uploads/documents/Advice/style-guide/BDA-Style-Guide-2023.pdf) was located and its color section recommends dark text on a non-white background while retaining sufficient contrast and acknowledging individual preferences. No claim of preventing eye strain or guaranteed comfort.

## Final local handoff

Implementation is available locally for owner visual acceptance. UI-06C and the theme/shadow refinements are consolidated into the owner-authorized local checkpoint described in [the cumulative report](UI_06C_STUDENT_DASHBOARD_REPORT.md). Entry HEAD is a4fef0e303bec02c37675d201999b3765a20f554, recorded entry divergence 1 ahead / 0 behind without fetch. Final commit/tree/divergence are verified in the owner handoff; no remote publication or Production operation.


## Subsequent owner refinement: global outer-workspace shadow - 2026-12-01

The owner explicitly requests the pictured outer workspace outline be replaced with a soft shadow across all roles. The shared DashboardShell content receives `--workspace-shadow`, with restrained Light/Dark values centralized in globals. Student inset's 1px border becomes transparent to remove the visible line while preserving its existing size and messaging height calculations. Other-role content already has no border; it now receives the same shared shadow treatment without new geometry, radii, navigation or inner-card styling. Mobile/PWA layout rules and focus behavior remain.

This explicit follow-up applies the outer-container shadow in both themes and therefore supersedes the earlier Dark-appearance preservation statement only for this requested shadow/border delta. Palette, functional logic and inner card borders remain unchanged. Lightning CSS compilation and whitespace checks passed. All-role rendered desktop/mobile/PWA, focus and both-theme visual acceptance remain NOT TESTED; the earlier preview infrastructure limitation persists and no broad tests/builds were repeated. This delta is included in the subsequent authorized local checkpoint.


## Final cumulative validation - 2026-12-01

One final cumulative TypeScript check PASS (`node node_modules/typescript/bin/tsc --noEmit --incremental false`); focused lint PASS on later repository page, DashboardHeader, StudentResearch and lib/theme.ts. Existing successful CSS, theme and contrast evidence is reused because finalization changed documentation only. Documentation references/whitespace, exact scope and source/protected Research Tracker specification preservation checked. No further build, broad suite or browser automation. Visual comfort and comprehensive accessibility remain unverified; the preview infrastructure failure remains a limitation, not acceptance evidence.
