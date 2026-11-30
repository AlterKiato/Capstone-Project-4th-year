# UI-05C.1 — Academic editorial authentication refinement

Date: 2026-11-30 (Asia/Manila). Status: implementation and desktop visual review complete (OWNER-REPORTED, submitted screenshots); authorized for local commit finalization. Original execution evidence/statistics remain historical; the finalization record below owns the latest refinements and validation limits.

## Entry baseline and scope

- Branch / HEAD: `feature/development`, `5487109a56c5eabeddcc8f9a3cde18a790fa6a11`, unchanged at completion. Recorded divergence: 3 ahead / 0 behind; no fetch/push.
- Entry index empty. Six existing UI-05C paths were pending (five modified tracked files and its untracked report). Saved their byte hashes and pre-refinement snapshots under ignored `test-results/ui05c1/` before editing.
- Owner selected C: minimal academic editorial panel, local decorative photography and compact centered forms. This explicitly expands the prior CSS-only/layout-preserving scope for targeted presentation markup and sizing. The [UI-05C report](UI_05C_AUTH_VISUAL_REPORT.md) retains its original execution evidence and statistics; it is not rewritten as this refinement's report.
- Read current source, DESIGN, relevant installed Next.js CSS Modules/ordering/static-image guidance and applicable local accessibility/React guidance. Reused the committed Academic Mark, tokens and fonts. No repeated architecture audit, new dependencies or Figma calls.

## Exact files changed by this refinement

| Path | Refinement delta |
| --- | --- |
| `app/(auth)/layout.tsx` | Non-interactive backdrop element, separate foreground wrapper, approved editorial copy and visible photograph attribution; existing branding/home/theme/form-child structure retained. |
| `app/(auth)/auth-layout.module.css` | 45/55 split, editorial headline, isolated/clipped background treatment, panel padding, centered compact main content and responsive/short-viewport rules. Earlier UI-05C controls/feedback/theme styles retained. |
| `app/(auth)/register/register.module.css` | Auth-local custom property sets registration content cap to 520px; preceding current-step styling retained. |
| `public/images/landing/ATTRIBUTION.md` | Additional authentication-background use recorded against the existing library photograph. Original source/license/hash record retained. |
| `docs/CURRENT.md` | Current owner-approved expanded scope and review boundary. |
| `docs/UI_05C1_EDITORIAL_AUTH_REPORT.md` | This new report. |

The previous `components/auth/google-controls.module.css`, `components/auth/register-form.module.css` and `docs/UI_05C_AUTH_VISUAL_REPORT.md` are byte-identical to their UI-05C.1 entry state. They remain pending as earlier authorized work, not new refinement edits.

## Editorial panel

Retained Back to home, the borderless theme trigger/shadowed menu, shared Academic Mark and CASAP Rodriguez Campus identification. Replaced the old generic intro with exactly:

- Eyebrow: `SENIOR HIGH SCHOOL RESEARCH`.
- Headline: `From the first idea to the final manuscript.`
- Description: `A dedicated research workspace for the CASAP academic community.`

The headline uses existing Source Serif 4, `clamp(40px, 3.4vw, 48px)`, weight 400, line-height 1.12, balanced natural wrapping and no forced line breaks. Supporting text remains Manrope. A static 48 × 2px academic-gold line follows the headline. Brand dimensions are unchanged (52px standard auth mark, 44px compact); no feature cards, statistics, testimonial or new promotional claim added.

## Photograph and exact treatment

Reused `/images/landing/library-study.jpg`, the existing 1200 × 1797 Tuyen Vo/Unsplash image. Git object comparison confirms unchanged source bytes; recorded SHA-256 remains `3ffab95c0964f9423e7dd2ec03c80c3c4399ba95237fe7fc854b69151ee5f9e0`. No download, copy, new image asset, provider call or external runtime image dependency.

| Layer/property | Final authored value |
| --- | --- |
| Branding surface | Existing theme `--surface` (Paper/Midnight); foreground and backdrop base match. |
| Image | CSS cover, center 48%, inside a decorative backdrop. |
| Blur | 8px. Image pseudo-element extends 24px beyond its clip box to avoid exposing blurred edges. |
| Saturation / contrast | `saturate(.35) contrast(.75)`. |
| Image opacity | `.16` (16%). |
| Overlay | Separate pseudo-element, `--surface`, opacity `.5` (50%); follows resolved app theme without client code. |
| Net photograph contribution | 8% after the surface overlay, under ordinary alpha compositing. |
| Clipping / stacking | Only `.backdrop` has `overflow: hidden` and inherited panel corners, at z-index 0. `.branding` uses isolation; foreground `.panelContent` is z-index 1. No foreground filter or parent overflow clipping. |
| Interaction/accessibility | Backdrop has `aria-hidden="true"`, `pointer-events: none`, no controls/tab stops. Text and the theme dropdown remain outside its clipped/filter layer. |

