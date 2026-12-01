# ThesiSHS AI — Approved Development Direction

Updated owner direction: 2026-12-01 (Asia/Manila).

## Responsibility and completed baseline

This document owns future priorities and ordering. [CURRENT](CURRENT.md) owns current status and the exact next action.
WP1–WP3/M01 remain closed for their recorded scope. WP4 protected Preview acceptance is owner-reported 53/53 PASS; do not reopen or repeat it.
WP5-A implementation/publication are owner-reported complete at entry HEAD 7c54684c5a49bae813eeee65362295243a138e48.
[WP4 closure](WP4_CONSOLIDATED_CLOSURE.md#wp4-pac-consolidated-preview-acceptance-2026-11-30) retains completed evidence and limitations.

## Revised sequence — supersedes Production-first ordering

1. Codebase and agent-context optimization — completed.
2. System-wide UI/UX design foundations — UI-02 documentation consolidated for review.
3. Research Tracker requirements review — UI-03 approved planning preserved; RT-01 documentation portion only.
4. System-wide UI/UX implementation — UI-04A–D and UI-05A–D (including B.1/C.1) complete for the [owner-hosted consolidated checklist](UI_04D_UI_05D_ACCEPTANCE_CLOSURE.md); UI-06B/C is accepted for the tested protected Preview scope (owner-reported 20 PASS, 0 FAIL, 4 NOT TESTED of 24). The [closure](UI_06BC_HOSTED_ACCEPTANCE_CLOSURE.md) owns counts/limits; next checkpoint is UI-06D - Main Research Adviser dashboard.
5. Research Tracker functional overhaul — deferred until scheduled; follow [RT-01–RT-06](RESEARCH_TRACKER_DEVELOPMENT_SPEC.md#accepted-implementation-sequence-and-exclusions).
6. Adviser and Admin announcement system.
7. Reliability, concurrency, optimization and failure recovery.
8. Additional approved requirements.
9. Production readiness and stable release.

These are owner-selected priorities, not implementation or operational permission. Scope, acceptance criteria and dependencies must be approved for each increment.
Production is a stable release environment, not necessarily the capstone demonstration environment. No demonstration hosting choice is made here.
The earlier Production-hosted-demo-first plan and old WP5/WP6 next-action ordering are superseded; completed evidence and useful backlog objectives remain preserved.

## Deferrals and preserved objectives

- WP5-B implementation and Production R1 preparation are temporarily deferred.
- [WP5-B.0 preserved summary](archive/design/WP5_B0_PRESERVED_SUMMARY.md) remains historical design only; reassess against the future release baseline.
- RELIABILITY-01 retains focused concurrency/consistency objectives for submissions, review decisions, revocation, tasks, chat, exports and account status; extend to approved new features after implementation.
- DEMO-01/DEMO-02 retain separately approved synthetic setup and repeatable walkthrough objectives. Do not create/reset data automatically or assume a Production target.
- DEPLOY-01/DEPLOY-02 retain the need for a separately selected, secure demonstration environment and focused acceptance; earlier primary/fallback hosting choices are historical proposals.
- Existing research tracker/revision, group permission, messaging and academic-import implementations remain unchanged. The [tracker specification](RESEARCH_TRACKER_DEVELOPMENT_SPEC.md) owns approved future changes; UI-03D is accepted in principle, with implementation-stage validation outstanding and no RT-02 start.
- Announcement audience, authorship/permissions, lifecycle and delivery requirements remain to be scoped; no implementation is inferred.
- The proposed noncanonical OAuth callback configuration guard remains deferred/unimplemented; canonical callback requirements and sanitized diagnostics remain.
- WP4 H.5 remains cancelled. Accepted evidence is not converted into an inferred automated PASS.

## UI direction boundary

The existing visual design is subject to the upcoming system-wide overhaul; [DESIGN](../DESIGN.md) records approved Modern Academic direction, proposed component defaults, current implementation context and preserved quality requirements.
Anti-Slop is inactive historical guidance and must not be loaded/applied automatically, even for UI tasks, unless the owner explicitly requests it.
UI-02 originally consolidated design documentation. Subsequent UI-04/UI-05 work implements academic foundations, shared components, Academic Mark/icons, the selected B — Academic Overhaul landing page and editorial authentication. Integrated Preview acceptance is OWNER-REPORTED 23/23 PASS on December 1, 2026; the [closure](UI_04D_UI_05D_ACCEPTANCE_CLOSURE.md) owns scope and limits. Future UI-06/UI-07 planning must account for approved Student and Main Research Adviser workflows in the [tracker specification](RESEARCH_TRACKER_DEVELOPMENT_SPEC.md), without changing its requirements/technical decisions or authorizing RT-02–RT-06.
Student dedicated-page presentation work for submissions, Group Workspace/My Group, messaging, repository and Settings is already implemented and accepted within the tested scope under UI-06C and covers part of planned Student UI-07 scope. Preserve that work when scoping UI-07; remaining Main Research Adviser, Co-Adviser, Admin and other-role dedicated-page refinements remain pending/separately authorized. Global palette and workspace shadow propagation is not completion of those role-specific workflows. Owner-hosted acceptance is recorded only for the tested UI-06B/C scope; four obligations below remain NOT TESTED.

Accessibility, responsiveness, usability, functional correctness, security and maintainability remain requirements.

## UI-08 deferred system-wide acceptance

Carry forward all four UI-06B/C obligations, each NOT TESTED: mobile browser layout/navigation drawer; installed mobile PWA navigation; keyboard navigation/tooltips/visible focus; notifications/theme dropdown/representative dialogs. Installed desktop PWA navigation preferences passed. These checks are deferred, not waived; [the closure](UI_06BC_HOSTED_ACCEPTANCE_CLOSURE.md) retains the 24-check total and owner evidence. Do not duplicate accepted Student dedicated-page UI work during UI-07; preserve the remaining role-specific scope.

## Development and release workflow

Local → feature/development → protected Preview → owner-led acceptance → separately approved main merge → stable Production.
Continue later work through Local/Preview; follow the existing [playbook](THESISHS_PREVIEW_DEPLOYMENT_PLAYBOOK.md) without new CI/CD infrastructure.
Reuse unchanged evidence and focused delta checks. Keep Codex checks, independent Copilot review and owner visible-workflow acceptance distinct when scoped.
Production still requires isolated database/private Storage, target/identity/TLS/minimum-grant verification, controlled data/access and retained security/expiry acceptance.
Explicit authentication compatibility at HEAD does not establish Production provisioning/configuration or hosted acceptance.
No roadmap entry authorizes commits, pushes, migrations, hosted/configuration/provider operations or release.

## Historical preservation and next action

The [original Production-first sequence](archive/roadmaps/PRODUCTION_FIRST_SEQUENCE_2026-11-30.original.txt) is preserved byte-for-byte as inactive historical text.
Its completed package descriptions, security/permission requirements and earlier demonstration alternatives remain inspectable; old commands/next actions grant no authority.
Next: separately scope UI-06D - Main Research Adviser dashboard. Preserve remaining role-specific UI-07 work and the four UI-08 acceptance obligations. Research Tracker functional work and Production preparation remain deferred; no automatic implementation or next phase.
