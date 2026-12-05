# ThesiSHS AI — Architecture

Consolidated: 2026-12-04. Read only affected sections. [SOURCE_OF_TRUTH](SOURCE_OF_TRUTH.md) owns business/security rules; this document owns technical boundaries.

## Application structure

Next.js App Router, React, TypeScript and Tailwind CSS form an online-first responsive PWA. Use the checked-in dependency versions and installed Next documentation, not remembered APIs. Preserve:

`UI/pages → Server Actions → Zod → services → repositories → Drizzle → PostgreSQL`

| Layer | Responsibility |
| --- | --- |
| `app/`, `components/` | Server-rendered routes and focused interactive components; UI permissions reflect server projections |
| `lib/actions/`, `lib/validations/` | Validated action boundaries and safe result contracts |
| `lib/services/` | Current account/role/resource authority, business rules and transaction orchestration |
| `lib/repositories/`, `db/schema/` | Database reads/writes, lock ordering, integrity and expected-version checks |
| `lib/auth/`, `lib/db/` | Custom sessions/current authorization and pinned runtime/operator configuration |
| `lib/supabase/`, `lib/uploads/` | Private object access and recoverable upload/finalization lifecycle |
| `lib/push/`, `lib/messaging/` | Existing notifications/push and role/group-scoped messaging |

Keep independent server reads parallel where already supported. Do not move authorization into components, expose secrets/client database access or introduce a global state framework during cleanup.

## Reusable UI and state

- Shared DashboardShell owns role navigation, Main/Admin desktop variants, Student rail, responsive/installed-PWA navigation, themes and safe areas. Do not create independent role shells.
- DESIGN and the [UI pattern registry](UI_UX_IMPLEMENTATION_GUIDELINES.md) own presentation. Reuse NavigationIcon, semantic tokens, existing panels and 44px controls. Notebook Notes and compact dashboard/list treatments are presentation changes, not new product workflows.
- ResearchDialog owns focus containment/restoration, guarded dismissal, dirty/pending state and optional scrolling body/footer. Sheet supports quick milestone inspection. Embedded NoteDialog reuses the form without nesting dialogs.
- Student active-project service/actions validate the account-scoped cookie server-side. `use-student-active-project` serializes preference writes; `use-research-location` defers/coalesces location events. ResearchNavigationGuard owns safe history interception. Preference persistence is background work, not a consequential pending request.
- The shared RevisionEditor retains per-correction drafts across navigation; RevisionNotesPanel reuses NoteDialog and appends full/excerpt text. GroupRevisionResponse and legacy RevisionResponse remain distinct. Both manuscript writers share the official-response gate/freezing contract.
- AdviserSubmissions groups versions by paper, preserves pending-first/latest ordering and one open history disclosure; official review remains in the separate authorized review workspace.

## Data integrity and external boundaries

Use transactional expected-version mutations and existing account/group/paper/submission lock order. Store archive actor/project/reason in the existing Activity Log; notify only after commit so delivery failure cannot undo the archive. Do not retry uncertain writes.

Private PDF access is authorized server-side; browsers receive bounded signed capabilities, not public URLs. Private research documents stay outside service-worker/offline caching. Installed mobile PWA behavior reuses the responsive architecture; physical-device acceptance remains separately evidenced.

Database runtime and privileged operators use distinct configuration/roles on hosted targets, strict certificate/hostname verification and exact source/ledger identity. Direct Drizzle database commands, startup/build migrations and Supabase REST/RPC fallbacks remain disabled. See [DATABASE](DATABASE.md) and [DEPLOYMENT](DEPLOYMENT.md).

## Verification and detailed references

Select existing focused pure/service, transaction-double or synthetic-browser checks for changed risks. Distinguish these from real PostgreSQL, authenticated, hosted and physical-device evidence. Reuse accepted tests rather than rebuilding infrastructure.

[Detailed architecture reference](ARCHITECTURE_UPDATED.md) preserves stable topic anchors, historical implementation deltas and specialized security/provider decisions. Retrieve its matching section only; old version/status/next-action claims do not override CURRENT or this entry point.


## RAE-01 supervision boundary (2026-12-05)

