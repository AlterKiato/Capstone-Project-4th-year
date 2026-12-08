# PD1.1 - lightweight automatic page refresh

Updated: 2026-12-08 (Asia/Manila). Local implementation ready for owner review. No commit, push, deployment, hosted testing, database/dependency change or AI-DEMO edit. Unrelated working-tree changes remain intact.

## Scope and actual behavior

The existing server pages and Server Actions remain the data/authorization owners. A shared client scheduler adds a conservative **60-second interval** with no initial duplicate fetch. It pauses timers while hidden, checks freshness on focus/visibility restoration and retained route returns, and refreshes only when the last automatic attempt is at least 60 seconds old. No catch-up burst occurs. After a pending asynchronous callback finishes, the next scheduled tick is 60 seconds later. Busy or editing views skip the attempt; failure waits for the normal interval, without an immediate retry loop.

Server-rendered information routes reuse `router.refresh()` inside a transition: React merges the new server payload and retains unaffected client state/scroll. No full-page reload or periodic loading indicator is added. Client Tracker/progress components increment their existing read revision and reuse the existing action effects without clearing data or setting periodic loading state. Read counters prevent automatic revision changes while a read is outstanding; existing effect cleanup rejects superseded/unmounted results. No Server Action cancellation or retroactive request abortion is claimed.

| Surface | Synchronization |
| --- | --- |
| Student, MRA, RA, Admin dashboard | Route refresh every visible/idle 60s; Student progress widget independently reuses its existing read action. |
| Student My Group, MRA/RA Groups, Admin Groups | Refresh outer server-rendered listing/group membership context every 60s. Existing Student GroupPermissions focus refresh remains unchanged; it is not given a duplicate timer. |
| Student and MRA/RA submission listings | Route refresh every 60s; no review/detail route is selected. |
| Shared announcements for all roles | Route refresh every 60s; publish/edit/archive dialogs and existing mutation refresh remain unchanged. |
| MRA/RA Tracker overview | Existing directory action every 60s with current page/filter/sort scope. Pauses on selected-paper detail, queue and template views. |
| Student Tracker | Existing first-page directory action plus selected project's progress read every 60s. Once Load more is used, automatic directory replacement pauses to preserve the accumulated paginated choices; existing manual reload/pagination remain available. Selected progress still refreshes while no form is open. |

All automatic callbacks pause for an open dialog/modal, research dirty/pending marker, explicit refresh pause marker, any aria-busy view, or a focused input/textarea/select/contenteditable. The route refresh also waits for its router transition; client readers wait for existing in-flight reads. Focus and visibility events coalesce by age/pending state. Each hook removes its timer/listeners on disable/unmount; an in-flight request may finish, but no disposed scheduler schedules another request. Filters, selected client state, mutation-triggered reloads and authorization checks are retained.

Excluded: Student editing workspace, PDF/submission detail and review, AI conversations/reports, Admin Users and other administrative form routes, settings, repository management, Tracker verification/templates/details. Shared ProgressPanel polling is opt-in only for Student Tracker; other review/editing uses stay off. Existing messaging and notification modules, their polling/lifecycle and push enrollment are untouched. Platform guards and mobile restrictions are unchanged.

## Changed files

- `lib/page-refresh.ts`: exact route policy, interaction guard and visible/idle scheduler.
- `lib/hooks/use-page-refresh.ts`: shared lifecycle adapter with retained per-context attempt times and current callbacks.
- `components/dashboard/automatic-page-refresh.tsx`: silent router refresh controller.
- `components/dashboard/dashboard-shell.tsx`: mounts that controller; no navigation/layout redesign.
- `components/dashboard/research-tracker.tsx`: overview read revision and in-flight guard.
- `components/dashboard/student-research-tracker.tsx`: first-page directory revision and opt-in Student progress refresh.
- `components/dashboard/research-progress.tsx`: optional silent progress read; default remains off.
- `components/dashboard/research-progress-widget.tsx`: Student dashboard silent progress read.
- `tests/pd11-page-refresh.unit.cjs`: focused fake-clock scheduler/route-policy verification.
- This report, `docs/CURRENT.md` and `docs/INDEX.md`: scope, evidence and handoff only. Other dirty files belong to earlier work.

## Additional request volume and performance acceptance

Steady visible idle use adds approximately **one application request per minute on most selected pages**, or **two per minute on Student Dashboard/first-page Tracker** (route/directory plus progress action). This is per visible tab, not per account; multiple visible windows multiply it. Hidden tabs add zero scheduled requests. Editing/busy pauses, slower reads and detail views reduce the rate. Stale returns can trigger a bounded immediate refresh per retained context; normal navigation, manual refresh, mutations and existing messaging/notification traffic are separate.

A conservative steady envelope of two requests/minute/tab is **60/minute (1 request/second) for 30 visible tabs**, or **72/minute (1.2/second) for 36**. This is an estimate, not a new capacity result. An RSC request may perform several authorized SQL reads, so HTTP volume is not a database-CPU estimate. PR7 did not execute browser JavaScript and therefore did not measure these new timers.

**A brief focused hosted browser/network check is warranted after separately authorized Preview publication**, to verify actual RSC merging, transition busy behavior, preserved filters/forms, stale returns and hidden-tab request counts. Two to four authorized sessions and a short observation window are sufficient for this delta; review available provider errors/latency rather than repeat PR7 or a comprehensive regression/load suite. No such hosted check occurred here. No application performance defect or optimization requirement is established by this estimate.

## Verification and owner review

- TypeScript `--noEmit`: PASS.
- Affected ESLint (production changes and focused test): PASS.
- Focused scheduler tests: **5/5 PASS**. Fake clock verifies 60s cadence/no mount duplicate, hidden pause/stale-return coalescing, non-overlapping slow async callbacks, timer/listener cleanup during pending work, busy/failure cadence, cached stale visits and exact route exclusions.
- `git diff --check`: PASS. No comprehensive regression or load testing repeated.
- Authenticated browser, actual hosted refresh traffic, cross-account updates and physical mobile/PWA acceptance: **NOT TESTED**. Offline tests do not establish hosted performance or every component's rendered behavior.

Owner review: confirm the selected routes/pagination exception, then in a separately authorized Preview check verify a second account's listing change appears within the next idle interval, hidden tabs stop scheduled traffic, returning stale tabs refresh once, and open forms/PDF/AI contexts remain undisturbed. Confirm current filters and existing mutation refresh still work. No new authorization or deployment is implied. **Stop for owner review; no commit, push or deploy.**