Added foreground credit linking Tuyen Vo's existing source page and an explicit illustrative/not-CASAP-facility note. The provenance file records this use alongside the landing use and existing accepted license evidence. When photography is suppressed on compact screens its credit is also hidden; no uncredited displayed photo or implication of a real CASAP facility is introduced.

## Compact forms and responsive behavior

- Desktop columns: `.9fr / 1.1fr` (45% editorial / 55% forms), each with zero grid minimum to allow responsive shrinking. Existing 74rem frame cap and minimum-height expression remain; no fixed height or nested form scroller added.
- Desktop panel padding: `clamp(40px, 4vw, 64px)` on both panels. Form content has no second internal padding layer.
- Login and existing OTP main content: `width: 100%`, maximum **420px**, horizontally centered with auto inline margins.
- Registration main content: maximum **520px**, using a single auth-local sizing property on its existing page class. This avoids changing routes, form markup or relying on stylesheet order/specificity. Actual width shrinks to available panel space.
- Final vertical alignment: safe center for right-panel content at all viewport heights when space permits. Owner-directed follow-up removed the ≤760px form-panel top-alignment override; only the outer shell remains top-aligned at that height. Auto content height and document scrolling allow long registration/errors to expand naturally; no fixed-height form container or form overflow clipping is introduced.
- Existing 850px stacking breakpoint retained: compact brand/home/theme/institution remain; editorial headline, background and photo credit are suppressed, with 24px form-panel padding.
- Existing 480px compact breakpoint retained: 12px outer shell and 16px panel padding. Registration's existing 600px name/password field-stacking rules remain unchanged.
- Existing field order, paired registration arrangement, 44px controls/visibility buttons, helpers/errors, Google button and account links remain unchanged. Frame/main wrappers handle narrowing via `min-width: 0`, `width: 100%` and content wrapping; no horizontal overflow hiding masks defects.

Illustrative source calculations at 16px root font and zero safe-area insets: at 390px viewport, both forms use 332px; at 768px they cap at 420/520px; at the 851px split boundary both shrink to 369.35px; at 1024px registration uses 462.58px; at 1366px and 1920px both reach their 420/520px caps. These are arithmetic estimates, not measured browser boxes.

## Authentication and existing-work preservation

Only shared presentation markup/CSS, photo usage documentation and current status changed. All form components, field names/order/labels, actions, validation, messages/disclosures, password visibility handlers, autocomplete, OTP confirmation/resend/cooldown, Google initiation/linking/callback eligibility, sessions, redirects and role checks are unchanged. Shared BrandIdentity/ThemeSelector code, state, hydration and persistence are unchanged. Earlier UI-05C control/error/progress styling is retained; the Google button treatment is byte-preserved, with the earlier report's provider-branding limitations still applicable.

No nonexistent recovery/reset surface was added. No global tokens, artwork, favicon/PWA assets, landing layout, dashboard, dependency, business/data/authorization code or Research Tracker specification/interface changed.

## Focused validation and limits

| Check | Result and evidence boundary |
| --- | --- |
| CSS parsing/modules | PASS: two refined CSS modules parsed with installed PostCSS and compiled with installed Lightning CSS, including `safe center`, filter/pseudo-layer and scoped sizing rules. |
| Source layer review | PASS: image filter applies only to background pseudo-element; backdrop alone clips; foreground/theme menu is outside it; pointer/keyboard interception excluded in markup/CSS. Actual rendered edges, dropdown placement and interaction NOT TESTED. |
| Source contrast bounds | PASS: 20 calculated foreground/black-or-white-image-extrema pairs across both themes, using 16% image then 50% theme-surface overlay. Heading, muted, action and hover text ≥4.5:1; focus ≥3:1. Worst muted ratios: Light 4.66:1, Dark 7.87:1. This models authored alpha blending over an opaque semantic surface; it is not browser-rendered composite/contrast verification or accessibility conformance. The actual photograph/filter/color pipeline was not measured in a browser. |
| Form sizing/source review | PASS: desktop/stacked/short-viewport rules and widths reviewed, including the 851px boundary; no fixed registration height, nested content clipping or changed control dimensions. Rendered overflow, glyph wrapping, zoom and visual fit NOT TESTED. |
| Focused lint | PASS, exit 0: `node node_modules/eslint/bin/eslint.js "app/(auth)/layout.tsx"`. No other TSX changed. |
| TypeScript | PASS, exit 0: one `node node_modules/typescript/bin/tsc --noEmit --incremental false`, warranted by the presentation markup change. |
| Preservation | PASS: three previously pending UI-05C files outside the authorized refinement delta match saved entry hashes; photograph matches HEAD. Form/auth/state logic has no diff. |
| Whitespace/scope | PASS: `git diff --check` and exact final path/index checks. |
| Browser/owner/device/hosted | NOT TESTED. No browser/server, OTP/provider, database, hosted operation or broad suite/build was run. Owner-led visual acceptance follows; integrated acceptance remains separately scoped. |

