# ThesiSHS AI — UI/UX Design Foundation

Owner direction updated: 2026-12-04 (Asia/Manila).

## Status and scope

Owner-confirmed manual UI/UX polishing is complete as of 2026-12-04; functional scope is frozen. [CURRENT](docs/CURRENT.md) owns the consolidation checkpoint and next separately authorized assignment. Historical implementation/next-phase records below preserve evidence, not a standing instruction to start another overhaul. Physical mobile PWA acceptance remains deferred to Preview.
UI-02 records the approved Modern Academic foundation, complemented by subsequent owner-directed refinements. Use current components/tokens and affected standards below for future scoped work; the [roadmap](docs/THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md) does not grant implementation authority.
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

### Icon-first buttons (owner-approved, 2026-12-04)

Every button that can communicate its action clearly through a recognizable icon must be icon-only. Visible descriptive or word-based button labels are exceptions, used only when necessary to understand the action, distinguish ambiguous choices, communicate a consequential confirmation or satisfy a required branding treatment. Primary or destructive classification alone does not require a visible text label. This supersedes the earlier secondary-actions-only convention; the compact labeled-button reference above applies only when a visible label is necessary.

Icon-only buttons must retain contextual accessible names, useful tooltips, visible focus, keyboard support, appropriate 44px touch targets and non-color state cues. Tooltips must not be required to understand essential information on touch devices. Reuse the existing icon/component/token architecture. Apply this rule within owner-authorized UI refinements; this documentation update does not authorize or implement a global button conversion.

### Reusable UI-06D owner-directed treatments (2026-12-02)

The following patterns were established through local owner screenshot/assignment refinements. Apply them where a future authorized task fits; they are not a global restyling mandate or hosted acceptance claim.

- Keep repeated navigation/action labels concise, with resource context in accessible names. Use named 44px icon controls for pagination/utilities where requested, retaining visible page/status text and focus. Quiet borderless utilities/formatting controls complement, rather than replace, clear primary workflow actions and identifiable input boundaries.
- Use compact responsive list/card rows with grouped identity, metadata/status and aligned actions; avoid repeating long titles inside buttons. Keep real counts, explicit unread/read-only/unconfigured states and existing workflow meaning.
- For management dialogs, keep header/tabs/footer visible around a bounded scrolling body when appropriate; stack or use near-full-screen layouts on mobile. Preserve native focus, dirty/pending/confirmation protections. Floating evaluation remains draggable/floating; popup presentation is not a blanket replacement.
- When scrollbar chrome is hidden for a scoped interface, retain native overflow, reachable content, wheel/touch/keyboard scrolling and visible focus. Preserve implemented high-contrast exceptions; never substitute overflow:hidden for a functioning content scroller.

Cross-role notification/repository refinements are explicitly shared. Other UI-06D treatments stay role/component scoped unless the owner expands their scope. The [UI-06D handoff](docs/UI_06D_MAIN_ADVISER_HANDOFF.md) records concrete pages, preserved behavior and evidence limits.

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

### GitHub reference first approach (owner direction, 2026-12-02)

Use a GitHub reference first approach for every authorized UI design, redesign and refinement, including small changes to buttons, tabs, spacing, borders or control alignment. Inspect relevant GitHub implementations before choosing the implementation approach or editing UI code. Skip this step only when the owner explicitly instructs you not to use GitHub references for the task; silence about references does not waive this default. Keep this research proportional to the change: a focused comparison is sufficient for a small adjustment.

Do not rely only on shadcn/ui. Consider relevant alternatives and include at least one suitable non-shadcn reference in the comparison. Choose references for the actual interface problem and project stack; do not repeatedly use the same library by default.

