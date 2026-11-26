# WP2-B2 — shared Group–Adviser messaging backend

November 24, 2026. **Local implementation PASS / ready for owner closure review.** Entry branch `feature/development`, HEAD `d906dea8228cbc3267859d7864400463519dec7a`, three commits ahead, empty index, 12 existing pending paths. Eight B2 files are added; final inventory is 20 paths (six modified, 14 untracked), empty index. All 12 incoming paths, including the three protected owner documents and B1 artifacts/tooling, are preserved byte-for-byte. No persistent development or hosted database operation, migration replay against development, UI change, staging, commit or publication.

Protected-document SHA-256 values, identical before/after:

| Document | SHA-256 |
| --- | --- |
| `docs/MASTER_CONTEXT_UPDATED.md` | `4C01A6226CED44037DAE6E3712FE4C180F950D7E0381D9A450C946C2EF0BE44A` |
| `docs/SOURCE_OF_TRUTH_UPDATED.md` | `AD10B5E6CF125A81E58751AF0FE0AAD7DD436829ED817B41B5CBF5657EB4105E` |
| `docs/THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md` | `D830D51890ED8BEC6BE8170792E08D9813D6C2C0370E1ABF04BCF5D289A2EAC8` |

Added files: `lib/actions/group-message.action.ts`, `lib/repositories/group-message.repository.ts`, `lib/services/group-message.service.ts`, `lib/validations/group-message.ts`, `types/group-message.ts`, `tests/wp2b2-group-messages.unit.cjs`, `tests/wp2b2-group-messages.postgres.cjs`, and this handoff. No existing application source is modified.

## Operations and shared contract

All six exports in `lib/actions/group-message.action.ts` accept an unknown input and delegate to the authenticated, strictly validated service in `lib/services/group-message.service.ts`. Repository access is server-only, rechecks current database authority on every request, and has no unchecked insert, edit or delete API. No private response cache or cache invalidation workflow is introduced.

| Action | Input | Successful data |
| --- | --- | --- |
| `listMessageConversationsAction` | `{ limit?, offset? }` | `{ conversations, nextOffset }` |
| `getMessageConversationAction` | `{ groupId }` | Conversation details and capabilities |
| `getRecentGroupMessagesAction` | `{ groupId, limit? }` | Chronological messages, `olderCursor`, `hasOlder`, `updatesCursor` |
| `getOlderGroupMessagesAction` | `{ groupId, before, limit? }` | Chronological messages, `olderCursor`, `hasOlder` |
| `getGroupMessageUpdatesAction` | `{ groupId, cursor, limit? }` | ID-ascending messages, next `cursor`, `hasMore`, current conversation capabilities |
| `sendGroupMessageAction` | `{ groupId, requestId, content }` | Confirmed persisted message |

Results are `{ success: true, data }` or `{ success: false, kind, message }`. Failure kinds: `invalid`, `denied`, `unavailable`, `unconfirmed`, `duplicate`, `busy`, `limited`. Failures contain no message history, SQL, credentials or internal exceptions. Sender identity/role and timestamps cannot be supplied in payloads. Authentication comes from the existing current-account/session boundary; fresh account role, activity and Student verification are checked under transaction locks as well.

Serializable DTOs are in `types/group-message.ts`. Conversation details contain `groupId`, `name`, `strand`, `section`, `canRead: true`, `canSend`, `sendDeniedReason`. No participant directory is exposed. Full messages contain only `id`, `groupId`, `senderId`, `senderName`, `content`, `createdAt`. Sender display names are current account names; historical roles/leadership are deliberately omitted because the table has no role snapshot. Timestamps are UTC strings with **six fractional digits**, produced in PostgreSQL without a JavaScript Date round trip.

Conversation lists include active authorized groups with no messages, deduplicate multiple assignments, and return a latest-message **preview** of at most 160 PostgreSQL characters. Preview objects have a `preview` field instead of `content`; do not merge them into full message history. Ordering uses latest creation time descending, greatest message ID descending, then group ID ascending; no-message groups follow activity groups. Default page size 30, maximum 50; list offset is bounded at 100,000. Lists are live, not a frozen snapshot: concurrent activity/authority changes may reorder or shorten pages. Refresh the list on resume; do not treat list offsets as message-history cursors or infer unavailable group counts.

## Current authorization and locking

