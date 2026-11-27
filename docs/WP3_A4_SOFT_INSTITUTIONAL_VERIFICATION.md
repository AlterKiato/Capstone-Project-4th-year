# WP3-A4 - Soft Institutional Verification

Date: 2026-11-27. Status: **CLOSED / PASS for the agreed local scope**. Codex implementation and essential verification, Copilot independent review and repository-level verification, defect correction review, and all seven owner browser acceptance checks are complete.

Branch: `feature/development`. HEAD: `3e0dc2266f7c51a2a24b27cb2d1922bff9300b59`. No staging, commit, push, deployment, hosted operation or WP3-B work.

## Implemented behavior

- Existing Admin User Management shows separate Email verification and Student-only Institutional verification statuses.
- Manage Account offers concise confirmation/revocation prompts, a confirmation timestamp in Asia/Manila, and the confirming Admin's name (ID fallback).
- Institutional status filtering combines with the existing name/email search, role filter and active-status filter. The current directory has no pagination; none was introduced.
- The existing notice structure uses the approved green feedback theme token for success; existing dialog errors retain red styling. Success messages are exactly `Institutional affiliation confirmed.` and `Institutional confirmation revoked.`
- The service derives the active Admin from the session and validates the target ID and boolean with Zod. The repository locks acting and target accounts in ID order, rechecks Admin authority and Student role, and commits the two status fields and Activity Log event in one transaction.
- Repeated requests with unchanged status do not update metadata or create events. Revocation clears both fields and retains prior events. The log actor is the acting Admin; the reviewed description identifies the target Student; the existing log timestamp records the event.
- Institutional status remains informational. Authentication projections, Google/OTP eligibility, permissions, research/group workflows, account role/status behavior and `updatedAt` are unchanged by these mutations. No automatic confirmation or backfill occurs.

## Exact changed files for this checkpoint

1. `db/schema/users.ts` - nullable timestamp and self-referencing Admin ID.
2. `db/migrations/0028_student_institution_confirmation.sql` - generated additive migration.
3. `db/migrations/meta/0028_snapshot.json` - generated schema snapshot.
4. `db/migrations/meta/_journal.json` - appended migration entry 28.
5. `lib/validations/user.ts` - institutional mutation validation.
6. `lib/repositories/user.repository.ts` - safe directory projection/Admin-name join, transactional status/event mutation, and role-reassignment integrity correction in both role-update paths; existing account inserts continue to omit these fields.
7. `lib/services/user.service.ts` - session-derived Admin authorization, validation and safe result messages.
8. `lib/actions/user.action.ts` - existing user-management Server Action integration.
9. `lib/validations/admin-activity.ts` - User Management event category and reviewed description format.
10. `components/dashboard/admin-users.tsx` - Student status/filter, Manage Account details and confirmation/revocation controls.
11. `components/dashboard/admin-users.module.css` - scoped green success notice and responsive filter layout.
12. `app/dashboard/admin/users/page.tsx` - serializable institutional fields for Student accounts.
13. `docs/WP3_A4_SOFT_INSTITUTIONAL_VERIFICATION.md` - this handoff.

All incoming unrelated work and all three protected project documents were preserved byte-for-byte against the checkpoint baseline. The Git index remained empty.

## Local migration result

`0028_student_institution_confirmation.sql` was generated with the installed `drizzle-kit generate --name=student_institution_confirmation`. It adds only two nullable columns and a `users` foreign key with `ON DELETE RESTRICT`. `drizzle-kit check` passed.

Migration SHA-256: `c472445bb5e3c2e58d22c49fc3abfa91b912b361efb54d439756304827726b9e`.

The initial execution was rejected by automatic approval review because attachment-based authorization was unavailable to that review. The owner then explicitly approved the local migration, backup and brief synthetic checks in chat. Execution proceeded only after that approval.

The regular Development target was freshly verified: loopback `::1:5432`, database `thesishs_ai`, login/owner `postgres`, database OID `16387`, cluster `7652422818440234372`, data directory `C:/Program Files/PostgreSQL/18/data`. All 28 existing ledger entries matched source; only 0028 was pending. No other database sessions were connected. The reviewed local email-development override contained no database/target overrides and was left unchanged.

The installed Drizzle ORM migrator applied only 0028 under the existing local transaction/backup safeguards. Ledger: **28 -> 29**. Independent reconnect confirmed installation. Existing row fingerprints across 32 tables, 12 users, and 22 sequences were preserved during migration, along with the existing catalog outside the new columns/FK. Both institutional fields were null for every existing user after migration.

