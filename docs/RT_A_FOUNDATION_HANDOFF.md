# RT-A / RT-A.1 Research Tracker Foundation Handoff

Updated: 2026-12-01 (Asia/Manila).

## Checkpoint and authorization

RT-A.1 corrects the six findings from the independent RT-A FAIL review. RT-A.2 locally finalizes the implemented and corrected foundation as a stable RT-B checkpoint. Local source/offline validation evidence is retained; database and integrated independent validation remain outstanding. This is readiness for separately authorized RT-B development, not runtime, hosted or release acceptance.

- Starting/final branch: `feature/development`.
- RT-A/RT-A.1 starting HEAD and RT-A.2 commit parent: `ca94841c73f7bebe03b3274092f64a358e0c3036`.
- RT-A.1 starting index empty; 8 modified and 10 untracked files; cumulative +5056/-8 including snapshot. RT-A.2 entry index empty; 14 modified and 10 untracked files; cumulative +5568/-27 before finalization documentation.
- RT-A.2 authorizes exactly one local commit, `feat(research): establish institutional tracker foundation`; no push. No database connection, migration execution, grants, provider/Storage operation, application build, browser automation or deployment occurred. Completed RT-A.1 tests are reused without rerun.
- RT-A.2 owner separately approved pinning the two historical migration-test baseline references to the full starting SHA above instead of moving HEAD, so this commit cannot invalidate their baseline. This test-only reference correction was statically inspected; tests were not rerun.
- [Approved specification](RESEARCH_TRACKER_DEVELOPMENT_SPEC.md) remains unchanged. RT-B operational verification, extensions, dedicated interfaces, shared completion/reporting and archived access are not implemented.

## Complete cumulative checkpoint inventory

Modified tracked paths at RT-A.2 entry (14):

- `components/dashboard/research-progress.tsx`
- `db/migrations/meta/_journal.json`
- `db/schema/index.ts`
- `db/schema/research-milestone.ts`
- `db/schema/research-paper.ts`
- `docs/CURRENT.md`
- `docs/THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md`
- `lib/actions/student-research.action.ts`
- `lib/repositories/research-progress.repository.ts`
- `lib/research-progress.ts`
- `lib/services/research-progress.service.ts`
- `lib/services/student-research.service.ts`
- `tests/phase975-student.unit.cjs`
- `tests/r1-progress.unit.cjs`

New/untracked paths at RT-A.2 entry (10):

- `db/migrations/0030_thin_deathstrike.sql`
- `db/migrations/meta/0030_snapshot.json`
- `db/schema/research-milestone-template.ts`
- `db/schema/research-milestone-verification-attempt.ts`
- `docs/RT_A_FOUNDATION_HANDOFF.md`
- `lib/actions/research-milestone-template.action.ts`
- `lib/repositories/research-milestone-template.repository.ts`
- `lib/services/research-milestone-template.service.ts`
- `lib/validations/research-milestone-template.ts`
- `tests/rt-a-foundation.unit.cjs`

No tracked files deleted. Ignored offline generation staging is under `test-results/rt-a1-migration/`; it is not part of the pending application inventory.

## Correction reconciliation

| Independent finding | Correction and source | Evidence | Remaining limit |
| --- | --- | --- | --- |
| 1: replacement activation violates attribution CHECK | [Template schema](../db/schema/research-milestone-template.ts): Draft attribution null; Active/Historical attribution present; Historical transition retains original values | First/replacement activation, empty rollback and history tests; schema/artifact inspection | Installed CHECK and concurrent activation NOT TESTED |
| 2: manuscript-only verification CHECK | [Milestone schema](../db/schema/research-milestone.ts): explicit paired attribution and type-specific evidence/current-reference rules | Schema metadata and migration checks; existing manuscript behavior tests | PostgreSQL valid/invalid tuple execution NOT TESTED |
| 3: incompatible legacy writes | [Progress repository](../lib/repositories/research-progress.repository.ts), [service](../lib/services/research-progress.service.ts), shared `legacyMilestoneWritable` and minimal controls | Actual repository/direct-action denial tests and legacy regression tests | Older incompatible writable releases still require exclusion |
| 4: revision/assignment inversion | [Template repository](../lib/repositories/research-milestone-template.repository.ts): immutable draft copying no longer acquires advisory lock | Actual revision/assignment SQL-double execution and lock-order assertions | Independent-connection races NOT TESTED |
| 5: unconstrained current manual reference | Composite `(current_manual_attempt_id,id)` FK to attempts `(id,milestone_id)` and supporting UNIQUE | Drizzle metadata, snapshot and SQL order checks | Eligible attempt state/type/resolver consistency belongs to RT-B transactions |
| 6: Returned attribution impossible | [Attempt schema](../db/schema/research-milestone-verification-attempt.ts): state-specific attribution/reason/notes constraints, Superseded state | Metadata/artifact checks | Operational transitions and installed CHECKs NOT TESTED |

