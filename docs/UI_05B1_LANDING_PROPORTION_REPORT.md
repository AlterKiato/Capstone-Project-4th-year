# UI-05B.1 — Landing page proportional refinement

Date: 2026-11-30 (Asia/Manila). Status: proportional refinement and subsequent styling refinements visually accepted (OWNER-REPORTED), included in authorized UI-05A/B local finalization. Original delta measurements below are historical; the acceptance addendum owns the later status.

## Scope and baseline

Entry/final branch: `feature/development`. Entry/final HEAD: `c12e23495a87508f6935ef74b5d29e9620773919`. Entry index empty; existing UI-05A/B work comprised 16 modified tracked paths and 7 new untracked paths. The [UI-05A/B report](UI_05AB_ACADEMIC_MARK_LANDING_REPORT.md) remains the original implementation record; its statistics are historical, not this refinement's delta.

The owner reported visually inspecting that composition in both themes and requested dimensional refinement. Reused the selected B — Academic Overhaul Light/Dark exports; their SHA-256 values still match the inspected references recorded in the original report. No Figma calls, new assets or architecture audit. Read current source dimensions, DESIGN, applicable UI guidance and installed Next.js CSS guidance before editing.

Exact files changed in this refinement:

- `app/page.module.css`: all application changes, limited to landing-specific dimensions, typography and spacing.
- `docs/CURRENT.md`: current refinement checkpoint and owner review action.
- `docs/UI_05B1_LANDING_PROPORTION_REPORT.md`: this new delta report.

## Before and after

Values below assume the default 16px root font. Responsive source arithmetic is not measured browser geometry.

| Property | Previous UI-05A/B | UI-05B.1 |
| --- | --- | --- |
| Container | 1440px outer cap with internal `clamp(16px, 5.8vw, 84px)` gutters; maximum usable width 1272px | 1280px usable cap, centered, with no internal horizontal padding; width deducts two responsive gutters once |
| Horizontal gutters | Fluid 16–84px | 20px mobile; 32px from 640px; 48px from 1101px; larger symmetric margin once centered at the cap |
| Desktop header vertical padding | `clamp(24px, 3vw, 48px)` each side | 20px each side; compact breakpoint retains 16px |
| Landing mark | 64px desktop / 48px narrow mobile | 44px desktop/tablet / 40px narrow mobile |
| Landing wordmark | 26px desktop / 22px narrow mobile | 24px desktop/tablet / 22px narrow mobile |
| Brand subtitle | 10px desktop / 9px narrow mobile | 11px at all landing widths; shared subtitle spacing retained |
| Desktop header height | Approximately 146px at 1366px and 161px at 1920px | Approximately 92px in the one-row desktop arrangement; intrinsic height, not a clipping constraint |
| Navigation / primary controls | 14px navigation, 13px narrow; primary minimum 48px, navigation/theme minimum 44px | Unchanged |
| Hero columns | Equal columns | 1.1:1 copy/photo ratio; same split composition |
| Hero desktop column gap | `clamp(32px, 6vw, 96px)` | `clamp(48px, 4vw, 64px)`; tablet/mobile retain 32px |
| Hero vertical padding | `clamp(48px, 4.5vw, 72px)`; mobile 40px | `clamp(32px, 3.5vw, 48px)`; mobile 32px |
| Hero heading | `clamp(52px, 5.5vw, 84px)`; mobile `clamp(52px, 9vw, 72px)` | `clamp(44px, 4.75vw, 72px)`; mobile `clamp(40px, 8.5vw, 56px)` |
| Heading weight / line height | 400 / 1.15 | 400 / 1.12; Source Serif 4 and natural wrapping retained |
| Heading measure | 12ch desktop / 16ch stacked | Unchanged; no forced line break |
| Hero description | `clamp(17px, 1.5vw, 22px)` | `clamp(18px, 1.4vw, 20px)` |
| Eyebrow → heading | 24px general, 20px community | 16px |
| Heading → description | 32px; narrow mobile 24px | 20px throughout |
| Description → actions / actions → note | 28px / 20px | 24px / 12px |
| Editorial section headings | `clamp(32px, 3.2vw, 48px)` | `clamp(30px, 3vw, 44px)` |
| Journey vertical padding | Fluid 40–64px top / 48–80px bottom | 64px desktop, 48px tablet, 32px stacked/mobile per side |
| Community vertical padding | Fluid 48–72px; mobile 40px | Same 64/48/32px section rhythm |
| Journey columns / top gap | 40px / 48px | 32px / 32px; mobile row layout retained |
| Journey number / following gap | 40px / 16px desktop | 32px / 12px; mobile retains 32px / 8px |
| Journey titles | 24–30px | 22–26px |
| Role labels / list spacing | 20px labels, 20px row gap, 28px top gap | 18px labels, 16px row gap, 24px top gap |
| Repository note top margin | 24px | 20px |
| Affiliation inset / following space | 24–48px / 32px | 24–40px / 24px; paragraph top margin 20px → 16px |
| Footer padding | 16px top / at least 32px bottom | 16px top / at least 24px bottom; safe-area bottom retained |

## Container and responsive behavior

The existing `.page` is the single usable content container. Header, hero, section dividers, community, affiliation and footer inherit its shared edges; no nested container or second gutter was added. The affiliation panel retains its intentional inner content inset. Safe-area left/right insets can increase the symmetric minimum gutter while keeping the page centered.

