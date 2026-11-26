# WP2-B3.2A ? persistent unread schema and backend

November 25, 2026. **PASS for approved local backend scope.** Owner acceptance and notification UI are NOT TESTED / NOT IMPLEMENTED. Earlier B3.1/B3.2 proposed acceptance statements are design requirements, not execution evidence. B3.1 owner acceptance remains pending.

## Schema and migration

Migration: 0026_group_message_read_states.sql. SQL SHA-256: 23ede5ac127ff0f6e3a91cfce73f9161cde921b1419b77008c362d08804d8af9. Complete 27-migration source/snapshot/journal pin: 52c6185364f22037749afd2a24273dec19396498d196aa1cfb5b7e0f3d45e55a.

Table group_message_read_states: user_id integer NOT NULL, group_id integer NOT NULL, nullable last_read_message_id integer, updated_at timestamptz NOT NULL DEFAULT clock_timestamp(). Composite primary key (user_id,group_id). NULL is before the first message, including an empty conversation. Positive-position CHECK plus composite FK (group_id,last_read_message_id) -> group_messages(group_id,id) rejects missing/cross-group positions. User/group/position FKs CASCADE disposable metadata rather than adding hard-deletion restrictions. Existing message history restrictions are unchanged. Direct message deletion is not an application feature; imports/deletes/operators must maintain read-state invariants.

The narrowly necessary unique (group_id,id) constraint/index on group_messages supports the composite FK and indexed ID range counts. Read-state group_id index supports group-scoped cleanup; recipient summaries use the primary key. No per-message receipts, queues, triggers, Realtime, dependencies, institutional notification copies or private-text audit events.

Generated snapshot/journal match the schema. Only new migration 0026 was reordered so the referenced unique key exists before its FK. Prior SQL/snapshots are unchanged. Explicit migration table locks exclude message/authorization mutations while capturing the rollout baseline.

## Reading and lifecycle policy

One shared predicate implements the existing B2 reading policy: active eligible current Student members; eligible current institutional Main Adviser; active Co-Adviser with at least one open assignment on a Submitted/Under Review submission in the group and an eligible Main. Active Legacy, ordinary and leadership-vacancy Students retain reading/unread rights. Sending authority remains independent and unchanged. Admin/Panel/unrelated/removed/inactive participants receive no private unread information.

Unread = authorized group messages with ID greater than that recipient's position, excluding their own sender ID. Sending, summaries and all six existing conversation/history operations never acknowledge messages. A missing baseline fails unavailable instead of lazily marking history read or presenting a false zero.

Rollout initializes every current authorized relationship to the locked group's maximum committed ID (NULL for empty groups), preserving history without an artificial backlog. Transactional reconciliation inserts only new relationships, retains valid existing positions and deletes metadata for lost reading access. Rejoining starts at the new authorization watermark. Removing one of multiple eligible assignments preserves the existing cursor. Leadership/delegation changes alone do not reset state.

Narrow metadata hooks cover current membership add/remove; group creation/archive/reactivation; Main designation replacement; Admin account role/activation updates; successful Student email verification; Co assignment create/cancel/completion and official-decision closure. Current authorization/business rules and existing audit transactions are retained. Unused legacy raw membership/account/status helpers have no current runtime callers (source reference check); future writers/imports must use the transactional paths and preserve this lifecycle contract.

## Actions and DTOs

- getGroupMessageUnreadSummaryAction({}): MessagingResult<MessageUnreadSummary>, data = { groups: [{ groupId, unreadCount }], totalUnread }. Counts only, including authorized zero-count groups. One authorized scope plus one set-based count query; no history loading or acknowledgment writes. At most 500 authorized groups; larger scopes fail unavailable rather than return a truncated total. Strict empty input rejects client reader identities.
- acknowledgeGroupMessageReadAction({ groupId, messageId }): MessagingResult<MessageReadAcknowledgment>, data = { groupId, lastReadMessageId }. IDs are bounded PostgreSQL integers. messageId 0 is the before-first sentinel; positive values must exist in that group. Database storage uses NULL for zero. Current caller identity/role/group eligibility is checked server-side. No other recipient state is returned.

