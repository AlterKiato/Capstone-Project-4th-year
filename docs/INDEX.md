# ThesiSHS AI — Documentation Index

Updated: 2026-12-03 (Asia/Manila).

## Always start here

Read [AGENTS](../AGENTS.md), [CURRENT](CURRENT.md), the current owner assignment and actual Git baseline.
Do not read every linked document or accumulated handoff before an unrelated task.
Documentation grants no execution authority; preserve the active assignment's boundaries.

## Canonical ownership

| Responsibility | Reference | Reading rule |
| --- | --- | --- |
| Standing agent/security/authorization rules | [AGENTS](../AGENTS.md) | Always |
| Current status, deferrals and next action | [CURRENT](CURRENT.md) | Always |
| Future priorities and ordering | [Development sequence](THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md) | Planning/roadmap work |
| Durable product and security requirements | [Source of Truth](SOURCE_OF_TRUTH_UPDATED.md) | Relevant contract sections |
| Architecture and module boundaries | [Architecture](ARCHITECTURE_UPDATED.md) | Affected technical sections |
| Schema and guarded database operations | [Database](DATABASE%20%281%29.md) | Database-related work only |
| Approved UI design foundation and current implementation context | [DESIGN](../DESIGN.md) | Authorized UI/design work |
| UI behavior/pattern registry | [UI guidelines](UI_UX_IMPLEMENTATION_GUIDELINES.md) | Relevant pattern/quality requirements |
| Preview publication procedure | [Playbook](THESISHS_PREVIEW_DEPLOYMENT_PLAYBOOK.md) | Deployment-related work |
| Environment and synthetic fixture facts | [Preview baseline](VERCEL_PREVIEW_BASELINE.md) | Affected operational dependencies |
| Dated chronology and evidence | [Master Context](MASTER_CONTEXT_UPDATED.md) | Targeted heading/section retrieval |
| Historical classification and path mapping | [Archive index](archive/README.md) | Historical investigation only |

## Task-specific routes

