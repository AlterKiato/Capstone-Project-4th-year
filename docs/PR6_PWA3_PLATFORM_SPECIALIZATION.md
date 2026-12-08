# PR6-PWA.3 platform specialization

2026-12-08 (Asia/Manila). Owner-reported acceptance: 16/16 PASS; local implementation accepted. PR6-PWA.1/2 responsive refinements preserved. No release or database operations authorized/performed.

## Implemented availability

The same presentation policy applies to mobile browsers and installed mobile PWAs. All existing authorized destinations and operations remain available on detected desktops, including installed desktop PWAs. Student has no new restrictions. Existing server authority projections and service/action checks remain unchanged.

| Role | Mobile available | Desktop tools |
| --- | --- | --- |
| Student | Every existing authorized feature | No new restriction |
| MRA / RA | `/dashboard/adviser`, `/groups`, `/submissions` listing, `/tracker` overview and authorized paper progress (all under `/dashboard/adviser`); `/messages`, `/notifications`; shared repository browsing/detail, announcements, settings, guide | `/dashboard/adviser/evaluation-criteria`, `/reports`; submission detail review and embedded Academic Completion; Tracker queue/templates; group creation, membership/leadership/permission management, assignment, rename, project restoration; milestone mutation/configuration |
| Admin | `/dashboard/admin`, `/dashboard/admin/notifications`; shared repository browsing/detail, announcements, settings, guide | `/dashboard/admin/users`, `/groups`, `/repository`, `/reports` (including report interpretation), `/activity-logs` |

Paths in the Admin desktop column share `/dashboard/admin`. MRA/RA distinctions still come from existing server authority. No new route or feature was created. Academic Completion is embedded in submission review, not a separate route.

The existing AI Assistant is submission-scoped. Mobile listing entries expose an AI Assistant link to the authorized submission context; that context displays the prescribed desktop fallback while retaining the existing assistant launcher and eligibility checks. The review, PDF, revision tools and Academic Completion do not mount there on mobile. Messaging remains available. Restricted dashboard shortcuts and notification destinations use the shared policy; current notification mappings themselves point only to permitted destinations.

Mixed pages preserve group directory information and paper progress while omitting advanced controls. Direct restricted routes/query views display the themed prescribed fallback in place. No redirects/history replacement were added. Server/initial hydration snapshots conservatively omit advanced controls, then detected desktops receive them.

## Detection limits

Reuses `lib/pwa/platform.ts` unchanged: Android/iOS user-agent hints, Macintosh with more than one touch point treated as iPad, Windows/Mac/X11/Linux treated as desktop. No viewport or DevTools-width classification. Spoofed/reduced user agents, touch-capable Macs and unusual browsers can be misclassified. Unknown platforms conservatively receive the simplified feature set for Adviser/Admin. This is usability only, never authorization. Display mode does not change feature availability.

## Changed implementation files

- `lib/pwa/feature-availability.ts`
- `components/dashboard/platform-availability.tsx`
- `components/dashboard/dashboard-shell.tsx` (preserves accepted header additions)
- `components/dashboard/adviser-groups.tsx`
- `components/dashboard/research-adviser-controls.tsx`
- `components/dashboard/adviser-submissions.tsx`
- `components/dashboard/research-tracker.tsx`
- `components/dashboard/research-progress.tsx`
- `components/dashboard/admin-overview.tsx`
- `components/dashboard/notification-list.tsx`
- `components/dashboard/notification-bell.tsx`
- `app/dashboard/adviser/page.tsx`
- `app/dashboard/adviser/submissions/[submissionId]/page.tsx`
- `tests/platform-availability.unit.cjs`

Documentation: this report and an additive `docs/CURRENT.md` checkpoint. Other pre-existing modifications and `.vercelignore` are preserved; index remains untouched.

## Actual verification