## Final persistence and migration contract

Final identifier remains **0030_thin_deathstrike**. Authoritative artifacts: [SQL](../db/migrations/0030_thin_deathstrike.sql), [snapshot](../db/migrations/meta/0030_snapshot.json), [journal](../db/migrations/meta/_journal.json). The unexecuted artifact was regenerated offline against the exact 0029 predecessor, then its supporting paper UNIQUE was ordered before the referencing composite FK. There is exactly one final 0030 SQL and snapshot, 31 journal entries, and correct 0029 snapshot linkage. Earlier migration SQL/snapshots and the 30-entry journal prefix are unchanged.

The migration adds three entities and paper/milestone fields. It replaces only the obsolete `research_milestones_verification_check`; no table/column/data deletion, seeding, automatic backfill or privilege statements. Existing manuscript IDs, same-paper submission FK, verifier/timestamp attribution, revisions, indexes and history remain compatible. Existing rows receive manuscript type and empty description/criteria defaults; new provenance/deadline/manual-reference fields remain null.

- **Templates:** serial identity, nonblank bounded name, canonical consecutive school year, Draft/Active/Historical state, nonnegative revision, nullable timezone-aware activation attribution and non-null creation/update timestamps. Draft requires both activation fields null; Active/Historical require both present. Unique partial index allows one Active globally.
- **Requirements:** serial identity, restrictive template FK, nonblank title, non-null description/criteria defaulting empty, manual/manuscript type, sequence 0-999, non-null date-only baseline and creation timestamp. Unique template/sequence and supporting unique id/template identity.
- **Paper assignment:** nullable template ID/time/revision are all absent or all present with nonnegative revision; restrictive template FK and supporting unique id/template identity.
- **Milestone snapshots:** `template_id` plus requirement ID, sequence and baseline/effective dates must be collectively absent or present. Composite FKs tie `(paper_id,template_id)` to the paper assignment and `(template_requirement_id,template_id)` to the requirement's template. Duplicate paper/requirement assignment is prohibited. Historical references remain restrictive.
- **Verification:** verifier/time are both null or both present. Manuscript rows have no current manual reference and require same-paper evidence when verified. Manual rows have no submission; unverified rows have no current completion reference and verified rows require one. The composite manual-reference FK guarantees an existing attempt of that same milestone. Pending requests live in the attempt history, not the current completed-verification pointer.
- **Extensions:** existing new reason/actor/time completeness constraint remains; operational extensions are deferred. Legacy R1 cannot edit these rows.

Attempts have serial ID, restrictive milestone/requester/resolver FKs, state, mandatory nonblank `notes` (1-2000), separate nullable `verification_notes`, nullable return reason, timezone-aware request/resolution dates and nonnegative revision. Separate verification notes preserve Student request notes when Main resolves a request. States are:

| State | Requester | Resolver/time | Return reason | Verification notes |
| --- | --- | --- | --- | --- |
| Pending | Required | Both absent | Absent | Absent |
| Returned | Required | Both required | Nonblank, 1-2000 | Absent |
| Resolved | Optional for direct Main verification | Both required | Absent | Nonblank, 1-2000 |
| Superseded | Required | Both required | Absent | Absent |

All attempts retain mandatory nonblank notes. Superseding a pending request preserves its original record and attributes the transition; RT-B must atomically audit the substantive change/reason. One Pending attempt per milestone is database constrained. No attempt writer is implemented yet.

Explicit `IS NULL`/`IS NOT NULL` branches prevent partially populated verification, assignment and attempt states from passing via SQL CHECK null semantics. Actual PostgreSQL rejection behavior remains unexecuted.