Acknowledgment updates exactly the submitted valid position using an atomic greatest(existing,submitted); concurrent/out-of-order devices cannot move it backward. Duplicate/no-op updates preserve updated_at. A message arriving beyond the submitted position stays unread. The operation records an authorized acknowledgment, not proof of human reading. Structured invalid/denied/unavailable errors expose no database details.

## Concurrency

B2 still locks accounts ascending -> Main singleton -> groups -> memberships -> assignments; sends allocate IDs only after group UPDATE and hold that lock through commit. Reads and acknowledgments hold group SHARE. Numeric ID positions therefore remain safe despite timestamp backdating or global gaps. Monotonic row updates serialize concurrent acknowledgments.

Lifecycle mutations use existing account/designation locks, acquire affected group UPDATE locks in ascending order, then change read metadata. Co mutation paths now acquire the group before assignment-row locks, preventing group/assignment lock inversion with B2. Main replacement's singleton UPDATE excludes B2 sends. No late account locks were introduced. New grants initialize before releasing the authorization transaction. Existing stale membership hints still fail closed; the race test confirms a subsequent authorized request sees the correct baseline and unread message. B2 lock/statement timeouts and conservative cross-group account serialization remain.

## Local execution evidence

Verified local identity: ::1:5432/thesishs_ai, actor postgres, existing pinned database/cluster identity verified by the established guard. Ledger **26 -> 27**, only 0026 applied through scripts/migrate-local-message-read-states.cjs. Source/target pins, unchanged historical ledger, quiet-session exclusion and table locks were checked. Independent reconnect verified the exact durable catalog and all 18 reader/group baseline rows.

Private backup ID: wp2b32a-0026-e57a697645c2450a8b6bdc3caaca28f3. Private ACL, SHA-256, PGDMP header, table/sequence inventory and full archive decoding PASS; restore testing NOT PERFORMED. Archive and private fingerprints remain outside the repository. All 30 pre-existing table row fingerprints, sequences, permissions and legacy catalog entries match before/after. Preserved counts include 10 users, 13 groups, 5 memberships, 19 papers, 38 submissions and 4 messages. No persistent fixtures, historical timestamp rewrites or hosted operations occurred.

The new local-only operator reuses established identity/catalog/backup helpers, validates exactly 27 source migrations and applies only index 26 through the ORM migrator. Older A2/B1 paths retain their pinned 25/26 prefixes; Preview source guards remain unchanged. It is a one-shot 26 -> 27 operator, not a command to replay after installation.

## Verification

- Focused offline/unit checks: **12 PASS, 0 FAIL**, comprising 4 new unread checks, 5 existing B2 checks and 3 B1 source/schema checks. The older optional B1 PostgreSQL scenario was SKIPPED; the actual new migration is exercised below.
- Final actual disposable PostgreSQL unread suite: **14/14 PASS**. Covers rollout/empty groups, incoming/own exclusion, read-only and denied roles, strict recipient/cursor validation, per-group acknowledgment and later arrivals, concurrent/out-of-order acknowledgment, independent-connection durability, membership/rejoining, overlapping Co paths/cancellation/completion/official closure, activation/archive, Main replacement/continuous Co access, leadership/grant preservation, actual FK/PK/catalog constraints, transactional grant/send race and rollback, and immediate Main baseline on new group creation. Uses real repositories/services and synthetic session boundary; no persistent development fixtures.
- Affected B2 actual disposable PostgreSQL regression: **13/13 PASS**, including roles, sending/revocation races, ordering/pagination, rate limit and privacy.
- TypeScript: **481 current-source files, zero diagnostics**. Targeted ESLint PASS without warnings. Drizzle check and tracked/new-file whitespace PASS.
- One redundant invocation from a waiting Windows start-helper command reached the cluster after shutdown and stopped with ECONNREFUSED before identity verification or fixture creation; this is not a passing test run. The independently executed final 14-scenario run passed before shutdown.
- Existing isolated loopback port-55439 test cluster restored to its initially stopped state. No new database test environment was introduced. Disposable databases remain isolated test artifacts.
- No browser suite/build/provider request/Preview acceptance rerun. Actual OTP-delivery workflow and hosted runtime grants are not established by these backend tests. Prior B1/B2/B3 evidence remains bounded by its original scope.

