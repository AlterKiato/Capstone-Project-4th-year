# ThesiSHS AI — UI/UX Design Foundation

Owner direction updated: 2026-12-01 (Asia/Manila).

## Status and scope

UI-02 records the owner-approved visual direction for the upcoming system-wide UI/UX overhaul, alongside current implementation context and preserved quality requirements.
[CURRENT](docs/CURRENT.md) owns present scope; the [roadmap](docs/THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md) places design foundations before separately authorized UI implementation.
The original UI-02 documentation checkpoint implemented no design-system code. Later UI-04/UI-05 and UI-06 implementation records below supersede that historical status for their approved scope; rendered accessibility and visual acceptance remain separately evidenced.
The owner's UI-02/UI-03 specification supplied on 2026-11-30 is the reconciliation source; no separate external DESIGN.md draft was supplied for comparison.

Anti-Slop is inactive historical design guidance. Do not automatically load or apply it, including for UI/UX assignments, unless the owner explicitly requests it.
Its former During mode, ENERGY/RHYTHM/MOTION dials, gates and aesthetic restrictions are suspended.
The [archive index](docs/archive/README.md) retains provenance, licensing and original documents; these are historical references, not required reading.

## Approved visual direction — UI-02

| Area | Approved direction |
| --- | --- |
| Design direction | Modern Academic |
| Brand mark | Academic Mark |
| Color direction | Hybrid Academic |
| Light theme | Paper Scholar |
| Dark theme | Midnight Scholar |
| Editorial typography | Source Serif 4 |
| Functional interface typography | Manrope |
| Overall aesthetic | Contemporary academic, professional, approachable and restrained |