## APIs, validation, errors and audit

- `createResearchMilestoneTemplateRepository(database: PostgresJsDatabase<typeof schema>)` returns `withOwner<T>(actorId, operation): Promise<T|null>` and `createAssignedPaper(actorId, groupId, paper: typeof researchPapers.$inferInsert): Promise<{paper,assignedTemplateId:number|null}|null>`.
- `withOwner` supplies `create(draft)`, `read(templateId)` including requirements, `update(row,draft)`, `activate(row)`, `revise(row)` and `log(action,templateId,description)`. Mutators return template rows; missing reads return undefined; denied owner scope returns null. These are internal locked-transaction APIs, not independently authorized public entry points.
- `createResearchMilestoneTemplateService(repository, account=getCurrentMainAdviser, activationReady=false)` returns `mutate(input:unknown)`. `mutateResearchMilestoneTemplate` uses the default closed activation boundary. The third argument is a server-side test/integration dependency; it is never accepted from action input or an environment variable.
- `mutateResearchMilestoneTemplateAction(input:unknown)` delegates to the service, then revalidates `/dashboard/adviser/groups` on acknowledged success. Revalidation failure preserves success with reload guidance.
- Zod uses strict discriminated create/update/activate/revise inputs, positive int32 IDs, bounded expected revisions, trimmed names/consecutive school years, at most 1000 requirements, valid date-only deadlines, manual/manuscript type and sequence bounds. Repository uniqueness also rejects duplicate sequences. Create accepts an empty draft; activation does not.
- Result shape is `{success:boolean,message:string,data?:TemplateRow}`. Invalid/denied/missing/stale/immutable cases return safe messages. Known empty/non-Draft activation errors are safe; other errors return unconfirmed-write/reload guidance. There is no automatic retry.
- `createStudentResearch` retains its authorized action/service entry path and calls the atomic assignment API. The checked `groupId` overrides any insert object's group ID. No applicable template still permits creation. Failed snapshot/audit writes reject the whole transaction. The action now tells users to reload and inspect saved projects before deliberately retrying uncertain creation.
- Existing progress scope adds `templateAssigned`; read DTOs add optional `canCreate` and per-row `canMutate` for backward type compatibility. Actual service responses always populate them. Repository/service deny create on assigned papers and R1 patch/edit/link/verify on assigned or new-type/snapshot/extension/manual-reference rows. Existing controls hide those operations. Legacy unconfigured manuscript behavior is retained.
- Transactional template audit events: `Research Milestone Template Created`, `Updated`, `Activated`, `Revision Created` (each with the full shared prefix). Paper creation records `Research Project Created`, paper ID and assigned template/none. Existing R1 milestone events remain unchanged; rejected writes add no audit event.

## Exact transactions and lock acquisition order

Each foundation transaction sets local lock timeout 3s and statement timeout 5s. These are statement/lock limits, not an end-to-end request deadline. Advisory key remains `(84386,0)` and is transaction scoped.

1. **Owner authorization:** account rows ascending `FOR UPDATE` through `lockCurrentMainAdviser`, then singleton designation `FOR SHARE`; current active Adviser and exact current Main identity are rechecked.
2. **Draft creation:** owner authorization, insert draft, insert requirements, audit, commit. No advisory lock.
3. **Draft update:** owner authorization, target template `FOR UPDATE`, read requirements, revision/Draft checks, conditional template update, requirement replacement, audit, commit. No advisory lock. Activated requirements cannot reach replacement through this API.
4. **Activation:** owner authorization, target Draft `FOR UPDATE` and requirements read, exclusive advisory lock, previous Active `FOR UPDATE`, Historical transition retaining attribution, nonempty check, conditional target activation/revision update, audit, commit. Draft row precedes advisory lock safely because assignment only locks Active rows and all Main operations serialize on the same current owner account. Empty/failing activation rolls back the prior transition.
5. **New draft revision:** owner authorization, Active/Historical source `FOR UPDATE`, immutable requirement reads, insert independent Draft/requirements, audit, commit. **No advisory lock**: it neither changes the active pointer nor assigned snapshots, eliminating the former row/advisory cycle.
6. **Paper assignment:** Student account `FOR UPDATE`, active group `FOR SHARE`, exact membership `FOR SHARE`, shared advisory lock, Active template `FOR SHARE`, canonical cohort match, insert paper, read/copy that template's requirements, insert milestone snapshots, audit, commit. No active/matching template means atomic unconfigured creation. Fixed due/baseline/effective dates are copied without date shifting.
7. **Existing R1:** account/current-Main designation as applicable, paper group hint, active group `FOR SHARE`, Student membership `FOR SHARE`, submissions ascending `FOR SHARE`, paper `FOR SHARE` including assignment state, milestone `FOR UPDATE` for mutation, conditional revision update and audit. Submission-before-paper ordering remains intact.