- Current eligible institutional Main Adviser: read/send across active groups. Historical `research_groups.adviser_id` confers no messaging authority.
- Eligible Co-Adviser: read/send only while at least one **open** assignment on a Submitted/Under Review submission maps through its paper to the group. Completed/closed assignments are historical and confer no access. Losing one of multiple assignments leaves access until the final qualifying assignment closes. This grants only group messaging, not broader review/document authority.
- Eligible current Student member: read. Sending reuses `managedGroupAuthority` and `eligibleGroupStudent`: current eligible leader or effective independent messaging delegation, active managed group, eligible current leader present. Ordinary, Legacy and vacancy Students cannot send. The existing WP2-A delegation service alone owns the two-additional-sender cap; no second cap system is added.
- Removed/unrelated Students, inactive/pending Students, unassigned Advisers, Admin and Panel: denied. Archived groups are unavailable. Stored independent grants, tasks, PDFs and Notes are unchanged.

Lock order: account hints → required accounts in ascending ID order → Main singleton SHARE → groups ascending → memberships → qualifying assignment rows SHARE. Sends use UPDATE account/group locks; reads use SHARE. The current Main account is included so existing Main-led assignment cancellation/official-decision transactions serialize without modifying their workflows. Co completion also locks the Co account; designation replacement is held by the singleton lock. Existing account updates, membership removal, leadership/delegation changes and group archival conflict with these same locks. A changed Main hint or newly discovered member account fails closed instead of acquiring late account locks in reverse order. Lock/statement timeouts are 3/5 seconds; a contended operation may require a refresh. Locking the current Main and member accounts is deliberately conservative and can serialize sends across groups; no high-throughput claim is made.

Revocation committed before the next authorization prevents that send/read. A send already holding valid authority may commit before a later revocation obtains its locks. Revocation does not erase messages already legitimately received. No existing assignment-writer adjustment was necessary; the focused PostgreSQL checks exercised their actual transaction scopes.

## Pagination and late commits

History cursor: `{ groupId, id, createdAt }`, with canonical `YYYY-MM-DDTHH:mm:ss.ffffffZ`. Strict `(created_at, id) < (cursor timestamp, cursor ID)` predicates preserve microseconds and equal-timestamp tie order. Recent/older defaults are 30, maximum 50; fetch one extra row for continuation. Every page is independently authorized and group-bound. Message history never uses unrestricted offsets.

Updates cursor is separate: `{ groupId, afterId }`. **Every application send must lock the group UPDATE before allocating its serial ID and hold the lock through commit.** Reads hold the same group SHARE lock through message selection and watermark capture. Therefore a same-group lower-ID uncommitted application message cannot be overtaken by a later acknowledged watermark. Global ID gaps from other groups and rollback are harmless. `now()` remains transaction-start time: a later commit may have an older timestamp, so the history tuple must never become the updates watermark. No arbitrary overlap window is used.

This guarantee depends on all writers respecting that protocol. Future import/operator/direct SQL writers or explicit IDs must not silently bypass it. Existing B1 schema is unchanged; this is an application persistence guarantee, not a database trigger or a claim that serials inherently represent commit order.

B3 must:

1. Load recent history and retain its `updatesCursor` and separate `olderCursor`.
2. Request updates with the last successfully received updates cursor. Merge full messages **by ID**, then display by full-precision UTC `createdAt` string and numeric ID. Do not truncate timestamps for comparisons.
3. Drain `hasMore` immediately using each returned cursor before waiting for the next normal poll. More than one page of messages must not be discarded.
4. Advance the updates cursor only from successful updates responses. **Do not advance it from a send acknowledgement or an older-history result**; other unseen messages may precede the acknowledged send ID.
5. After a temporary read failure, keep the cursor unchanged and retry retrieval, never an insert. Reconcile on reopen/resume; do not replace an existing cursor with a fresh recent-window maximum and skip an accumulated burst.
6. Clear private state and cursors on logout/session expiry/access denial. Do not display a cached private-content fallback when authority is unavailable. A later independently authorized session starts a new recent/history load.

## Validation, sending, retry and abuse protection

Strict schemas live in `lib/validations/group-message.ts`. Positive PostgreSQL integer IDs, bounded integer limits/offsets, UUID request IDs, exact group-bound cursors. Text is preserved as supplied, including meaningful internal/edge spaces and line breaks. Unicode code-point length matches PostgreSQL `char_length`; maximum 2,000, no silent truncation. Blank, NUL, malformed UTF-16 and disallowed controls are rejected. The repository also checks PostgreSQL's actual POSIX whitespace/length predicate before insertion. HTML-looking text is stored literally; **B3 must render escaped plain text**, never `dangerouslySetInnerHTML` or HTML/Markdown execution.