| Target width | Previous usable width | Refined usable width / side margin | Hero heading before → after | Refined photo width / gap |
| --- | --- | --- | --- | --- |
| 390px | 344.76px | 350px / 20px | 52px → 40px | 350px stacked / 32px vertical gap |
| 768px | 678.91px | 704px / 32px | 52px → 44px | 320px / 32px |
| 1366px | 1207.54px | 1270px / 48px | 75.13px → 64.89px | 578.74px / 54.64px |
| 1920px | 1272px | 1280px / 320px | 84px → 72px | 579.05px / 64px |

These are calculations from authored rules at zero safe-area inset, not browser measurements. At laptop/desktop sizes, section headings calculate to 40.98/44px, descriptions to 19.12/20px, and journey/community padding is 64px per side.

Existing layout switches are retained: section navigation moves to a second row through 1100px; hero/community stack and journey becomes rows through 760px; account/theme controls get their separate row through 480px. The new 640px and 1101px minimum-width rules only choose horizontal gutters. `minmax(0, ...)`, wrapping and intrinsic heights remain; no fixed header height, forced title break, clipping or overflow suppression was introduced. Hero photo ratios remain 1.28 desktop / 1.4 stacked; community remains 1.7.

## Composition and preservation

Header → split hero → three research steps → academic community → CASAP affiliation → footer remains unchanged. All text, typography families, photography, image positioning, captions, attribution, links and section IDs are unchanged. No FAQ was present or removed. Only CSS dimensions changed; all semantic color, background, border, hover/focus and reduced-motion rules remain intact. Gold step numbers still use 32px large text.

Landing `.brand` sets existing shared component sizing variables locally. The shared brand component/styles, authentication and dashboard sizes are byte-for-byte unchanged from entry, as are Academic Mark artwork, favicon/PWA assets, icon generator, manifest, theme mechanisms and application logic. Existing UI-05A/B changes remain preserved.

## Focused validation and limits

- PASS: installed PostCSS parsed the stylesheet and installed Lightning CSS compiled it as CSS Modules (29 exported classes).
- PASS: AST declaration comparison identified 45 dimensional/typographic declaration changes only; no color, interaction, image-treatment or content change.
- PASS: SHA-256 preservation check for all 21 other existing UI-05A/B paths, excluding this intentionally updated current-state record. Their bytes match the entry snapshot, including the prior report and every asset/shared component.
- PASS: responsive source review and arithmetic for the four requested widths. Control minima, natural heading measures, wrapping, grid minimums and consistent container edges reviewed.
- PASS: `git diff --check`, plus report whitespace checks and final exact-path/index checks.
- Lint NOT RUN: CSS-only application change; existing ESLint has no relevant CSS rules. PostCSS/Lightning CSS provide the applicable validation.
- TypeScript, browser automation, broad tests and production build NOT RUN, as scoped. No server or external service was operated.
- Owner visual comparison of this refinement remains NOT TESTED. The earlier UI-05A/B automated theme-selector blocker was not investigated or retested. The owner's preceding both-theme inspection is owner-reported context, not proof of final proportions or functional acceptance.

Remaining limits: actual font wrapping, rendered header height, browser overflow/zoom behavior, theme appearance and visual balance require the owner's running-app comparison. No pixel-perfect or accessibility-conformance claim. Source review found no new overflow constraint, but does not prove rendered behavior.

## Refinement-specific diff and final Git state

Measured against the exact pre-refinement working files, not HEAD:

- `app/page.module.css`: **29 insertions / 27 deletions**.
- `docs/CURRENT.md`: **2 insertions / 1 deletions**.
- New report: **97 insertions**.
- Total refinement: **3 files, 128 insertions / 28 deletions**. No binary asset changes in this refinement.

Ignored preservation/evidence files in `test-results/ui05b1/` contain entry hashes, the two before snapshots and `validation.json`. They are not application or staged files.

Original refinement-end working tree: **16 modified tracked files and 8 new untracked files (24 paths)**, retaining all 23 UI-05A/B entry paths plus this report. Index was empty; branch and HEAD unchanged. No commit, push, hosted operation, dependency, asset, database or Research Tracker work occurred in that refinement. Those statistics exclude later styling and documentation finalization.

## Owner acceptance addendum — 2026-11-30

The owner explicitly confirmed implementation and visual acceptance are complete in the Local Commit Finalization assignment, covering these proportions and the later borderless landing theme trigger, borderless/shadowed theme dropdown and requested link underline adjustments. Record this as **OWNER-REPORTED visual acceptance**, superseding the pending-review status above without converting previous NOT TESTED checks to automated PASS.

The later changes remain scoped to landing CSS; typography/content/photographs, shared theme behavior, authentication and dashboard workflows are preserved. Source review confirms descriptive native links and navigation/CTA context remain; global keyboard focus outlines and the contrasting affiliation focus outline are unchanged. Full browser/keyboard/contrast/device testing and the previous automated browser blocker remain unverified. No tests/builds or visual redesign were repeated for finalization.

The [UI-05A/B finalization record](UI_05AB_ACADEMIC_MARK_LANDING_REPORT.md#10-owner-acceptance-and-local-finalization--2026-11-30) owns the combined accepted scope, parent and exact local commit message. Final SHA/statistics and clean-tree state are verified after commit and reported to the owner. No push or next phase is authorized.