Private backup ID: `wp3a4-0028-554b3fa1bd67456882b6d54259dfeaca`, under the existing `%USERPROFILE%\.thesishs-private-backups` directory, outside the repository. Archive: 156,002 bytes; SHA-256 `1a1c5fd002002f4a72291b8605978497731d561b88b682bb905c9b0fa2b9c036`. Private ACL, PGDMP header, table/sequence/ledger inventory and full archive decoding passed. No restore rehearsal was performed. Temporary password file was removed.

## Essential checks actually executed

| Check | Result and limit |
| --- | --- |
| Targeted ESLint on the eight affected TS/TSX source files | PASS |
| Focused TypeScript program covering the affected roots and their imports, with project options and no emit | PASS |
| Drizzle migration history check | PASS |
| Local migration, preservation checks and reconnect | PASS as described above |
| Actual repository functions against regular local PostgreSQL using temporary synthetic Admin/Student accounts | PASS: confirmation persisted across an independent connection; confirming Admin details retrieved; confirmation and revocation events recorded with actor/target/timestamp; revocation cleared both fields while retaining the earlier event; repeated requests produced no duplicate events; non-Admin actor/non-Student target rejected; all other synthetic Student fields stayed unchanged |
| Synthetic cleanup | PASS: both temporary accounts and their test events removed. Explicit user IDs avoided consuming the user sequence; the activity-log sequence advanced normally during these checks |
| Whitespace and source preservation | PASS; only the listed checkpoint files changed |

The synthetic source loader initially stopped before fixture creation due to filesystem-sandbox resolution restrictions. Running the approved check with the required filesystem access resolved that restriction. A subsequent check-only assertion expected a JavaScript Date where the PostgreSQL client returned a timestamp string; it was corrected to validate the timestamp value. Fixtures/events from that attempt were removed. The final check passed without application changes.

Private, ignored execution evidence and the focused check script are in `test-results/wp3a4/`: `preflight.json`, `migration-result.json`, `runtime-result.json`, `source-check.json`, and `check.cjs`. The check bundles the actual repository with a verified local Drizzle connection; repository mutation behavior is not mocked. It does not exercise real session cookies, authenticated Server Action transport, or browser UI.

## Independent review, correction and local closure

The established capstone-centered two-agent workflow is complete for this scope: Codex implemented the feature and performed essential checks; Agent 2 (GitHub Copilot) independently reviewed and reproduced the repository-level functionality; Codex corrected the identified defect; Copilot independently reviewed and accepted the correction; the owner completed browser acceptance.

| Evidence class | Closure result |
| --- | --- |
| Codex implementation and essential local verification | PASS, including successful local application of `0028_student_institution_confirmation.sql` and the checks recorded above |
| Copilot independent source review | Completed review of authorization, transaction boundaries and data integrity; identified stale institutional confirmation during Student role reassignment |
| Copilot independent repository-level runtime verification | Independently reproduced the institutional confirmation/revocation functionality; this is repository-level evidence, separate from browser acceptance |
| Codex role-reassignment correction and focused runtime checks | PASS for all three requested scenarios through both `updateManagedUserForAdmin` and `updateUserRole` using synthetic records in the verified local Development database; targeted lint and whitespace checks passed; fixtures were removed |
| Copilot independent correction review | Reviewed and accepted the correction |
| Owner browser acceptance | **7/7 PASS**, as reported by the owner, covering confirmation, persistence, filtering, Activity Logs, revocation and preservation of Student access. This is owner-executed acceptance, not Codex browser automation |

The confirmed defect left `institutionConfirmedAt` and `institutionConfirmedBy` intact when a confirmed Student became a non-Student, allowing stale confirmation to reappear upon return to Student. Codex corrected both role-update paths in `lib/repositories/user.repository.ts`: departure from Student clears both fields atomically with the role update; returning to Student remains unconfirmed; an update retaining the Student role preserves confirmation exactly. Existing authorization, account status, role-change restrictions and Activity Log behavior were retained. No additional migration or constraint was introduced. Focused correction evidence is retained privately in `test-results/wp3a4-role-fix/`.

Copilot review/runtime results and the owner's seven-check acceptance are recorded from the owner's closure instruction; Codex did not independently rerun those activities. Codex's own evidence remains limited to the implementation and focused checks documented here. Broader authentication/database/browser suites and a full build were not repeated.

Institutional confirmation remains informational. Confirmed and unconfirmed Students retain identical existing permissions; confirmation is not an authentication, email-verification or research-access gate.

WP3-A4 is closed for the agreed local scope only. This documentation closure did not repeat tests or audits, modify application code, reapply migrations, stage, commit, push or deploy. All three protected project documents and unrelated work remain preserved. No hosted or Production acceptance is implied, and WP3-B has not begun.