Server rate limit: **120 admitted send attempts per authenticated sender per fixed database-clock 15-minute window, across all groups**. Reuses `consumeAuthBuckets` and the existing counter table with a separate SHA-256 namespace; no new secret/config/dependency/table or local auth-limit bypass. Atomic counters work across server instances. Failed persistence can consume an admission; fixed windows permit a boundary burst. This is lightweight abuse control, not spam/content moderation. Normal message text is never logged or stored in the rate buckets.

One in-flight send per account per server process; a bounded process-local request-ID registry retains attempts for ten minutes (maximum 2,048 entries, fails busy while full). It stores no text. Same request ID is rejected as already attempted; a deliberately new request ID may send identical content. This prevents common double-click/in-flight duplicates on the same process, **not durable or cross-instance exactly-once delivery**. A process restart, expiry or different instance can accept the same request again.

`success` confirms the saved message. `invalid`/`denied`/`limited` are confirmed rejection without insertion. `busy` rejects this new attempt while another may be pending. `duplicate` means an earlier attempt exists, not that its result was successful. `unconfirmed` means persistence/commit acknowledgement is uncertain; reconcile history and let the user explicitly decide whether to resend. Do not automatically retry a send after transport failure, `duplicate` or `unconfirmed`. The approved five-column schema has no durable idempotency key; reconciliation cannot prove exactly once by matching text because intentional duplicate text is valid. B3 must disable duplicate submission while pending, preserve the draft on uncertain outcomes, and not invent a definitive saved/not-saved state.

## Privacy, retention and verification

The inspected application deactivates accounts and archives groups rather than hard-deleting them. No authorized account/group hard-delete application path was found. B1 DELETE RESTRICT history remains appropriate; removal/reassignment do not delete messages. No retention-policy redesign or deletion workaround. Ordinary message content is not duplicated into Admin Activity Logs; existing non-content leadership/assignment audit writers remain intact.

Executed locally:

- `node --import tsx --test tests/wp2b2-group-messages.unit.cjs`: **5/5 PASS**, covering validation, precision, WP2-A interpretation, action/service boundaries and duplicate/busy/uncertain/rate outcomes. Uncertain commit acknowledgement is simulated here, not an injected real network loss.
- `node --import tsx tests/wp2b2-group-messages.postgres.cjs`: **13/13 real PostgreSQL scenarios PASS** on the existing guarded R2 cluster, a newly named disposable database, with all 26 migrations applied only to that empty test target. Actual application services/repositories run with a synthetic session boundary. Includes full role matrix, no-message/deduplicated scoped lists, correct sender/content/timestamp, 2,000 astral code points, 67-row same/microsecond history pagination, early-start/later-commit reconciliation, blocked polls behind uncommitted writers, multi-page bursts, both revocation/send orderings, leader replacement/vacancy, actual Co cancellation scopes, membership removal, Main reassignment, concurrent persistent rate admission and no content in audit logs.
- Current-source TypeScript: **471 files, zero diagnostics** (ignored test-result copies excluded). Targeted ESLint and tracked/new-file whitespace checks PASS. No broad historical/browser/upload suites repeated. PostgreSQL checks already exercise the affected leadership/delegation/removal/assignment authorization regressions.

The disposable cluster is returned to its initially stopped state. Persistent development fixtures/messages and research records were not touched. Existing B1 migration/source guards remain unchanged. Preview tooling still pins the earlier migration history; historical `s32-main-adviser` testing retains its unresolved repository-import limitation. Neither is claimed as passed or repaired. Installed-PWA, actual Next.js authenticated UI, hosted acceptance and Production readiness are not verified in B2.

## B3 boundary

Both future dedicated Student/Adviser Messages pages and the persistent quick shortcut must consume these same six actions and shared DTOs. Student direct group selection, Adviser bounded group selector, chronological history and send capabilities must agree. Use one coordinated poller per dashboard instance: approximately five seconds only while active, immediate refresh on open/resume, hidden-tab pause, none while shortcut closed, and no duplicate page/shortcut polling. Follow the cursor/retry/privacy rules above. No sidebar, Messages page, floating launcher, polling hook or Coming Soon label is implemented here. B3 and any hosted migration/publication require separate authorization.