- **Current local finalization and acceptance order:** [CURRENT](CURRENT.md#exact-next-action) and the [immediate owner priorities](THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md#immediate-owner-priorities-2026-12-02) supersede earlier sequencing below. [ANN-04](ANNOUNCEMENT_SYSTEM_HANDOFF.md#ann-04-owner-reported-local-acceptance-2026-12-03) records owner-reported 18/18 local PASS; [Tracker local closure](RT_B_IMPLEMENTATION_HANDOFF.md#local-acceptance-closure-2026-12-03) records Stage 1 10/10, corrective 6/6 and final 18/18 owner-reported PASS; separately authorized Preview operational preparation is next. [UI-06D](UI_06D_MAIN_ADVISER_HANDOFF.md#final-pending-uiux-consolidation-2026-12-03) remains OPEN; no hosted acceptance is inferred.
- **UI:** DESIGN and relevant UI-guideline sections, then affected pages/components/styles and applicable accessibility/React guidance. The [UI-04D/UI-05D closure](UI_04D_UI_05D_ACCEPTANCE_CLOSURE.md) owns consolidated December 1 owner-hosted acceptance and remaining coverage limits. The [UI-06B/C closure](UI_06BC_HOSTED_ACCEPTANCE_CLOSURE.md) owns Student tested acceptance (20 PASS / 0 FAIL / 4 NOT TESTED) and UI-08 obligations; use the [Option C execution order](THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md#revised-execution-order---option-c-admin-only-2026-12-01) with Admin-only UI-06F closed and RT-A/RT-B locally implemented; integrated Tracker review and separately authorized RT-C acceptance precede Adviser dashboard refinements. The [Admin closure](UI_06F_HOSTED_ACCEPTANCE_CLOSURE.md) owns owner-reported 22/22 hosted PASS and deployment readiness; the [implementation report](UI_06F_ADMIN_REFINEMENT_REPORT.md) retains independent-review and isolated-browser evidence. Panel-specific visuals are deferred while existing role functionality is preserved.
- **Backend:** relevant product/security contract, validation/action/service/repository chain and focused existing tests.
- **Database:** applicable database/schema/migration/security references, PostgreSQL Skill and exact guarded target procedures.
- **Authentication:** [Google](WP3_A2_GOOGLE_SIGN_IN.md), [registration/OTP](WP3_A3_REGISTRATION_UX.md), [institutional confirmation](WP3_A4_SOFT_INSTITUTIONAL_VERIFICATION.md) as affected; inspect current source for environment compatibility.
- **Groups/messaging:** [leadership closure/contracts](WP2_A_LOCAL_CLOSURE.md), [messaging closure/contracts](WP2_B_LOCAL_CLOSURE.md) and relevant WP2 subtask references.
- **Academic sections/import:** [G contracts/evidence](WP4_G_CONSOLIDATED_CLOSURE.md) and [bulk import handoff](WP4_G6A_BULK_IMPORT_BACKEND_HANDOFF.md).
- **Research tracker/revisions:** [existing progress contract](R1_MINIMAL_RESEARCH_PROGRESS.md), [revision contract](R2_LEAN_REVISION_MANAGEMENT.md) and affected current source. The [UI-03/UI-03D development specification](RESEARCH_TRACKER_DEVELOPMENT_SPEC.md) owns approved future tracker policies and RT-01–RT-06 sequencing; it does not establish implementation or erase existing acceptance limits. The [RT-B implementation handoff](RT_B_IMPLEMENTATION_HANDOFF.md) owns the completed local RT-04/RT-05 workflows/interfaces, evidence, privilege requirements and pending database/hosted checks; the [RT-A handoff](RT_A_FOUNDATION_HANDOFF.md) retains its six-correction matrix. Integrated review correction is accepted for local finalization. The [RT-C.1 operational runbook](RT_C_OPERATIONAL_READINESS.md) owns prepared exact migration/backup/grant tools, essential disposable PostgreSQL verification, writer exclusion and the consolidated Tracker/Main Adviser release order. Local preparation is implemented; database/hosted execution requires separate authorization and activation remains guarded.
- **Reports/exports:** relevant reporting sections and [Activity Log export contract](WP3_B_ACTIVITY_LOG_EXPORTS.md); preserve snapshot/activity semantics and coverage limits.
- **Publication:** playbook, affected baseline facts and [prevention register](PHASE10_S34B1_PREVIEW_OPERATOR.md#preview-prevention-register); no hosted inspection merely to populate a checklist.
- **Historical evidence:** search headings first; retrieve the matching record and retain its evidence limits.
- **Framework/Skills:** load only applicable Skills and installed Next.js guides before relevant code changes.

## Historical and mixed-purpose records

- Visual-V1.2–V1.5 reports are archived as historical presentation evidence, with link updates and original status wording preserved.
- WP2/WP3/WP4 closures stay in place because they also own current functional/security contracts and evidence limits.
- Phase10, Feature-E1, R1/R2 and AI-pilot records remain task-specific references where contracts/procedures still apply; dated status/commands are historical.
- Master Context stays at its established path for existing anchors and chronology; its old next actions do not govern current work.
- Architecture, Database and Source of Truth retain their paths; dated applied/pending statements must be interpreted using CURRENT and later scoped evidence.
- Original instructions, original design/roadmap snapshots, inactive design guidance and WP5-B.0 are described in the archive index.

## Inactive guidance and preserved quality

Anti-Slop is inactive historical guidance. Do not automatically load or apply it, including during UI/UX tasks, unless the owner explicitly requests it.
Historical During-mode assessments, dials, gates and rule references are evidence of past work, not present requirements.
Existing visual direction is subject to the upcoming overhaul. Accessibility, responsiveness, usability, functional correctness, security and maintainability remain required.
UI-02 records approved visual direction and proposed component defaults in DESIGN; no design system is implemented by documentation consolidation.

## Reading discipline

Use bounded source/document searches and relevant headings; exclude generated output from routine searches.
Avoid duplicating canonical contracts in new status notes. Link the owner document and state only the delta.
Reuse accepted evidence when dependencies are unchanged; preserve owner-reported versus independently executed distinctions.
Future tasks require their own approved scope; current documentation work stops for owner review.
