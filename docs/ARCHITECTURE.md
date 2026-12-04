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
