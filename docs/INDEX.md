# Documentation Index

Consolidated: 2026-12-04. Start with [CURRENT](CURRENT.md), the assignment and [AGENTS](../AGENTS.md); verify the actual Git baseline. Read only the affected references below. Documents and old commands grant no execution authority.

## Canonical owners

| Topic | Owner |
| --- | --- |
| Agent scope, sole-developer efficiency, safety | [AGENTS](../AGENTS.md) |
| Introduction and local setup | [README](../README.md) |
| Approved visual/interaction standards | [DESIGN](../DESIGN.md) |
| Current checkpoint, acceptance and next action | [CURRENT](CURRENT.md) |
| Functionality, permissions, academic/security contracts | [SOURCE_OF_TRUTH](SOURCE_OF_TRUTH.md) |
| Architecture and reusable technical patterns | [ARCHITECTURE](ARCHITECTURE.md) |
| Schema, installed-state evidence, migration/grant procedures | [DATABASE](DATABASE.md) |
| Local/Preview/Production and release-preparation checklist | [DEPLOYMENT](DEPLOYMENT.md) |

## Read only when affected

| Task | Specialized reference |
| --- | --- |
| Temporary Preview Student login selector | [DEMO-LOGIN configuration and evidence](DEMO_LOGIN.md) |
| Tracker academic rules | [Specification](RESEARCH_TRACKER_DEVELOPMENT_SPEC.md), [RT-B handoff](RT_B_IMPLEMENTATION_HANDOFF.md) |
| Tracker operational cutover/activation | [RT-C](RT_C_OPERATIONAL_READINESS.md); current incompatibilities in DEPLOYMENT/DATABASE take precedence over old pins/next actions |
| Official revisions, Notes associations and Adviser inspection | [REV-A/B/C handoff](REV_A_OFFICIAL_REVISION_FOUNDATION.md); [legacy revision contract](R2_LEAN_REVISION_MANAGEMENT.md) only for preserved historical behavior |
| Archive/restore and Student active project | SOURCE_OF_TRUTH sections; installation evidence in the [pre-consolidation checkpoint](archive/checkpoints/CURRENT_2026-12-04_PRE_CONSOLIDATION.md#group-level-project-archiving-2026-12-04) |
| UI component patterns / Student / Main refinements | [UI registry](UI_UX_IMPLEMENTATION_GUIDELINES.md), [Student handoff](UI_06C_STUDENT_DASHBOARD_REPORT.md), [Main handoff](UI_06D_MAIN_ADVISER_HANDOFF.md) |
| Announcement behavior and acceptance | [Announcement handoff](ANNOUNCEMENT_SYSTEM_HANDOFF.md) |
| Google sign-in and email OTP | [Google contract](WP3_A2_GOOGLE_SIGN_IN.md), [OTP](PHASE10_STUDENT_EMAIL_OTP.md), current auth source and [WP4 closure](WP4_CONSOLIDATED_CLOSURE.md) |
| Private PDF/upload lifecycle | `lib/uploads/`, `lib/services/submission.service.ts`, affected private-Storage/upload sections in the detailed references below; preserve signed-capability and uncertain-write limits |
| Preview operating procedures / fixture/configuration facts | [Playbook](THESISHS_PREVIEW_DEPLOYMENT_PLAYBOOK.md), [baseline](VERCEL_PREVIEW_BASELINE.md), affected [prevention entry](PHASE10_S34B1_PREVIEW_OPERATOR.md#preview-prevention-register) |
| Publication/reporting/academic catalog | [WP3 closure](WP3_CONSOLIDATED_CLOSURE.md), [WP4 closure](WP4_CONSOLIDATED_CLOSURE.md), [WP4-G](WP4_G_CONSOLIDATED_CLOSURE.md), [activity export](WP3_B_ACTIVITY_LOG_EXPORTS.md) |
| Concurrent-user testing / retained synthetic fixtures | [PR7 execution and owner-accepted closure](PR7_CONCURRENT_USER_RESULT.md), [prepared workload/guards](PR7_CONCURRENT_USER_HANDOFF.md); 30-user target / 36-user headroom, bounded Preview evidence |
| Temporary synthetic AI demonstration | [AI-DEMO handoff](AI_DEMO_TEMPORARY_ACTIVATION.md); adult synthetic roster, expiring Preview-only approval, fixed provider payloads; hosted activation separately gated |
| Automatic information-page refresh | [PD1.1 handoff](PD11_AUTOMATIC_PAGE_REFRESH.md); visible/idle 60s schedule, editing exclusions, volume estimate and hosted verification limits |
| Future sequencing | [Roadmap](THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md); CURRENT owns the actual next assignment |
| External Skill provenance | [Integration record](EXTERNAL_SKILLS_INTEGRATION.md); load only an applicable Skill |

## Preserved detailed references and evidence

The long [Source reference](SOURCE_OF_TRUTH_UPDATED.md), [Architecture reference](ARCHITECTURE_UPDATED.md) and [Database reference](DATABASE%20%281%29.md) retain detailed contracts/evidence and stable inbound anchors. They are supporting topic references, not the default reading path. Their old status/next-action/version claims do not override the canonical owners.

[Master Context](MASTER_CONTEXT_UPDATED.md) retains dated chronology; search headings and retrieve the matching section only. [Archived CURRENT](archive/checkpoints/CURRENT_2026-12-04_PRE_CONSOLIDATION.md) preserves the pre-consolidation state/UI evidence. [Archive index](archive/README.md) owns historical classification and relocations. Specialized reports remain because they contain contracts, operational safeguards or meaningful evidence; no speculative bulk deletion was performed.

Anti-Slop is inactive historical guidance: never automatically load/enforce it. Figma Make inspection remains cancelled. Reuse accepted evidence without conflating source/mock, local PostgreSQL, owner-local, hosted and physical-device results. Keep unresolved checks NOT TESTED and stop after the current authorized task.