The [Figma design explorations](https://www.figma.com/design/gndjW5f7Rn6PdJXBmPl7uv/) are external design references, not implemented application screens.
UI-02 recorded the supplied reference without Figma inspection or mutation. On 2026-11-30 the owner selected **B — Academic Overhaul** for UI-05A/B; the local exported Light/Dark landing PNGs and Academic Mark identity assets are the implementation references. The [UI-05A/B report](docs/UI_05AB_ACADEMIC_MARK_LANDING_REPORT.md) owns integration details, provenance and validation limits. No additional Figma calls were made.
Other screen-level layouts, component composition and detailed interaction design still need scoped decisions; approved identity does not imply every screen is finalized.

### UI-06 approved shell direction (2026-12-01)

Inset Academic Rail combines Layout K's inset workspace and Layout L's compact navigation. UI-06B/B.1 adapts the existing DashboardShell for verified Students only. Other-role shell layouts and navigation behavior remain unchanged; approved cross-role presentation exceptions are dashboard theme selectors, Global Soft Academic Light Mode and the outer-workspace shadow in both themes. The [implementation report](docs/UI_06B_STUDENT_INSET_SHELL_REPORT.md) owns exact scope and evidence.

Student desktop (1024px+, excluding installed-mobile profiles): 72px compact / 224px expanded navigation, flush to the canvas with no outer border, radius, shadow or visible separating border, using `var(--background)` (#DFE0DB / #0B1117). Retain subtle active/hover surfaces, Academic Mark, readable icons, accessible names/tooltips, focus, account/logout and unread indicators. Expanded toggle sits beside branding; icon/label columns align consistently; compact icons remain centered.

Retain one rounded main workspace with 16px inset/gap and radius, 64px minimum naturally expanding header, 24px content padding (32px from 1440px), and 1280px Student overview cap. Other routes retain 1360px or existing exceptions. Student welcome/header decoration and notification trigger borders are removed; functional widgets remain. All dashboard theme triggers/menus are borderless, with soft-shadow menus. Existing header architecture, themes, ordinary scrolling, messaging, mobile drawer/bottom navigation and safe areas remain.

Final preference decision: Student browser users without a valid saved preference default Compact; saved Expanded/Compact choices remain respected, with Settings synchronized. Preserve existing keys, other-role defaults, installed-desktop compact/hidden modes and messaging overrides. No login-time reset is required or implemented; authentication completion paths remain unchanged. This supersedes the earlier UI-06B.1 reset proposal.

UI-06B/C owner-hosted acceptance on 2026-12-01 is accepted for the tested scope: 20 PASS, 0 FAIL, 4 NOT TESTED of 24. [The closure](docs/UI_06BC_HOSTED_ACCEPTANCE_CLOSURE.md) owns provenance and supersedes corresponding earlier pending statements; four mobile/keyboard/interaction checks carry into UI-08. No exhaustive accessibility/device certification is established. UI-06C research-first content and owner-directed Student dedicated-page refinements are complete locally. Those dedicated-page visual refinements are accepted within the tested scope, so some planned Student UI-07 work is already covered and must not be duplicated; remaining Main Research Adviser/Co-Adviser/Admin and other-role UI-07 work remains separately scoped. Research Tracker implementation remains deferred under its unchanged specification.

### Light theme — Paper Scholar

| Token role | Color |
| --- | --- |
| Page background | #DFE0DB |
| Main workspace | #E9EAE4 |
| Surface | #F1F2EC |
| Primary text | #203743 |
| Secondary text | #465D69 |
| Primary brand and links | #0B4A59 |
| Academic gold accent | #A17624 |
| Borders | #C4CAC3 |
| Tinted surface | #D7E2E3 |

Implemented locally on 2026-12-01 under the owner-approved Global Soft Academic Light Mode assignment. [Refinement report](docs/SOFT_ACADEMIC_LIGHT_MODE_REPORT.md) owns checked contrast pairs, technical evidence and pending rendered/device acceptance. Existing teal/gold are preserved; strong control boundaries use #5D727B separately from decorative borders. This supersedes the earlier Light palette values only.

### Dark theme — Midnight Scholar

| Token role | Color |
| --- | --- |
| Page background | #0B1117 |
| Surface | #111A22 |
| Feature surface | #1D303A |
| Primary brand | #7FAFBD |
| Interactive accent | #91D2C5 |
| Academic gold accent | #D2BF6A |
| Primary text | #E8EFF3 |
| Secondary text | #B8C3CC |
| Borders | #344553 |
| Revision-related accent | #EDC27D |

These roles map to the current semantic tokens. The Light refinement has 41 passing calculated contrast pairs; rendered comfort and comprehensive accessibility remain unverified. Existing Dark palette values are unchanged.
Validate text, control, focus and status combinations against the WCAG 2.2 AA target before implementation acceptance in both themes.

### Global outer-workspace treatment (owner-directed, 2026-12-01)

Role-dashboard outer containers are borderless in appearance with `--workspace-shadow`: Light `0 4px 20px rgb(32 55 67 / 10%)`; Dark `0 4px 20px rgb(0 0 0 / 28%)`. Student inset retains a transparent 1px border to preserve geometry; inner card borders remain. Muted Light text is #465D69 and strong control/input border is #5D727B. Existing teal/gold and font foundations remain. This intentional all-role surface exception does not recompose other-role dashboards or imply final visual/hosted acceptance.

### Proposed component defaults

- Spacing scale: 4, 8, 12, 16, 24, 32, 48 and 64 pixels.
- Button/input radius: approximately 8 pixels; card radius: approximately 12 pixels; dialog radius: approximately 16 pixels.
- Subtle 1-pixel borders and comfortable interactive control targets, generally 44 pixels.
- Restrained motion, approximately 150–250 milliseconds, respecting reduced-motion preferences.
- Consistent loading, empty, error, disabled, focus, success and warning states.

These are design defaults, not rigid restrictions on appropriate component-level decisions. No new token set or shared component implementation is introduced here.

### Owner-approved button reference (2026-12-01)

For future authorized UI/UX fixes across roles, use the owner's first screenshot, **Create Project**, as the base button design. It has a compact, content-width silhouette, balanced padding, a small leading icon and a readable medium-weight label. The second screenshot, **View / Download PDF**, represents the older oversized button treatment; its larger label/icon proportions are not the reference for future refinements. This decision records the supplied screenshot comparison, not a new rendered accessibility acceptance result.

Use the existing `createProjectButton` treatment in [Student UI styles](components/dashboard/student-ui.module.css) as the concrete implementation reference:

- Manrope interface label at `.875rem` (14px at the default root size), weight `650`, line-height `1.4`.
- Content-width inline-flex layout, centered icon/label, `.5rem` (8px) gap and `.5rem .875rem` padding.
- Minimum 44px interaction height and existing `--radius-control` rounding; allow natural wrapping/responsive accommodation rather than a fixed clipped height.
- Primary fill/text from the current theme action/on-action tokens, preserving readable Light/Dark colors and existing hover, pressed, focus and disabled states.
- Keep icons proportional to the label; reuse the existing icon system. Decorative icons stay hidden from assistive technology; meaningful labels remain explicit.

Carry these compact proportions into the appropriate primary, secondary, destructive or navigation treatment without changing action hierarchy, wording, destinations, permissions or behavior. Preserve third-party branding requirements. Apply this reference when a future UI task authorizes the affected controls; this documentation update does not implement a global button replacement.

### Design principles

Keep a consistent identity across light and dark themes, with strong typography and information hierarchy.
Support desktop, tablet and mobile layouts; accessible navigation, forms, dialogs and controls; reusable shared components and semantic design tokens; and clear academic workflow states.
Avoid excessive decoration, animation and visual clutter. Future UI changes must preserve functional behavior, security boundaries and the quality requirements below.

## Current implementation context

- Product: ThesiSHS AI; audience: Senior High School Students, Research Advisers and Administrators.
- Existing presentation has an academic style; the approved direction above guides its future overhaul.
- Light, Dark and System theme functionality is implemented, default System; preserve usable theme behavior and contrast during approved changes.
- Current typography uses Manrope with Arial/Helvetica/sans-serif fallbacks; native PDF/browser-viewer fonts are outside that configuration.
- Current theme values come from app/globals.css. Palette C and previous layout/type/branding choices describe accepted implementation history rather than an immutable future palette.
- Existing product/institutional assets and their provenance are recorded in the archived Visual-V1.4/V1.5 reports; historical temporary-text-only statements are superseded by those implemented assets.
- Existing Tailwind CSS 4, components and token sources are implementation references. Dependencies and architecture still require applicable scope/approval.
- Responsive online-first PWA is implemented. Windows 6/6 and Android Chrome 6/6 installation/standalone acceptance are historical owner-reported evidence, not fresh testing.
- Android Chrome, desktop Chrome/Edge and iPhone Safari are target browsers; targets do not establish completed device acceptance.
- Private research documents remain outside offline caching; offline support and broad reliability are not implied.

## Requirements that remain active

1. Preserve security, privacy, current-account/role/ownership checks, academic workflow semantics and data/history integrity.
2. Preserve accessibility: semantic controls, associated labels, accessible names, keyboard operation, focus entry/restoration, readable contrast and non-color status cues.
3. Preserve responsiveness and usable content at supported viewport sizes/normal zoom; do not depend on zooming out to operate a workflow.
4. Preserve usability, clear information/status/error states, confirmations and protection against duplicate or uncertain writes.
5. Keep real application data and honest limitations; do not invent statistics, academic completion or unsupported capabilities.
6. Preserve functional correctness and maintainable implementation. Reuse existing patterns where useful without treating their current appearance as mandatory.
7. Retain Light/Dark/System and online-first PWA functionality unless separately revised in approved scope.

## Task workflow

Read AGENTS, this document and relevant sections of the [UI implementation reference](docs/UI_UX_IMPLEMENTATION_GUIDELINES.md) for an authorized UI task.
Inspect affected source and relevant installed Next.js guides before code changes. Select applicable accessibility/React guidance without reactivating Anti-Slop.
Security/authorization, owner-approved scope and verified functional contracts take precedence over historical visual preferences.
UI-02 consolidates design-foundation documentation only. Actual UI implementation requires separate authorization; the deferred [Research Tracker specification](docs/RESEARCH_TRACKER_DEVELOPMENT_SPEC.md) owns its future functional changes.
Figma Make inspection remains cancelled; do not recreate the cancelled UI_UX_REFERENCE.md plan.


### Next UI checkpoint and deferred acceptance

Next implementation checkpoint: **UI-06F - Admin dashboard and dedicated-page visual refinement only**, separately authorized. Follow [the Option C dependency order](docs/THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md#revised-execution-order---option-c-admin-only-2026-12-01): Tracker implementation/Preview acceptance precedes UI-06D. Panel-specific visuals are deferred for lack of an owner acceptance user; existing routes, permissions and functionality remain. UI-08 retains NOT TESTED mobile browser layout/drawer, installed mobile PWA navigation, keyboard/tooltips/focus and notifications/theme dropdown/representative dialogs. Other-role UI-07 work and the approved Research Tracker specification remain preserved. The compact-button reference above is an owner direction for future authorized refinements, not evidence that every existing button was restyled or tested.
