# ThesiSHS AI — UI/UX Design Foundation

Owner direction updated: 2026-11-30 (Asia/Manila).

## Status and scope

UI-02 records the owner-approved visual direction for the upcoming system-wide UI/UX overhaul, alongside current implementation context and preserved quality requirements.
[CURRENT](docs/CURRENT.md) owns present scope; the [roadmap](docs/THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md) places design foundations before separately authorized UI implementation.
This documentation checkpoint implements no palette, typography, logo, component specification or design system, and establishes no accessibility-validation result.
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

Inset Academic Rail combines Layout K's inset workspace and Layout L's compact navigation. UI-06B/B.1 adapts the existing DashboardShell for verified Students only. Other-role shell layouts and navigation behavior remain unchanged; the explicitly approved cross-role exception is presentation-only dashboard theme selectors. The [implementation report](docs/UI_06B_STUDENT_INSET_SHELL_REPORT.md) owns exact scope and evidence.

Student desktop (1024px+, excluding installed-mobile profiles): 72px compact / 224px expanded navigation, flush to the canvas with no outer border, radius, shadow or visible separating border, using `var(--background)` (#F6F4EE / #0B1117). Retain subtle active/hover surfaces, Academic Mark, readable icons, accessible names/tooltips, focus, account/logout and unread indicators. Expanded toggle sits beside branding; icon/label columns align consistently; compact icons remain centered.

Retain one rounded main workspace with 16px inset/gap and radius, 64px minimum naturally expanding header, 24px content padding (32px from 1440px), and 1280px Student overview cap. Other routes retain 1360px or existing exceptions. Student welcome/header decoration and notification trigger borders are removed; functional widgets remain. All dashboard theme triggers/menus are borderless, with soft-shadow menus. Existing header architecture, themes, ordinary scrolling, messaging, mobile drawer/bottom navigation and safe areas remain.

Final preference decision: Student browser users without a valid saved preference default Compact; saved Expanded/Compact choices remain respected, with Settings synchronized. Preserve existing keys, other-role defaults, installed-desktop compact/hidden modes and messaging overrides. No login-time reset is required or implemented; authentication completion paths remain unchanged. This supersedes the earlier UI-06B.1 reset proposal.

Compact desktop visual review in both themes is OWNER-REPORTED from submitted screenshots. Expanded navigation, live keyboard behavior, hydration, mobile/PWA and hosted acceptance remain pending. UI-06C research-first content recomposition and Research Tracker implementation remain separately scoped/deferred.

### Light theme — Paper Scholar

| Token role | Color |
| --- | --- |
| Page background | #F6F4EE |
| Surface | #FFFDF8 |
| Primary text | #203541 |
| Secondary text | #566A73 |
| Primary brand and links | #0B4A59 |
| Academic gold accent | #A17624 |
| Borders | #D7D9CF |
| Tinted surface | #E5EDF0 |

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

These are approved design roles, not implemented CSS token names or validated foreground/background pairings.
Validate text, control, focus and status combinations against the WCAG 2.2 AA target before implementation acceptance in both themes.

### Proposed component defaults

- Spacing scale: 4, 8, 12, 16, 24, 32, 48 and 64 pixels.
- Button/input radius: approximately 8 pixels; card radius: approximately 12 pixels; dialog radius: approximately 16 pixels.
- Subtle 1-pixel borders and comfortable interactive control targets, generally 44 pixels.
- Restrained motion, approximately 150–250 milliseconds, respecting reduced-motion preferences.
- Consistent loading, empty, error, disabled, focus, success and warning states.

These are design defaults, not rigid restrictions on appropriate component-level decisions. No new token set or shared component implementation is introduced here.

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