- TypeScript: `node node_modules/typescript/bin/tsc --noEmit --incremental false` PASS (exit 0).
- Affected application ESLint PASS; new CommonJS test ESLint PASS after matching the repository's test-runner import exemption.
- `node --require tsx/cjs --test tests/platform-availability.unit.cjs`: 3/3 PASS, zero failures/skips/cancellations. Covers Student exemption, Adviser/Admin allowed/restricted destinations, desktop preservation, unknown hints and existing device detection. Availability is independent of display mode by construction; this is not installed-PWA execution.
- `git diff --check` PASS. Index remains empty. Existing dirty files remain present; no CSS was edited for this assignment.
- Source inspection confirms no redirects added, stable server/initial hydration snapshots, and existing authorization unchanged. Actual browser hydration, Back/Forward, rendering and authenticated workflow behavior: NOT TESTED.
- No database, migration, hosted or previously accepted regression suite was repeated.

## Accepted owner scope

- Student mobile browser/PWA: all previously authorized features remain usable.
- MRA and RA: approved navigation, group details, submission listing, progress and Messages; preserve differing authority.
- Admin: oversight dashboard and permitted shared destinations; management shortcuts absent.
- Group management/rename/assignment/restoration absent on mobile; Tracker information retained without mutation, verification or templates.
- Direct restricted URLs, queue/templates query links, dashboard shortcuts and notifications; exact fallback and Return to Dashboard.
- Eligible mobile submission Assistant available with review/revisions/Academic Completion absent.
- Desktop browser/PWA, including narrow desktop windows: full authorized operations restored.
- Browser Back/Forward, no loops, no restricted-workspace flash or hydration console errors; Light/Dark and physical-device rendering.

The owner subsequently accepted PR6-PWA.3 at 16/16 PASS (PR6-C assignment, December 8). PR6-PWA.1 and PR6-PWA.2 are also owner-accepted; hosted core 12/12 PASS and Desktop PWA PASS are reused owner evidence. This does not convert the offline checks into automated browser/device evidence.

## PR6-C consolidation and release handoff

The accepted source delta is consolidated with `.vercelignore` and relevant documentation; only trailing blank lines in the new policy file were normalized for staged whitespace checks. Consolidated TypeScript, affected ESLint and diff checks PASS. A non-deploying Vercel Preview dry run validates 808 input files / 8,391,750 bytes with environment, credential and generated/test/documentation artifacts excluded. The prior 3/3 policy tests are reused. PR6-PWA.1/2 additionally affect `components/brand-identity.module.css` and dashboard styles `admin-overview`, `adviser-groups`, `adviser-overview`, `dashboard-header`, `dashboard-shell`, `floating-panels`, `student-research-notes`, `student-task-board`, `student-ui` (all `.module.css`). `AGENTS.md` is excluded. UI/UX freeze resumes. No new implementation, dependencies, database operations or configuration changes.

Deployment uses the existing guarded playbook: verify effective Production branch `main`, push the pinned consolidation normally to `feature/development`, then inspect the Git-triggered deployment for Preview/Ready/exact SHA. Do not create a duplicate CLI deployment or permit Production. Current metadata and completed publication results must be distinguished from accepted owner runtime evidence. CURRENT owns the pre-publication checkpoint; the release handoff supplies the actual resulting SHA/URL/build outcome.

Short hosted delta acceptance, after Ready (owner-led; no repeated comprehensive suite):

1. On the new protected Preview, check one Student mobile destination and the accepted shared header/Notes or Tasks layout.
2. Check one MRA/RA permitted destination, one restricted review/Tracker route fallback, and eligible Assistant/Messages; verify narrow desktop still exposes full tools.
3. Check Admin oversight navigation and one direct management-route fallback on mobile; use Back/Forward once and confirm theme/layout and no hydration error.

Keep the accepted 16/16, core 12/12 and Desktop PWA results; only report new regressions. PR7 and Production responsibilities remain separate. Stop after Preview publication for owner delta acceptance.
