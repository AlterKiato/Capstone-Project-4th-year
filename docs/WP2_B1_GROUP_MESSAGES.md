# WP2-B1 — messaging schema and local migration

**B1 PASS / ready for local closure**, November 24, 2026. Branch `feature/development`, entry HEAD `d906dea8228cbc3267859d7864400463519dec7a`. B2/B3 are not implemented. This checkpoint does not publish or activate messaging.

## Persistence contract

One shared history per existing research group; no separate conversation or participant table.

| Column | PostgreSQL type | Contract |
| --- | --- | --- |
| `id` | `serial` / integer | Primary key, non-null |
| `group_id` | integer | Non-null FK to `research_groups.id`, DELETE RESTRICT / UPDATE NO ACTION |
| `sender_id` | integer | Non-null FK to `users.id`, DELETE RESTRICT / UPDATE NO ACTION |
| `content` | text | Non-null, `char_length` 1–2,000 and at least one non-space character under PostgreSQL POSIX space classification |
| `created_at` | timestamp with time zone | Non-null, database default `now()` |

One nonunique btree index: `group_messages_group_created_id_idx (group_id, created_at, id)`. The primary-key index is implicit. Stable chronological history uses the pair `(created_at, id)`; tied timestamps are valid. No attachment, receipt, unread, presence, edit, deletion or speculative idempotency columns. Plain text is stored, not sanitized HTML; future UI must render it as text.

The inspected application deactivates accounts and archives groups; no authorized hard-delete path for either was found in application services/repositories/actions. Restrictive FKs match existing historical-data conventions and preserve sender/group identity. Membership removal, leader changes, revocation and Adviser reassignment do not cascade into message history. Any future hard-deletion/erasure policy requires a separate decision; no lifecycle redesign or immutability trigger was introduced. B2 must expose no ordinary message update/delete operations.

## Applied local migration

- Drizzle-generated `db/migrations/0025_group_messages.sql`, `db/migrations/meta/0025_snapshot.json`, and appended journal entry 25. Only the new table, its constraints/FKs and one history index are created.
- SQL SHA-256: `396a4e834f22f79203c30c44737a7874f0cf654854970913c959f0f30b93f4f3`.
- Complete reviewed source digest: `ff4a47939631f7a30291ebe03d6a64e6286eec3e17d66dbdd6bca53c0be52ce2`.
- Existing guarded runner extended with `--group-messages`; no new migration framework. Both the historical 25-entry source prefix and the complete 26-entry source are pinned. The completed A2 step retains its prefix contract and cannot replay against the installed ledger. The A2 schema test now verifies its historical prefix rather than requiring later approved appends to be absent.
- Verified local target: `::1:5432/thesishs_ai`, actor/login/owner `postgres`, database OID `16387`, cluster ID `7652422818440234372`. Existing exact target digest, loopback/DNS, catalog, quiescence and backup guards were retained.
- Ledger **25 → 26**; only `0025` applied using the supported Drizzle ORM migrator. No historical replay, direct schema SQL or `drizzle-kit push` against development.
- Private backup receipt: `wp2b1-0025-45b977db7df34a8b82e5dba2145bdcef`. ACL, inventory, full archive decoding and SHA-256 checks PASS; 142,768 bytes, SHA-256 `c950762131f0a97d7e5044bfa3c2660ee267839cc129484f18373e88b150c720`. Restore test not performed. Archive/evidence remain outside the repository; no credentials or private record contents are included here.
- Transactional post-check, independent reconnect and separate read-only `--verify-installed` run PASS. New table empty; required columns, defaults, PK/FKs, content CHECK and ready/valid history index verified.

## Record preservation and verification

Current pre/post counts: users **10**, groups **13**, memberships **5**, papers **19**, submissions **38**, tasks **2**, notes **2**; messages **0**. Fingerprints covered all existing snapshot columns, including current leadership/delegations, and every existing table. Existing IDs, sequence definitions/values, catalog objects, privileges and earlier ledger entries were compared and preserved. Counts were freshly captured after owner WP2-A acceptance; historical counts were not assumed.