This is inspected source order plus SQL-double evidence, not independent PostgreSQL concurrency proof.

## Enforcement boundaries and RT-B integration

PostgreSQL enforces identity FKs (including paper/template/requirement and same-milestone attempt identity), uniqueness, snapshot/attribution completeness and type-specific evidence shape. It does not prove Approved submission status, current Main authority, manual attempt eligibility/state/resolver matching, nonempty activation, lifecycle immutability or required assignment for every new paper.

Locked application transactions enforce those authority/lifecycle/assignment policies for current callers. No broad lifecycle trigger or parallel engine was added. No live application caller of the retained nontransactional `createResearchPaper` export was found; direct inserts in existing acceptance harnesses are not production callers. Recheck caller coverage when integrating RT-B; textual absence is not a reason to delete the helper.

RT-B must add locked request/return/resubmit/direct-verification transitions, eligible manual-type and Resolved-attempt checks, matching verifier/resolver/time attribution, pending resolution/supersession, mandatory Main-authored verification notes, and atomic audit. It must preserve request notes/history and Approved exact-paper evidence. Implement extensions preserving verification/baseline, shared type-aware completion and date-independent overdue semantics, consistent institutional aggregates, archived Main-only read access and bounded Tracker read APIs/interfaces. Existing completion/reporting remains manuscript-oriented and is not claimed to support manual completion yet.

**Integrated release boundary:** production service activation stays blocked until RT-B consumers and safe mutation paths are integrated and separately accepted for activation. No UI links expose template management here. Before enabling activation, exclude every incompatible older writable release/alias/direct deployment and coordinate migration/grants before compatible application publication. Older code can still insert unassigned papers or null-provenance milestones and cannot be made safe by these additive identity constraints alone. Do not enable activation by passing client input or changing provider configuration. Removing the fixed source guard is deliberate RT-B integration work, not authorization to publish.

Existing guarded operator source recognizes exactly the reviewed 30-entry history and intentionally refuses the pending 31-entry source. A separately scoped bounded 0030 operator/readiness procedure is required before execution; no existing upgrade/initializer may be replayed or widened implicitly.

## Minimum runtime privileges (not executed)

| Resource | Current RT-A requirement |
| --- | --- |
| `research_milestone_templates` | SELECT, INSERT, UPDATE (including row-lock privilege) |
| `research_milestone_template_requirements` | SELECT, INSERT, DELETE for Draft replacement; no UPDATE required |
| Template and requirement `*_id_seq` | USAGE for nextval |
| Existing users | SELECT and UPDATE on at least one suitable column for account `FOR UPDATE` locks |
| Existing main_adviser_designation, research_groups, group_members | SELECT and UPDATE on at least one suitable column for their locking SELECTs; retain existing scoped grants |
| Existing research_papers/research_milestones | Existing SELECT/INSERT/UPDATE and sequence USAGE as used; review added-column access if grants are column scoped |
| Existing activity_logs / sequence | INSERT and sequence USAGE for transactional audits |

Retain schema USAGE and existing submission read/lock privileges. No runtime DDL, grant option, anonymous/browser grants, Data API access or extra DELETE on historical milestone/template tables is required. Restrictive FKs need no new runtime REFERENCES grant. Final verification-attempt operational grants and its sequence privileges are deferred until RT-B establishes actual operations. Inspect actual target grants only under separate authorization.

## Validation and provenance

