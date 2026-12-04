# ThesiSHS AI — Approved Development Direction

> Current routing (2026-12-04): manual UI/UX polishing is owner-confirmed complete; repository/documentation consolidation is complete locally. [CURRENT](CURRENT.md) owns the checkpoint and [DEPLOYMENT](DEPLOYMENT.md#release-preparation-checklist) owns the upcoming separately authorized 0029-to-0033 Preview preparation. Old next actions, exact-source pins and local-only activation evidence below are dated; they do not authorize an expanded upgrade or hosted activation.

Updated owner direction: 2026-12-03 (Asia/Manila).

## Responsibility and completed baseline

This document owns future priorities and ordering. [CURRENT](CURRENT.md) owns current status and the exact next action.
WP1–WP3/M01 remain closed for their recorded scope. WP4 protected Preview acceptance is owner-reported 53/53 PASS; do not reopen or repeat it.
WP5-A implementation/publication are owner-reported complete at entry HEAD 7c54684c5a49bae813eeee65362295243a138e48.
[WP4 closure](WP4_CONSOLIDATED_CLOSURE.md#wp4-pac-consolidated-preview-acceptance-2026-11-30) retains completed evidence and limitations.

## Immediate owner priorities (2026-12-02)

Revised 2026-12-03: local Tracker and RT-OPT acceptance are complete (owner-reported Stage 1 10/10, FIX-01?FIX-06 6/6 and RT-F01?RT-F18 18/18; zero FAIL/NOT TESTED in those checklists). Legacy-paper manual testing remains waived/NOT TESTED. The [Tracker closure](RT_B_IMPLEMENTATION_HANDOFF.md#local-acceptance-closure-2026-12-03) preserves coverage and limits. UI-06D hosted acceptance stays pending. This supersedes earlier local-testing priorities below.

1. **ANN-02 implementation.** Local source implemented; [specification/handoff](ANNOUNCEMENT_SYSTEM_HANDOFF.md) owns scope, verification and limits. UI-06D remains OPEN.
2. **ANN-03 essential PostgreSQL verification and local migration.** PASS for 6/6 essential isolated PostgreSQL groups, private backup/preservation and actual regular-local 0031 installation/query checks (ledger 31→32). [Actual evidence](ANNOUNCEMENT_SYSTEM_HANDOFF.md#ann-03-actual-postgresql-and-regular-local-migration-2026-12-02) preserves the existing local postgres exception and separate hosted limits. RT-C exact-source protections remain unchanged; consolidated Preview 0029→0030→0031 operator preparation/execution still requires separate authorization.
3. **ANN-04 owner manual Announcement acceptance.** OWNER-REPORTED local result: 18 PASS, 0 FAIL, 0 NOT TESTED; the [handoff](ANNOUNCEMENT_SYSTEM_HANDOFF.md#ann-04-owner-reported-local-acceptance-2026-12-03) owns provenance and limits. No hosted acceptance is inferred.
4. **Local Tracker/RT-OPT acceptance closure and consolidated commit.** Owner-reported local acceptance complete, no outstanding owner-reported defects; this assignment ends after the reviewed local commit/report. Preserve blocked automated browser evidence and deferred mobile/PWA/hosted coverage.
5. **Preview operational preparation ? next, separately authorized.** Prepare the consolidated 0029-to-0030-to-0031 plan/source pins, target identity/TLS, private backup/recovery, minimum privileges and incompatible-writer exclusion. Local 0031 evidence is not Preview readiness. Preserve exact-source guards and local-only activation; do not automatically execute migrations or publish.
6. **Major protected Preview release.** Separately authorize operations, publication and owner-led acceptance; preserve target, backup, privilege and incompatible-writer safeguards.

[CURRENT](archive/checkpoints/CURRENT_2026-12-04_PRE_CONSOLIDATION.md#exact-next-action) owns the exact next task. Ordinary/Co-Adviser follow-ups, remaining UI-07/UI-08, Student acceptance obligations and Panel deferral remain on the longer-term sequence below; they do not displace this immediate order.

## Revised execution order - Option C, Admin only (2026-12-01)

The following records the earlier dependency sequence; the immediate owner priorities above supersede its next-action timing. Historical checkpoint identifiers remain stable; numbering here is execution order, not checkpoint renumbering. Existing UI-04/UI-05 and earlier work remain accepted for their recorded scope.

1. **Close Student UI acceptance for the tested scope - recorded.** UI-06B/C is owner-accepted: 24 checks, 20 PASS, 0 FAIL, 4 NOT TESTED. [The existing closure](UI_06BC_HOSTED_ACCEPTANCE_CLOSURE.md) owns deployment readiness, Copilot CONDITIONAL PASS and evidence limits.
2. **UI-06F - Admin dashboard and dedicated-page visual refinement only.** CLOSED / PASS for the planned scope: owner-confirmed Preview Ready and 22/22 hosted PASS on December 1, 2026. The [Admin closure](UI_06F_HOSTED_ACCEPTANCE_CLOSURE.md) owns provenance and limits. No Panel redesign or Tracker implementation is implied.
3. **Research Tracker local implementation and operational preparation.** RT-A and RT-B/B.1/B.2 are finalized locally at `3e62ecb691e85af3fa5842ca790c15a619fc1ab4`. Integrated review correction is accepted for local finalization; no subsequent Copilot PASS is claimed. RT-C.1 tooling is prepared and RT-C.2A essential disposable PostgreSQL verification passed 10/10 scoped groups, with focused preservation/rollback deltas recorded separately. Actual Preview migration/runtime, backup/restore and hosted acceptance remain outstanding. The [operational runbook](RT_C_OPERATIONAL_READINESS.md) owns separately authorized isolated verification and later operational gates; [RT-A](RT_A_FOUNDATION_HANDOFF.md) and [RT-B](RT_B_IMPLEMENTATION_HANDOFF.md) retain original evidence. Preview migration 0030 remains unexecuted and activation stays guarded.
4. **UI-06D - Main Research Adviser workspace refinement: locally implemented/refined and documentation consolidated, 2026-12-02; acceptance OPEN.** The [handoff](UI_06D_MAIN_ADVISER_HANDOFF.md) covers Main and explicitly shared owner-directed adjustments, recorded checks and untested limits. Follow the immediate order above: completed local Announcement/Tracker/RT-OPT acceptance and local commit, then separately authorized Preview operational preparation before the major protected Preview release. Preserve RT-C operational safeguards, the [approved specification](RESEARCH_TRACKER_DEVELOPMENT_SPEC.md), local migration evidence and Preview/activation gates. No database or hosted execution starts from this roadmap.
5. **UI-06E - Ordinary Adviser and Co-Adviser dashboards.**
6. **UI-06G / UI-07 - Integrated dashboards and remaining workspace refinements.** Account for Student dedicated-page work already implemented and accepted within the tested scope; do not duplicate it.
7. **UI-08 - System-wide UI acceptance**, including all four outstanding UI-06B/C checks below.
8. **Remaining approved improvements, reliability and Production preparation.** Announcement System work is prioritized above. Preserve other failure-recovery, demonstration and release prerequisites; no provider or Production activation is automatic.

Panel-specific visual refinement is deferred because no current Panel user is available for owner acceptance. Keep existing Panel routes, functionality, permissions and shared presentation compatibility; do not remove/disable the role. Resume its dedicated visual scope only with a separately approved acceptance path.

This closure records Admin acceptance and advances the next checkpoint within the approved implementation order only. It implements no Admin/Panel/Tracker/Adviser functionality and grants no migration, database, hosted configuration or Production execution. Production remains the stable release destination; demonstration hosting is a separate owner decision.

## Deferrals and preserved objectives

- WP5-B implementation and Production R1 preparation are temporarily deferred.
- [WP5-B.0 preserved summary](archive/design/WP5_B0_PRESERVED_SUMMARY.md) remains historical design only; reassess against the future release baseline.
- RELIABILITY-01 retains focused concurrency/consistency objectives for submissions, review decisions, revocation, tasks, chat, exports and account status; extend to approved new features after implementation.
- DEMO-01/DEMO-02 retain separately approved synthetic setup and repeatable walkthrough objectives. Do not create/reset data automatically or assume a Production target.
- DEPLOY-01/DEPLOY-02 retain the need for a separately selected, secure demonstration environment and focused acceptance; earlier primary/fallback hosting choices are historical proposals.
- Existing research tracker/revision, group permission, messaging and academic-import implementations remain unchanged. The [tracker specification](RESEARCH_TRACKER_DEVELOPMENT_SPEC.md) owns approved future changes; UI-03D is accepted in principle, with implementation-stage validation outstanding and no RT-02 start.
- ANN-02 implementation and ANN-03 isolated/local PostgreSQL evidence are recorded in the [Announcement handoff](ANNOUNCEMENT_SYSTEM_HANDOFF.md); ANN-04 local manual acceptance is owner-reported 18/18 PASS; consolidated Preview operational/hosted acceptance remains outstanding.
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
Next: separately assigned Preview operational preparation using [DEPLOYMENT](DEPLOYMENT.md#release-preparation-checklist), including the full 0030-0033 delta and remaining activation/privilege gates. Local consolidation is complete; no commit or publication was performed. Retain completed acceptance, Panel deferral and unresolved hosted/physical-device obligations from CURRENT.