Focused offline checks cover schema/export/metadata agreement, unchanged earlier SQL/snapshots, exact new migration, history index, and step/source/target/ledger rejection. Actual PostgreSQL checks ran only in a newly named database on the existing guarded `127.0.0.1:55439` disposable cluster: blank/whitespace/null/oversized content rejection, 2,000-character acceptance, FK rejection/restrictive deletion, database timestamps and deterministic same-timestamp ordering PASS. Test-only assertions were corrected for driver timestamp representation and restrictive-delete SQLSTATE; no schema correction was needed. The cluster was restored to its initially stopped state. No development fixtures or sample messages were created.

Current-source TypeScript: **466 files, zero diagnostics**. Targeted lint and whitespace PASS. No historical browser/upload/concurrency suites were rerun. Existing blocked `s32-main-adviser` import and Preview migration-source discrepancy remain unresolved and are not passing results. Protected owner documents remain byte-for-byte unchanged and unstaged. No commit, push, hosted operation or B2/B3 implementation occurred.

## B2 handoff — requires separate authorization

- **Authorization:** derive actors from existing current-account/session checks. Reuse `eligibleGroupStudent` and `managedGroupAuthority` in `lib/auth/group-permissions.ts`, current Main designation checks/locks, and existing Co-Adviser assignment scoping through submission → paper → group (`co-adviser.service.ts` / `co-adviser.repository.ts`). Do not infer current authority from historical `adviser_id` or old assignments. B2 must resolve and test which current assignment states grant group conversation access; do not automatically widen existing review scope.
- **Reads/listing:** eligible current Student members may read, including ordinary read-only members. Current authorized Main/assigned Co-Advisers may read/send. Removed members/unassigned Advisers lose access. Admin/Panel gain no automatic access. Authorize every conversation-list/history/poll request and bound page sizes; never expose unrelated message text or private account fields.
- **Sending:** transactional current account, membership, mode, eligible leader, independent effective Send Messages flag and current Adviser assignment checks. Legacy/vacant groups do not allow Student sending. Reuse account-before-group lock ordering and the group serialization point; no duplicate participant/permission system. The two-additional-sender cap remains owned by WP2-A delegation services.
- **Older history:** use a validated, group-bound cursor with a strict tuple predicate and deterministic `(created_at, id)` ordering. Preserve database timestamp precision in cursors; JavaScript `Date` serialization can discard PostgreSQL submillisecond precision. Do not accept a client actor or trust cursor contents as authorization.
- **Incremental polling:** timestamps and sequence IDs are not transaction commit order. `now()` is transaction-start time; a long/blocked transaction can become visible after a poll has observed a later tuple. A simple maximum-visible `(created_at, id)` cursor, or a fixed overlap window alone, cannot guarantee no omissions. B2 must choose/test a completeness strategy before shipping: for example, all group sends serialized before ID allocation plus a separate ID-based incremental reconciliation cursor. Timestamp order can still differ under serialized writers. Do not silently treat the history cursor as a safe commit watermark.
- **Validation/retries/abuse:** enforce plain text, nonblank content and the 2,000-character database contract server-side, including a deliberate Unicode-length/whitespace rule. Bound payloads and sending rate using existing patterns. Prevent duplicate client submissions and return confirmed IDs. The five-column schema has no durable request key: after a lost commit acknowledgement, refresh/reconcile and report uncertainty rather than blindly retry or deduplicate legitimate repeated text. Persistent cross-process exactly-once retry guarantees would need separately approved design; do not invent them.
- **B3 context retained:** Student/Adviser Messages pages; Adviser desktop split panel and mobile conversation/chat views; persistent quick messaging shortcut coordinated with the AI launcher; shared full-page/shortcut logic; approximately five-second active polling, none while shortcut closed. These are requirements for later authorized work, not B1 functionality. Existing Coming Soon labels are unchanged.

Before any hosted publication, separately reconcile the Preview migration source still pinned through `0023`, including both `0024` and `0025` and the corresponding approved hosted target procedure. Do not weaken the pin or change hosted manifests in B1.