## B3.2B integration contract (not implemented here)

Use one dashboard/account-scoped summary owner. Poll the consolidated summary approximately every 15 seconds only while the authenticated document is visible and no Messages surface is active. Coordinate with the existing five-second active conversation cycle; refresh unread summaries after successful active updates/acknowledgments without duplicate page/shortcut polling. Suspend timers while hidden and refresh on resume.

Acknowledge only after the selected authorized conversation's latest message area has successfully rendered and is visible, with an explicit valid received message ID boundary. Drain hasMore update pages first; retain B2's separate ID update cursor and full-precision chronological history cursor. Do not use a timestamp, an outgoing-send receipt, older-history fetch or the server's newest-at-receipt value as an acknowledgment. Never advance beyond the intended rendered boundary. Another device may already have advanced the returned position. Refresh unread state after success. Do not treat opening a launcher, list loading or hidden polling as acknowledgment.

Clear recipient indicators and stale results on denied access, account/session changes or logout, using existing cleanup conventions. Clear private results on unavailable errors per B2; never invent zero counts on failure. Read-only Students receive indicators. No recipient read positions/Seen lists are exposed. Badges are in-app, not OS push. B3.1 dock and panel behavior must remain unchanged.

## Files and preservation

Exact B3.2A changed files (26):

- db/migrations/0026_group_message_read_states.sql
- db/migrations/meta/0026_snapshot.json
- db/migrations/meta/_journal.json
- db/schema/group-message-read-state.ts
- db/schema/group-message.ts
- db/schema/index.ts
- lib/actions/group-message.action.ts
- lib/repositories/co-adviser.repository.ts
- lib/repositories/email-verification.repository.ts
- lib/repositories/group-member.repository.ts
- lib/repositories/group-message-access.ts
- lib/repositories/group-message-read-state.repository.ts
- lib/repositories/group-message.repository.ts
- lib/repositories/research-group.repository.ts
- lib/repositories/research-supervision.repository.ts
- lib/repositories/user.repository.ts
- lib/services/group-message.service.ts
- lib/validations/group-message.ts
- scripts/migrate-local-group-leadership.cjs
- scripts/migrate-local-message-read-states.cjs
- tests/wp2b1-group-messages.unit.cjs
- tests/wp2b2-group-messages.postgres.cjs
- tests/wp2b32a-unread.postgres.cjs
- tests/wp2b32a-unread.unit.cjs
- types/group-message.ts
- docs/WP2_B3_2A_UNREAD_STATE_BACKEND.md

Branch/HEAD unchanged: feature/development at d906dea8228cbc3267859d7864400463519dec7a, three ahead / zero behind, empty index. Entry **85 paths (16 modified,69 untracked)**; final **100 paths (22 modified,78 untracked)** including this handoff. All 74 incoming paths outside the 11 explicitly edited incoming backend/schema/operator/test files retain identical SHA-256 values, including every B3.1 UI file, external-skill work and the three protected owner documents. No stage/commit/push/merge/deployment occurred.

Protected hashes unchanged:

- MASTER_CONTEXT_UPDATED.md: 4c01a6226ced44037dae6e3712fe4c180f950d7e0381d9a450c946c2ef0be44a
- SOURCE_OF_TRUTH_UPDATED.md: ad10b5e6cf125a81e58751af0fe0aad7dd436829ed817b41b5cbf5657eb4105e
- THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md: d830d51890ed8bec6be8170792e08d9813d6c2c0370e1abf04bcf5d289a2eac8

**Ready for separately authorized B3.2B local UI integration.** Hosted migration-source reconciliation/runtime grants remain separate before publication; no Preview schema/configuration was changed. Retain B2 process-local deduplication/ambiguous-send and history hard-deletion limitations. No B3.2B, B4 or WP3 work began.
