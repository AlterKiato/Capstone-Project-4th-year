# ThesiSHS AI — Approved Development Direction

Updated owner direction: 2026-12-01 (Asia/Manila).

## Responsibility and completed baseline

This document owns future priorities and ordering. [CURRENT](CURRENT.md) owns current status and the exact next action.
WP1–WP3/M01 remain closed for their recorded scope. WP4 protected Preview acceptance is owner-reported 53/53 PASS; do not reopen or repeat it.
WP5-A implementation/publication are owner-reported complete at entry HEAD 7c54684c5a49bae813eeee65362295243a138e48.
[WP4 closure](WP4_CONSOLIDATED_CLOSURE.md#wp4-pac-consolidated-preview-acceptance-2026-11-30) retains completed evidence and limitations.

## Revised execution order - Option C, Admin only (2026-12-01)

The owner-approved dependency order below supersedes the previous immediate UI-06D priority. Historical checkpoint identifiers remain stable; numbering here is execution order, not checkpoint renumbering. Existing UI-04/UI-05 and earlier work remain accepted for their recorded scope.

1. **Close Student UI acceptance for the tested scope - recorded.** UI-06B/C is owner-accepted: 24 checks, 20 PASS, 0 FAIL, 4 NOT TESTED. [The existing closure](UI_06BC_HOSTED_ACCEPTANCE_CLOSURE.md) owns deployment readiness, Copilot CONDITIONAL PASS and evidence limits.
2. **UI-06F - Admin dashboard and dedicated-page visual refinement only.** CLOSED / PASS for the planned scope: owner-confirmed Preview Ready and 22/22 hosted PASS on December 1, 2026. The [Admin closure](UI_06F_HOSTED_ACCEPTANCE_CLOSURE.md) owns provenance and limits. No Panel redesign or Tracker implementation is implied.
3. **RT-01 through RT-06 - Research Tracker functional overhaul and Preview acceptance.** Consolidated execution: RT-A is locally implemented and corrected through RT-A.1, with RT-A.2 local Git finalization on 2026-12-01. Existing focused source/offline validation passes; database and integrated independent validation remain outstanding. The [foundation handoff](RT_A_FOUNDATION_HANDOFF.md) preserves the six-finding correction matrix, evidence and unexecuted PostgreSQL cases. RT-B is the next separately authorized implementation checkpoint; template activation stays blocked until compatible consumers/mutation paths and exclusion of older writable releases. RT-C migration/Preview acceptance remains separately authorized. Preserve the [approved specification](RESEARCH_TRACKER_DEVELOPMENT_SPEC.md#accepted-implementation-sequence-and-exclusions), including existing milestone behavior, institutional templates, verification, authorization, deadline/reporting semantics, technical readiness and controlled migrations. No automatic next phase or operational execution follows this local checkpoint.
4. **UI-06D - Main Research Adviser dashboard refinement**, using implemented Tracker capabilities instead of speculative interfaces.
5. **UI-06E - Ordinary Adviser and Co-Adviser dashboards.**
6. **UI-06G / UI-07 - Integrated dashboards and remaining workspace refinements.** Account for Student dedicated-page work already implemented and accepted within the tested scope; do not duplicate it.
7. **UI-08 - System-wide UI acceptance**, including all four outstanding UI-06B/C checks below.
8. **Remaining approved improvements, reliability and Production preparation.** Preserve existing announcement, failure-recovery, demonstration and release prerequisites; no provider or Production activation is automatic.

Panel-specific visual refinement is deferred because no current Panel user is available for owner acceptance. Keep existing Panel routes, functionality, permissions and shared presentation compatibility; do not remove/disable the role. Resume its dedicated visual scope only with a separately approved acceptance path.

This closure records Admin acceptance and advances the next checkpoint within the approved implementation order only. It implements no Admin/Panel/Tracker/Adviser functionality and grants no migration, database, hosted configuration or Production execution. Production remains the stable release destination; demonstration hosting is a separate owner decision.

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
Student dedicated-page presentation work for submissions, Group Workspace/My Group, messaging, repository and Settings is already implemented and accepted within the tested scope under UI-06C and covers part of planned Student UI-07 scope. Preserve that work when scoping UI-07; Admin dedicated-page refinement is now accepted under UI-06F; remaining Main Research Adviser, Co-Adviser and other-role dedicated-page refinements remain pending/separately authorized. Global palette and workspace shadow propagation is not completion of those role-specific workflows. Owner-hosted acceptance is recorded separately for Student UI-06B/C and Admin UI-06F; the four Student obligations below remain NOT TESTED.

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
Next: separately scope RT-01 - Research Tracker technical contract and implementation readiness. UI-06F is closed for its planned 22/22 hosted acceptance scope. Tracker implementation/Preview acceptance precedes UI-06D in the order above; no implementation starts from this documentation checkpoint. Preserve Panel deferral, completed Student work, remaining UI-07 scope and the four UI-08 obligations.
