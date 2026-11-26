# WP2-B3.1 ? floating launcher and independent panel refinement

November 25, 2026. **PASS for local implementation and synthetic verification; owner acceptance PENDING.** Branch feature/development, HEAD d906dea8228cbc3267859d7864400463519dec7a, three ahead / zero behind, empty index. No commit, push, deployment, database operations or migration changes.

## Evidence correction and scope

The owner clarified that the earlier B3.1/B3.2 PASS statements were proposed requirements, not completed acceptance. They must not be reused as test evidence. Actual incoming B3 acceptance: six owner-reported PASS, one FAIL for launcher positioning/responsive usability, one PENDING for simultaneous panels. This implementation addresses B3.1 only; persistent unread notifications remain unimplemented and separately authorized work.

## Cause and correction

Messages previously used a fixed 4.75rem right offset irrespective of AI availability, plus a separate mobile bottom offset. AI used its own corner offsets and an additional mobile-navigation adjustment. Consequently the lone Messages launcher reserved empty AI space and mobile placement diverged. The coordinator stored a single active panel, explicitly excluding coexistence. No platform-mode reset or backend defect is implicated.

A shared body-mounted portal dock now owns positioning, escaping dashboard containing blocks and clipping. Existing buttons retain their theme and appearance. Only available launchers register: Messages sits above AI, with a 10px gap, or alone at the corner. Margins are 24px desktop / 16px mobile plus safe areas; existing mobile bottom navigation retains 72px clearance. The dedicated Messages route removes its redundant shortcut. Hydration waits for the dock before showing coordinated launchers.

Independent open states retain a foreground choice. At 850px and wider (370px Messages + 416px AI + 16px gap + two 24px margins), both panels may remain visible; AI stays right, Messages sits immediately left. Safe-area constraints further bound Messages width. A single open panel returns right. Narrow windows show only the foreground panel; switching or resizing preserves both feature hosts, AI results/pending requests and messaging drafts/selection. Closing one panel does not reset the other.

Coordinated panels use nonmodal Radix presentation so launchers and dashboard navigation remain reachable. Outside interaction does not dismiss a panel; existing Close/Escape behavior remains. Focus restoration is suppressed when handing foreground to the other panel. The existing AI drag/resize/reset-position affordances are disabled only inside this coordinated dock to preserve deterministic non-overlap; its standalone host retains previous behavior. No new draggable/resizable behavior was introduced. AI services, eligibility and authorization are unchanged.

Messages activity follows actual foreground visibility. Wide visible Messages continues its existing five-second synchronization; narrow minimized Messages pauses and restores with a refresh. The same single client, safe send recovery, permission-denial handling and logout/session cleanup remain unchanged. No unread polling was added. VisualViewport keyboard sizing and safe-area CSS are reused for the dock and panels.

## Exact B3.1 files

Modified existing pending files:

- components/dashboard/floating-panels.tsx
- components/dashboard/messaging/messaging-provider.tsx
- components/dashboard/messaging/messaging-shortcut.tsx
- components/dashboard/messaging/messaging.module.css
- components/dashboard/adviser-research-assistant.tsx
- tests/wp2b3-messaging.browser.cjs

Additional modified tracked file:

- components/dashboard/adviser-research-assistant.module.css

Added:

- components/dashboard/floating-panels.module.css
- docs/WP2_B3_1_FLOATING_PANEL_REFINEMENT.md

## Verification actually executed

- Existing focused client tests: **7/7 PASS** (node --import tsx --test tests/wp2b3-messaging.unit.cjs).
- Extended existing bounded synthetic Chromium fixture: **PASS** (node tests/wp2b3-messaging.browser.cjs). Real components, mocked server actions/auth/navigation; no database or provider requests. Bounding boxes verify single/dual launcher alignment, corner margins, desktop panel gap/in-viewport placement, transformed dashboard ancestor isolation, and 849/850px switching. Covers Main/Co-Adviser availability variations, Student placement, AI-only fixture placement, independent close/reopen, preserved drafts, pending synthetic AI request/result with no second analysis request, active/minimized/hidden polling, quick/full handoff, existing sidebar compaction/restore, simulated keyboard viewport and simulated standalone mobile navigation clearance, light/dark and no horizontal overflow. Earlier fixture failures were corrected (collapsed Demo guide and fail-closed eligibility recovery); the final run passed with no browser errors. Initial sandbox esbuild access failure was retried outside the sandbox using the same synthetic fixture.
- Current-source TypeScript: **478 files, zero diagnostics**; ignored test-result application copies excluded.
- Targeted ESLint: **PASS** for changed TSX and browser test.
- Tracked and added-file whitespace checks: **PASS**.
- No B1/B2 PostgreSQL suites, broad regressions, production build, actual authenticated Next.js workflows or physical installed-PWA tests were repeated. Prior B3 build is historical evidence, not a new B3.1 build result.

Representative ignored screenshots under test-results/wp2b31/: desktop-both-panels.png; mobile-ai-foreground.png; mobile-messages-foreground.png; mobile-keyboard-simulated.png; student-single-launcher.png; student-mobile-pwa-simulated.png. Desktop, foreground switching, keyboard and single-launcher screenshots were visually inspected. Screenshots contain synthetic fixture data only and are not commit candidates.

## Preservation and handoff

Entry: **82 pending paths (15 modified, 67 untracked)**. Final: **85 (16 modified, 69 untracked)**; index empty. All 76 incoming paths outside the six explicitly edited incoming files retain identical hashes, including B1/B2 backend/migration files, external-skill work and protected documents. The previously clean AI CSS and two new files explain the three extra pending paths.

Protected SHA-256 values, identical before/after:

- MASTER_CONTEXT_UPDATED.md: 4C01A6226CED44037DAE6E3712FE4C180F950D7E0381D9A450C946C2EF0BE44A
- SOURCE_OF_TRUTH_UPDATED.md: AD10B5E6CF125A81E58751AF0FE0AAD7DD436829ED817B41B5CBF5657EB4105E
- THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md: D830D51890ED8BEC6BE8170792E08D9813D6C2C0370E1ABF04BCF5D289A2EAC8

Owner acceptance is still required for authenticated Main/Co-Adviser and Student web/installed-PWA launcher placement, simultaneous desktop panels, narrow foreground switching, and physical keyboard/safe-area behavior. Synthetic standalone detection is not actual installation evidence. Prior messaging limitations in B2/B3 remain. Ready for owner review and a separately authorized B3.2A checkpoint; no unread implementation or WP3 work began.