Apply findings through the existing academic design, components, tokens and architecture. A reference does not authorize new dependencies, copied code, workflow changes or a broader redesign. Follow the [research policy](docs/SOURCE_OF_TRUTH_UPDATED.md#research-before-implementation-policy-owner-decision-2026-10-27) for source evaluation, licensing, attribution and honest reporting of unverified details. Record the references and chosen approach concisely in the relevant task handoff.

Read AGENTS, this document and relevant sections of the [UI implementation reference](docs/UI_UX_IMPLEMENTATION_GUIDELINES.md) for an authorized UI task.
Inspect affected source and relevant installed Next.js guides before code changes. Select applicable accessibility/React guidance without reactivating Anti-Slop.
Security/authorization, owner-approved scope and verified functional contracts take precedence over historical visual preferences.
UI-02 consolidates design-foundation documentation only. Actual UI implementation requires separate authorization; the deferred [Research Tracker specification](docs/RESEARCH_TRACKER_DEVELOPMENT_SPEC.md) owns its future functional changes.
Figma Make inspection remains cancelled; do not recreate the cancelled UI_UX_REFERENCE.md plan.

### Role-specific desktop navigation (owner direction, 2026-12-02)

Approach C retains DashboardShell and adds one shared desktop navbar for Admin and all Adviser accounts, including Main Research Adviser and Co-Adviser presentation. At 1024px and wider, excluding installed-mobile profiles, use a sticky single-row Academic Mark bar with canonical role links, More, existing theme/notification controls and account/logout access. Student Inset Academic Rail, Panel, narrow-window drawer and installed-mobile navigation remain unchanged. This decision supersedes earlier other-role desktop sidebar presentation only; retain `admin-inset`/`main-inset` hooks and existing page refinements.

Owner screenshot refinement (2026-12-02): match the workspace's 16px corners and soft shadow on the navbar, with compact spacing and a distinct More hover/focus surface and boundary. Show up to two primary destinations below 1200px, three below 1400px, four below 1600px, six below 1800px and seven on wider screens; use existing Messages, Reports, Activity Logs, Evaluation Criteria and Announcements links as role-appropriate additions. Move remaining destinations into More with current-route and message-unread indications. Retain click/keyboard disclosure behavior with Tab, Escape, outside dismissal and focus restoration. No new library, dynamic overflow engine, copied template or role permission is introduced. Adviser/Admin Settings explains persistent top navigation without changing saved sidebar keys/values. The refinement reuses the inspected Tabler spacing/hover patterns and Mantine shell separation references below without copying code.

Operational Admin users/groups/repository/reports/activity logs and Adviser groups/tracker/submissions/evaluation criteria/reports/messages use navbar-scoped fluid widths. Overviews, Settings and reading-focused routes retain their caps; Student/Panel dimensions and inner reading/form/dialog constraints are preserved. Messaging uses remaining flex height below the actual navbar; PDF pointer/standalone/container conditions and draft boundaries remain intact.

Owner dropdown refinement (2026-12-02): More opens on mouse hover on hover-capable fine-pointer desktops, with a short leave delay so the dropdown remains reachable; retain click/touch and keyboard/Escape behavior. Move the existing Settings and System Guide links from More to the Adviser/Admin profile dropdown, ordered Settings, System Guide, Logout, retaining active-route indication. Reuse Radix NavigationMenu's enter/leave dismissal pattern and Tabler's account-menu Settings grouping below without adding dependencies.

Focused GitHub source references (all MIT; inspected source, styles and license; no external code copied):

| Reference | Adopted pattern and scope limit | Latest inspected relevant file maintenance |
| --- | --- | --- |
| [Tabler DefaultLayout](https://github.com/tabler/tabler/blob/dev/shared/layouts/DefaultLayout.astro), [Navbar](https://github.com/tabler/tabler/blob/dev/shared/components/navbar/Navbar.astro), [account composition](https://github.com/tabler/tabler/blob/dev/shared/components/navbar/NavbarSideUser.astro), [active links](https://github.com/tabler/tabler/blob/dev/shared/components/navbar/NavbarMenuItem.astro), [navbar styles](https://github.com/tabler/tabler/blob/dev/core/scss/layout/_navbar.scss); [license](https://github.com/tabler/tabler/blob/dev/LICENSE) | Practical condensed dashboard arrangement, separate page heading and fluid workspace. Do not adopt Astro/Bootstrap, demo destinations, runtime layout customization or dynamic nav-overflow infrastructure. | [e1c3e58, 2026-12-01](https://github.com/tabler/tabler/commit/e1c3e58f10283ef141046ba113c51b4e29f782cd), returned for DefaultLayout path. |
| [Mantine AppShellHeader](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/AppShell/AppShellHeader/AppShellHeader.tsx), [shell styles](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/AppShell/AppShell.module.css); [license](https://github.com/mantinedev/mantine/blob/master/LICENSE) | Small shell region and explicit geometry; reuse prior assessment inspection. Do not introduce Mantine providers, resizable shell regions or fixed-header infrastructure. | [ea33de4, 2026-09-02](https://github.com/mantinedev/mantine/commit/ea33de4449b9aa0d9f5915653d0fdb6395b20a60), AppShellHeader. |
| [Radix navigation implementation](https://github.com/radix-ui/primitives/blob/main/packages/react/navigation-menu/src/navigation-menu.tsx); [license](https://github.com/radix-ui/primitives/blob/main/LICENSE) | Current-page semantics, focus and dismissible navigation reference; reuse prior assessment inspection. Simple navigation disclosures suffice; do not add the full NavigationMenu dependency or hover-delay state machinery. | [c03e2f4, 2026-10-12](https://github.com/radix-ui/primitives/commit/c03e2f4b7be405c8762d2c4e710188c6a96d6193), navigation-menu. |

Maintenance observations are file-specific evidence, not a dependency/security audit. Local synthetic browser evidence uses the real shell/components/styles with mocked account, routing, actions and platform hints; it does not establish live-account, hosted, native PDF compatibility or physical installed-PWA acceptance. Owner manual acceptance remains pending.

Adviser compact-navbar refinement (owner reference images, 2026-12-02): use Dashboard, Groups, Submissions, Tracker, Evaluation, Reports and Repository as concise visible labels for the existing authorized destinations. Keep Messages and Announcements as persistent 44px icon links after a divider, with full accessible names, native title tooltips, current-route state and the shared message unread count. Use a distinct announcement megaphone so it is distinguishable from notification alerts. Show three text destinations below 1200px, five below 1400px and all seven on wider screens, with More only when destinations overflow. Co-Adviser receives only its existing supplied links. Admin, mobile navigation, profile links, theme/notification controls and unsaved-draft guards retain their behavior.

GitHub-first comparison reuses [Tabler Navbar composition](https://github.com/tabler/tabler/blob/dev/shared/components/navbar/Navbar.astro) for separate primary/utility groups and [Mantine ActionIcon styles](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/ActionIcon/ActionIcon.module.css) for consistent square icon targets and hover states. Both MIT licenses were verified above; no source copied or dependency added. Mantine file activity: [da9f8c1, 2026-11-11](https://github.com/mantinedev/mantine/commit/da9f8c19468be9b9cf5520da42d0d7135e22b6ff). Focused synthetic browser checks cover responsive fit, accessible icon names, unread/current states, More hover/keyboard behavior and preserved draft/role boundaries; live-account/owner acceptance remains NOT TESTED.

Admin adoption of the compact navbar (owner reference images, 2026-12-02): reuse the Adviser spacing, divider, icon controls and 3/5/7 destination breakpoints. Show Dashboard, Users, Groups, Publications, Reports, Activity Logs and Repository; Publications retains the existing Repository Management destination and accessible name. Announcements uses the same megaphone icon beside theme/notifications/account. Admin has no Messages destination, so no message control is introduced. Preserve all existing page links, More hover/keyboard behavior and profile Settings/System Guide/Logout ordering. Reuse the inspected Tabler/Mantine references above without new dependencies. Synthetic responsive/role checks are separate from live-account/owner acceptance, which remains NOT TESTED.

### Main Adviser overview arrangement (owner screenshot direction, 2026-12-02)

Use the released desktop workspace on the Main Adviser overview only: retain four workload metrics, pair institutional progress with the announcement from 1280px, and use a three-column operational grid from 1440px. Groups spans the two rows beside reviews/verification and the report/assistant entry cards, avoiding a full-width groups list and unused space beneath shorter queues. When no announcement exists, progress occupies the full row. Narrow layouts stack in source reading order. Keep all existing data, counts, empty/error/unconfigured states, destinations, theme tokens and service authorization; Admin, Student, Panel, Co-Adviser and dedicated pages are outside this refinement.

GitHub-first comparison: [Tabler dashboard composition](https://github.com/tabler/tabler/blob/dev/shared/components/HomepageContent.astro) and [page styles](https://github.com/tabler/tabler/blob/dev/core/scss/layout/_page.scss) inform the mixed card spans and compact section rhythm; [Mantine responsive Grid demo](https://github.com/mantinedev/mantine/blob/master/packages/@docs/demos/src/demos/core/Grid/Grid.demo.responsive.tsx) informs progressive column counts, implemented with local CSS Grid. Both repositories have MIT licenses linked above; no source was copied and no dependency added. Relevant file activity: [Tabler e1c3e58, 2026-12-01](https://github.com/tabler/tabler/commit/e1c3e58f10283ef141046ba113c51b4e29f782cd); [Mantine 97eb4d4, 2024-04-26](https://github.com/mantinedev/mantine/commit/97eb4d41a7032e9c1bbd524d404e34b51b01926e) for the stable responsive demo. Synthetic service-backed browser rendering is separate from live-account/owner acceptance, which remains pending.

### Adviser version history and workflow-card removal (owner direction, 2026-12-02)

Review Submissions uses a full-width 44px-minimum Version History disclosure with a history count, trailing state chevron, heading/button/region association and visibly bounded earlier-version list. Preserve single-open behavior, Enter/Space, collapsed-content hiding, latest-first history, filter-match previews, counts and existing review links. Align version/status/date with a compact view action and stack metadata naturally on narrow screens. No review permissions, decisions, PDF lifecycle or stored history change.

GitHub-first references: [Radix Accordion heading/trigger source](https://github.com/radix-ui/primitives/blob/main/packages/react/accordion/src/accordion.tsx) for accessible structure; [Mantine Accordion styles](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/Accordion/Accordion.module.css) for full-width controls, chevron alignment and a contained panel. Both repositories' MIT licenses were verified in the desktop-navigation research above; use local components/tokens without copying code or adding libraries. The Adviser workflow-assistance card, its Adviser-specific questions/consent/results UI branch and exclusive CSS are removed. Retain Admin report assistance and shared consent/evaluation components, existing server contracts and the separate manuscript-review assistant. Local synthetic browser/source checks do not establish live-account or hosted acceptance.

File-specific maintenance evidence for the accordion references: [Radix 6d5838b, 2026-10-12](https://github.com/radix-ui/primitives/commit/6d5838b754ced22597b874aea58e4c28592abbeb) and [Mantine da9f8c1, 2026-11-11](https://github.com/mantinedev/mantine/commit/da9f8c19468be9b9cf5520da42d0d7135e22b6ff). This is maintenance evidence, not a dependency/security audit.

### Admin overview arrangement (owner screenshot direction, 2026-12-02)

Release the Admin overview's 1360px cap under the desktop navbar. From 1280px, pair the greeting and latest announcement, followed by four compact metrics. From 1440px, place Student strand distribution, paper status and recent activity in one row, with Account Breakdown spanning two columns beside report assistance below. Intermediate widths retain two charts above activity/account cards; narrow screens stack in source order. No announcement leaves no reserved column. Keep all existing counts, current-snapshot definitions, archived/inactive caveats, activity timestamps/timezone, links, empty/error states and server authorization. Change only the overview's strand chart to horizontal bars and bound its status donut locally; reports and other roles retain their presentation.

GitHub-first comparison: [Tabler dashboard composition](https://github.com/tabler/tabler/blob/dev/shared/components/HomepageContent.astro) informs mixed card spans and side-by-side analytics/activity; [Mantine responsive Grid demo](https://github.com/mantinedev/mantine/blob/master/packages/@docs/demos/src/demos/core/Grid/Grid.demo.responsive.tsx) informs progressive column counts, implemented through local CSS Grid. Both MIT licenses and file-specific maintenance were verified in the overview research above; no source copied, library installed or backend change made. Focused synthetic browser checks cover 1920/1440/1280/1024/768/390px, Light/Dark rendering, preserved destinations/counts and missing/empty/error states. At 1920px, the synthetic main changed from 1360×1587 to 1886×964px. These are isolated fixture measurements; live-account/owner and physical-device acceptance remain NOT TESTED.

### Main Adviser conversation pane (owner screenshot direction, 2026-12-02)

At tablet/desktop widths, align full-page message history with the conversation header and composer gutters instead of centering the entire history in a 56rem column. Bound individual bubble width for readability, compact the conversation sidebar/header, and retain independently scrolling history and group lists with the composer visible. Scope this refinement to Main Adviser full-page messaging; preserve narrow-screen switching, Student messaging, floating chat, drafts, unread acknowledgement and send behavior.

GitHub-first comparison: [Tabler chat composition](https://github.com/tabler/tabler/blob/dev/preview/pages/chat.astro) and [chat styles](https://github.com/tabler/tabler/blob/dev/core/scss/ui/_chat.scss) inform pane-aligned bubbles and separate header/body/composer regions; [Mantine ScrollArea styles](https://github.com/mantinedev/mantine/blob/master/packages/@mantine/core/src/components/ScrollArea/ScrollArea.module.css) inform bounded native scrolling. Both repositories' MIT licenses were verified above; no code copied or dependency added. File-specific maintenance: [Tabler 0d39308, 2026-09-18](https://github.com/tabler/tabler/commit/0d39308ac26c19955800dbd8612d83f06a195df0) and [Mantine 1662d7f, 2026-10-17](https://github.com/mantinedev/mantine/commit/1662d7f6f3bf505c7043d23d3903d8022c93b180). Synthetic browser checks cover 1920/1280/768/390px layouts, independent scrolling, draft preservation, Jump to latest and read-only presentation. Live-account and physical-device acceptance remain NOT TESTED.

### Next UI checkpoint and deferred acceptance

Next implementation checkpoint: **UI-06F - Admin dashboard and dedicated-page visual refinement only**, separately authorized. Follow [the Option C dependency order](docs/THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md#revised-execution-order---option-c-admin-only-2026-12-01): Tracker implementation/Preview acceptance precedes UI-06D. Panel-specific visuals are deferred for lack of an owner acceptance user; existing routes, permissions and functionality remain. UI-08 retains NOT TESTED mobile browser layout/drawer, installed mobile PWA navigation, keyboard/tooltips/focus and notifications/theme dropdown/representative dialogs. Other-role UI-07 work and the approved Research Tracker specification remain preserved. The compact-button reference above is an owner direction for future authorized refinements, not evidence that every existing button was restyled or tested.