- `node --import tsx --test tests/rt-a-foundation.unit.cjs tests/r1-progress.unit.cjs tests/phase975-student.unit.cjs`: **26/26 runner entries PASS** (13 RT-A tests, 12 R1 tests, one Student action scenario file).
- RT-A contains 11 validation/behavioral tests executing Zod or actual service/repository/action code against a transactional Drizzle SQL double, plus 2 explicitly labeled schema/migration contract tests. The double snapshots/rolls back its in-memory rows and does not execute SQL constraints, real locks, PostgreSQL isolation or sequence behavior.
- Coverage includes first/replacement activation and preserved historical attribution, empty rollback, immutable requirements, stale writes, revision isolation, canonical/malformed/missing/mismatched cohort matching, fixed deadline/provenance copying, unconfigured creation, snapshot/audit rollback, Main/Student rechecks, new-record mutation denial at service/action/repository boundaries, retained legacy writes and uncertain creation guidance.
- Schema/migration assertions inspect composite identities, explicit state/type/null branches, immutable old definitions, replaced constraint and FK prerequisite order. They are not database behavioral tests.
- The first combined run exposed one VM Error-realm fixture issue and three expected historical operator failures on the 31-entry source. The fixture now shares Error identity; historical checks use an isolated exact starting-SHA journal/first-30-migration view (the same journal used as HEAD during RT-A.1 validation). A new assertion verifies the real operator still refuses 0030. No operator pin or execution guard changed.
- One cumulative `node node_modules/typescript/bin/tsc --noEmit --pretty false`: **PASS**.
- Focused ESLint across the 18 affected source/test files: **PASS**, no diagnostics.
- Offline `drizzle-kit check`: **PASS**. Subsequent offline `generate`: **No schema changes, nothing to migrate**; no 0031 artifact.
- Documentation references: **PASS**, 42 local links and 6 heading anchors across the three affected documents. Migration preservation: **PASS**, all 60 earlier SQL/snapshot files byte-identical to HEAD and the original 30-entry journal prefix unchanged. Final SQL has the same 42 statements as offline generation, with only the required supporting-UNIQUE/FK order correction. Tracked `git diff --check` and all new-file whitespace checks: **PASS**.

## Required real PostgreSQL cases — NOT TESTED

These are cases for separately authorized isolated/operator work, not commands to run now:

1. Apply only 0030 from exact reviewed 30-entry pre-state using a distinct approved operator; verify 31-entry ledger, exact installed catalog/FK targets/order, restrictive deletes, prior-table/index/constraint/row/audit/sequence/ACL preservation and old verified/unverified manuscript rows. Confirm no seed/backfill and durable independent readback.
2. Insert Draft/Active/Historical attribution tuples: correct shapes pass; missing/partial/wrong-state attribution fails. Execute first/replacement/empty activation with audit failure rollback and one-active uniqueness enforcement.
3. Exhaust paired verifier/time presence with manuscript submission/manual-reference combinations: only complete legal unverified/verified shapes pass; manual submission and manuscript manual-reference combinations fail. Confirm foreign-paper evidence rejection remains intact.
4. For two papers/templates/requirements, test correct and wrong-template assignment, null/partial provenance, duplicate paper/requirement, unknown template and restrictive historical deletes. Document that a legacy null-provenance insert on an assigned paper needs controlled-writer enforcement.
5. For two milestones/attempts, accept a same-milestone current reference; reject nonexistent/other-milestone references. Test Pending uniqueness and all state/requester/resolver/time/reason/verification-note permutations, including whitespace reasons, direct Main Resolved with null requester and Superseded preservation.
6. Use independent connections and bounded barriers for assignment-before-activation and activation-before-assignment: observe one coherent template/snapshot set or unconfigured creation, never a mixed set. Race two activations, revision against assignment, draft update against activation, and injected audit failure. Assert bounded completion and no former revision/advisory deadlock.
7. Race account deactivation/role change/Main replacement, membership removal and group archival against consequential writes. Verify either authorized serialized success or denial, correct lock order and atomic history. Retain separate submission-before-paper decision races.
8. Under the actual non-owner runtime role, verify only required grants and row-lock prerequisites; verify no DDL/exposure/default-grant widening and disabled Supabase Data API. Test uncertainty via independent durable inspection, never automatic mutation retry.

Browser/device/hosted acceptance, operational request transitions and these database/concurrency cases remain NOT TESTED. No additional functional policy decision is required for this local correction; operational authorization and integrated-release acceptance remain separate.