Ignored local evidence under `test-results/ui05c1/` contains entry hashes, before snapshots and `source-validation.json`. No screenshots or generated image variants were produced. Source/accessibility/React review retained native navigation, visible focus, decorative-layer hiding and form semantics; no fresh browser accessibility PASS is inferred. Earlier automated browser theme-selector availability remains undiagnosed and was not replayed.

## Original refinement statistics and state

Measured against the saved **pre-refinement working files**, not against HEAD; excludes the earlier UI-05C delta, later centering/link adjustments and documentation finalization:

- `app/(auth)/layout.tsx`: **19 insertions / 12 deletions**.
- `app/(auth)/auth-layout.module.css`: **25 insertions / 9 deletions**.
- `app/(auth)/register/register.module.css`: **1 insertions / 1 deletions**.
- `public/images/landing/ATTRIBUTION.md`: **1 insertions / 0 deletions**.
- `docs/CURRENT.md`: **3 insertions / 3 deletions**.
- New `docs/UI_05C1_EDITORIAL_AUTH_REPORT.md`: **102 insertions**.
- Total refinement: **6 files, 151 insertions / 25 deletions**.

Original combined working tree: **seven modified tracked files and two untracked reports (nine paths)**, including all six UI-05C entry paths. Index was empty; branch/HEAD unchanged; recorded divergence remained 3 ahead / 0 behind. That implementation stage performed no commit/push, deployment, database/migration, provider activation, Figma call, new dependency or automatic next phase. Finalization of the same nine paths is separately authorized below.

Desktop visual review and subsequent refinements are recorded below. Actual mobile behavior, keyboard operation, rendered composite contrast and registration/error scrolling remain unverified by browser/device testing. No pixel-perfect, provider-branding or full accessibility certification is claimed.

## Desktop review and local finalization — 2026-11-30

The owner submitted desktop authentication screenshots in this conversation showing the editorial panel, Academic Mark, library treatment, login/Google controls and account-navigation/credit links. They requested vertical centering of the right panel and removal of the pictured link underlines. The current finalization assignment confirms implementation, focused validation and desktop visual review are complete. Record this as **OWNER-REPORTED desktop visual review, informed by submitted screenshots**; it is not an automated browser run, measured contrast result, complete registration/OTP flow acceptance or proof of a particular viewport/zoom. No screenshot files were copied or invented in the repository.

Final owner-directed presentation changes in `app/(auth)/auth-layout.module.css`:

- Removed the short-height `.formPanel { align-items: start; }` override. Right-panel `align-items: safe center` is now retained at all heights, while the shell can start at the document top on short viewports.
- Back to home, the Tuyen Vo photo-credit link and Sign in/Create an account account-switch links have no resting/hover underline. Existing semantic action/hover colors, labels and native link destinations remain unchanged.

Final source review confirms auto-height form/main/frame flow, minimum frame height only, no form `overflow: hidden`, no fixed form height and no nested form scroller. Only the decorative photo clips. Thus long forms retain natural document-scrolling architecture; actual keyboard/scroll/zoom behavior is **NOT TESTED**. Links remain identifiable through labeled navigation/credit/account-switch context and semantic color; global 3px `:focus-visible` outline, Google focus outline, touch targets and native link semantics are untouched. This is source evidence, not a keyboard accessibility PASS.

Finalization entry verified: `feature/development`, parent `5487109a56c5eabeddcc8f9a3cde18a790fa6a11`, empty index, exactly these nine reviewed paths, 3 ahead / 0 behind recorded upstream:

1. `app/(auth)/auth-layout.module.css`
2. `app/(auth)/layout.tsx`
3. `app/(auth)/register/register.module.css`
4. `components/auth/google-controls.module.css`
5. `components/auth/register-form.module.css`
6. `docs/CURRENT.md`
7. `docs/UI_05C_AUTH_VISUAL_REPORT.md`
8. `docs/UI_05C1_EDITORIAL_AUTH_REPORT.md`
9. `public/images/landing/ATTRIBUTION.md`

No authentication/authorization/validation/database/business logic, form action/state, OTP/Google/session/redirect behavior, global palette, image bytes, landing/dashboard, dependency or Research Tracker change. Prior CSS/lint/one TypeScript and arithmetic evidence is reused; no repeated application tests/builds or browser cycle. Final lightweight diff/scope/focus review and `git diff --check` precede exact-path staging.

Authorized local commit: `feat(ui): refine authentication with academic editorial layout`. Resulting SHA, parent, exact combined statistics, clean-tree status and recorded divergence are verified/reported after commit; no self-referential SHA is invented in this document. Mobile, live keyboard/focus/scroll, rendered contrast over the actual photo composite, theme persistence, device/provider and hosted regression remain **NOT TESTED**; the prior automated browser availability blocker and provider-branding limits remain unresolved. No push, deployment, database/Figma operation, additional redesign or automatic next phase.