RA designation and group-assignment foundation extends the existing Admin User Management and MRA group directory through Server Actions, strict Zod input, current-account/current-Main service checks and transactional repositories. It preserves the Adviser role, singleton MRA and `research_groups.adviser_id`; additive history binds assignments to exact designation lifecycles. Central live RA/assigned-group predicates are reusable scope checks for future RAE-02 operations, not permission grants. Official external academic-result/clearance writers remain MRA-only; scoped manuscript/Tracker writers are extended by RAE-02 below. Co-Adviser repository/service gates fail closed, review history is Main-only and group messaging no longer derives authority from old delegations. [SOURCE_OF_TRUTH](SOURCE_OF_TRUTH.md#research-adviser-foundation-and-delegation-retirement-rae-01-2026-12-05) owns product permissions; [DATABASE](DATABASE.md) owns installation/grants; [CURRENT](CURRENT.md) distinguishes prior offline implementation, installed local 0036 and 9 rollback-only PostgreSQL PASS groups from pending owner UI/hosted/device acceptance. No new dashboard or generic permission framework is introduced.


## RAE-02 scoped Adviser operations (2026-12-05)

Existing Main/RA helpers feed `getCurrentReviewAdviser` / `getGroupReviewAdviser`; repository `adviserGroupPredicate` scopes reads and `lockGroupReviewAdviser` rechecks live identity and active exact assignment. Lock order remains existing paper advisory -> accounts -> singleton -> RA designation -> group -> assignment -> submission -> paper/academic rows as applicable. RA assignment/removal uses its existing account/designation/group order and is excluded by those shared locks. Start-review and progress reuse the same paper advisory namespace as official feedback, evaluation and revision operations. Reserved institutional/academic services keep original Main-only helpers.

Existing Adviser components receive minimal server-projected Main/RA scope flags; there is no parallel RA shell/dashboard. Academic RA views reuse the safe Student/print DTO without exposing decision controls. Group-name editing extends the existing group details and strict Action/Zod/service/repository flow. Messaging uses RAE-01 assignment rows and existing reader-state storage; reconciliation and assignment-time cursor reconstruction occur only within current locked authority. No schema, migration, dependency, cache or provider change. [SOURCE_OF_TRUTH](SOURCE_OF_TRUTH.md#scoped-research-adviser-functionality-rae-02-2026-12-05) owns exact allowed/reserved operations; [CURRENT](CURRENT.md) owns tests/acceptance.

RAE-03 extends existing announcement targets with nullable research-group targeting; it retains the same page/Action/Zod/service/repository/Drizzle pipeline and existing notification/audit transactions. Current account/singleton/RA designation locks precede sorted group SHARE locks and announcement UPDATE locks. Actual membership drives recipient eligibility; RA modification requires own authorship and all current assigned targets. The existing Admin/MRA institutional paths and presets remain. Migration 0037 is installed locally (0037/38); strict rollback preservation later stopped on a notification sequence allocation gap, with no business-row/catalog changes; [DATABASE](DATABASE.md#rae-03-pending-group-audience-migration-2026-12-05) owns installation/preservation gates.

RAE-03.2 adds the MRA-only bulk modal to the existing Research Groups directory. The existing server Action -> strict Zod -> service -> repository path now supports a bounded assignment batch. Single-group assignment delegates to the same transactional repository operation: accounts/singleton -> target designation -> all groups ascending -> latest assignments, validate all before writing, then history/audit and affected reader reconciliation. Group catalog/configuration reads recheck MRA authority. No migration, new permission engine or generic bulk framework. [CURRENT](CURRENT.md#rae-032-bulk-research-adviser-assignment-2026-12-05) owns verification limits.

RAE local closure (2026-12-05): owner reports all eight RAE designation/assignment/retirement/review/restriction/group-announcement/bulk scenarios PASS, with no outstanding defects. The final [authority contract](SOURCE_OF_TRUTH.md#research-adviser-expansion-final-authority-local-closure-2026-12-05) preserves the singleton MRA, two RA designations, current assigned-active-group service authority, shared individual/bulk transactional assignment and existing announcement/notification architecture. Co delegation is retired without deleting history. Owner acceptance does not certify untested bulk PostgreSQL atomic rollback, corrected harness execution, browser/Storage/hosted/device capabilities or restoration. [CURRENT](CURRENT.md#rae-owner-reported-local-acceptance-and-closure-2026-12-05) retains exact evidence/limits. No architecture/source change accompanies closure.
