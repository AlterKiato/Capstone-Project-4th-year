# WP3-A3.1 — Disposable PostgreSQL verification

Date: 2026-11-27. **Overall: PARTIAL PASS.** Migration and PostgreSQL contracts passed. Actual authenticated Next.js transport remains blocked after a bounded browser run failed at the password-login/current-account stage. No WP3-A2 application defect was established or corrected. This does not establish real Google acceptance or authorize WP3-A3.2.

**Follow-up:** the F1 section below records the newer core-transport PASS and the remaining browser/provider limits. The original checkpoint above is historical.

## Target and migration evidence

- Target: `127.0.0.1:55439`, database `wp3_a31_6524c0cef21a44c58a58842941ed2193`, role `r2_disposable`, database OID `32573`.
- Existing local disposable PostgreSQL 18 cluster: `test-results/r2/pgdata`, system identifier `7706835794155776020`. SQL identity, loopback-only listen address, data directory, postmaster PID/start time and local process were checked. This was separate from the normal PostgreSQL service on port 5432. No tunnel or hosted target was used.
- The unique name was absent before creation and excluded from configured targets. Connections used explicit test configuration. Environment files were parsed only for target exclusion, never loaded into test processes. No role/grant changes were made.
- Actual source migrations `0000` through `0026` established a 27-entry baseline using the installed Drizzle migration engine. Canonical roles, seven representative users, a research group, membership and activity were seeded before `0027`.
- The installed postgres-js Drizzle migrator applied `0027_google_auth.sql`. Final ledger: **28 entries**, all hashes/timestamps checked against source. Migration hash: `41e04fb53445c5cde83454038a596fe6b97f95a46a7493e96f516bdc6b5781e9`.
- All 31 prior public-table fingerprints and existing column definitions were preserved, accounting only for the new `google_subject` column. Seven original password hashes, roles, active flags and OTP states were unchanged; all seven Google subjects initially were null. No institutional-confirmation fields appeared.
- A first disposable database was discarded after a test fixture passed a JavaScript Date directly to raw postgres-js SQL. It was safely dropped and the complete chain was replayed in the final target. No historical migration, journal or schema was manually repaired.
- Service/repository runtime and migration connections independently verified the same database OID, role, local server and cluster. Independent identity verification of the **Next.js application's** connection was planned but not reached; process configuration and its launcher were pinned to this target.

## Verification matrix

PostgreSQL runners passed **18 focused groups** (15 main, 3 additional). They exercised real source services/repositories and real transactions. Next request cookies/headers used AsyncLocalStorage doubles; Google responses were controlled through the existing private test seam. These are database integration results, not browser or Google-provider acceptance.

| Contract | Status | Evidence / boundary |
| --- | --- | --- |
| Full baseline and actual `0027` application | PASS | 27 → 28 ledger entries; no manual schema/journal alterations |
| Existing data, password hashes, roles and OTP preservation | PASS | Seven representative users; all prior table fingerprints preserved |
| Nullable, unique, case-sensitive Google subject | PASS | Multiple nulls accepted; duplicate rejected with `23505`; case variants coexist |
| Attempt columns, indexes, checks and foreign key | PASS | Catalog inspection; invalid scope/digest/lifetime/role rejected with `23514`, foreign key with `23503` |
| Link → subject login → unlink → password fallback | PASS | Real services and persistence; provider email changes do not change account email; removed subject cannot log in |
| Same subject, concurrent different accounts | PASS | Independent transactions; exactly one committed association and success audit |
| Same account, conflicting association/initiation | PASS | Real row-lock wait; established association cannot be overwritten |
| Concurrent single-use callback consumption | PASS | Independent backend connections and `pg_blocking_pids`; one claim succeeds, replay cannot claim |
| Browser/session binding and encrypted context | PASS | Persisted attempt binding rejected on mismatch; temporary context encrypted |
| Attempt expiry and bounded cleanup | PASS | Expired attempt cannot be consumed; 32 of 40 expired rows removed, 8 remain; all 3 valid rows retained |
| Locked final checks after deactivation/role change | PASS | State changes win verified row-lock waits; linking rejected without success audit |
| Locked login after Google association removal | PASS | No session callback runs after removal wins the account lock |
| Unlink invalidates outstanding linking attempts | PASS | Callback paused at provider seam cannot restore the association |
| Link/unlink and audit rollback atomicity | PASS | Controlled pre-commit failure rolls back both identity mutation and success audit |
| Google eligibility and OTP policy | PASS | Admin, Adviser, verified/grandfathered Students admitted; pending Students, inactive users and Panel rejected; Google does not set email verification |
| Password and Student OTP service operation | PASS | Pending session creation denied; real OTP persistence/confirmation restores password eligibility; delivery captured in memory |
| Existing JWT after unlink | PASS | Existing session remains valid; this is not generalized session revocation |
| Success activity events and descriptions | PASS | Intended allowlisted events only; no provider subject in sign-in descriptions |
| Malformed-token fixture and affected security tests | PASS | 12/12 affected-file tests; original negative assertions retained |
| Actual Next login page with Google disabled | PASS | Real HTTP/UI; Google sign-in control absent |
| Actual anonymous Settings and callback denial | PASS | Settings redirects to login; callback returns 303 failure with `no-store` |
| Actual password login, cookie issuance and current-account resolution | BLOCKED | Actual POST `/login` returned 200; browser group failed before these assertions completed. HTTP 200 alone does not establish successful login |
| Actual authenticated Settings access | BLOCKED | Not completed |
| Actual linking/unlinking authorization, password rejection and logout | BLOCKED | Later groups not reached; corresponding service/database checks above are distinct |
| Actual enabled/missing Google configuration transport | BLOCKED | Disabled anonymous behavior checked; authenticated/enabled phase not reached |
| Actual Mailpit OTP through Next Server Actions | BLOCKED | Loopback Mailpit started; OTP browser phase not reached and no code was delivered |
| Real Google consent/identity/callback round trip | NOT TESTED | Explicitly outside this checkpoint; no Google network requests or real credentials |
| Regular development migration, hosted configuration or acceptance | NOT TESTED | Separate authorization required |

## Transport limitation and test corrections

The transport harness copied the actual application source into an ignored isolated directory, omitted all environment files, used a node_modules junction and explicit process-only synthetic configuration, and launched real Next.js with webpack. No actions were replaced, no production authentication bypass was added, and external browser requests were blocked.

An earlier run timed out navigating a cold Settings route at 20 seconds. One final bounded run allowed 90-second navigation and a five-minute workload deadline. It completed the first anonymous/disabled-provider group and reached the real password-login POST, then failed during the login/current-account group. Server logs ended while compiling `/dashboard/page`; they did not establish an application exception. Browser cleanup additionally reported `Owned browser kill timed out`. The exact primary browser error was overwritten by that later cleanup report, so the root cause remains unresolved. The outer `ERR_ASSERTION` was the harness stopping after the failed run. No further browser run was attempted.

Only new test files were corrected: raw Date serialization, timestamp-result comparison, helper receipt resolution under the isolated working directory, unique per-run fixture subjects and cold-navigation allowance. The transport harness now retains the first failure plus additional cleanup failures and writes completed groups on failure. That final diagnostic change passed targeted lint; it was not browser-rerun after the stop condition.

The pre-existing `CompactSign` adaptation in `tests/phase101d2-auth-security.unit.cjs` still signs deliberately malformed claim payloads. Unlike the updated `SignJWT` builder, it permits constructing invalid claims for verifier rejection. JSON serializes Infinity to null, which remains invalid for the finite numeric claim requirement. No negative assertion was removed or weakened. The complete small affected file passed **12/12**; an earlier name-filter invocation that selected no substantive tests was not counted.

## Deliverables and repository preservation

Exact new delta, six files:

1. `tests/helpers/wp3-google-disposable.cjs` — target verification, exclusive creation and safe cleanup.
2. `tests/helpers/wp3-google-server.cjs` — private CLI launcher with target checks and owned shutdown.
3. `tests/wp3-google.postgres.cjs` — actual migration, preservation and transaction tests.
4. `tests/wp3-google-state.postgres.cjs` — remaining constraint, eligibility and audit checks.
5. `tests/wp3-google-transport.browser.cjs` — actual Next transport harness; incomplete acceptance.
6. `docs/WP3_A3_1_GOOGLE_DATABASE_VERIFICATION.md` — this report.

Targeted ESLint passed for all five new code files. Existing WP3-A2 source/type/build/provider evidence was reused; no broad suite/build was repeated. Private ignored evidence is under `test-results/wp3a31/`, including migration/catalog/PostgreSQL results, manifests, failure logs, cleanup and preservation receipts. Earlier failed setup receipts are historical; final result files and this report identify the accepted run.

Branch and HEAD remain `feature/development` at `3e0dc2266f7c51a2a24b27cb2d1922bff9300b59`. Initial inventory was 78 paths (18 modified, 60 untracked); final inventory is 84 (18 modified, 66 untracked). All incoming 78 files match their initial SHA-256 values, including all original 46 unrelated files. Index remains empty; no staging, commit, push, merge or deployment occurred. Stored remote-reference comparison remains 5 ahead / 0 behind; no fetch was performed.

Protected documents remain byte-for-byte unchanged:

| File | SHA-256 |
| --- | --- |
| `docs/MASTER_CONTEXT_UPDATED.md` | `4C01A6226CED44037DAE6E3712FE4C180F950D7E0381D9A450C946C2EF0BE44A` |
| `docs/SOURCE_OF_TRUTH_UPDATED.md` | `AD10B5E6CF125A81E58751AF0FE0AAD7DD436829ED817B41B5CBF5657EB4105E` |
| `docs/THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md` | `D830D51890ED8BEC6BE8170792E08D9813D6C2C0370E1ABF04BCF5D289A2EAC8` |

## Cleanup and next action

Both exclusively created databases were dropped only after identity/ownership and zero-client checks. The pre-existing database catalog was unchanged. The existing disposable cluster was restored to its original stopped state after verifying its identity and zero other clients. The regular PostgreSQL 18 service remained running and was not connected to or modified.

Owned browser, Next.js and Mailpit processes stopped; final process inspection found none remaining. The isolated source copy, junction, generated runtime configuration and Mailpit SQLite files were removed. Normal environment files were unchanged; Google remains disabled by default. No real email, hosted database, Storage or Google Cloud operation occurred.

**Smallest next action:** owner review of this partial result, then a narrowly scoped disposable transport follow-up that preserves the primary failure and resolves the login/current-account browser stage before continuing the remaining sequential contracts. Do not infer WP3-A3.1 transport closure.

WP3-A3.2 still requires separate authorization for the normal local database target, its required backup/preservation procedure, actual `0027` migration and focused validation. WP3-A3.3 still requires separately approved Google configuration and owner-led real-provider consent/login/link/unlink acceptance, including eligible role/OTP boundaries and actual callback behavior. Neither phase starts automatically.

## WP3-A3.1-F1 — Authenticated transport follow-up

2026-11-27. **Overall: PARTIAL PASS. Core server transport: PASS.** All five final core groups passed through actual Next.js and disposable PostgreSQL, including Mailpit OTP and same-account password login after unlink. The isolated browser's Logout button was not accepted, and Google-enabled controlled callback integration remains incomplete. No application defect was established; no application, dependency, schema or authentication-policy change was made.

### Reproduction and corrections

The original login-stage failure reproduced with its primary error preserved: the five-second URL assertion expected `/dashboard/student` while the browser was still on `/login`. A later real login POST took 10.6 seconds. With a bounded 60-second assertion allowance, login issued the normal cookie and resolved the correct account. The following corrections were confined to `tests/wp3-google-transport.browser.cjs`:

- Retained primary errors plus sanitized path, cookie attributes (no values), synthetic eligibility, browser warnings and request/response diagnostics.
- Allowed 12 seconds for the same Windows PID/creation-time ownership inspection after a six-second PowerShell inspection timeout; ownership safeguards were preserved.
- Checked Settings at response commit plus visible Connected Accounts content after waiting for the full `load` event timed out despite HTTP 200/rendered content.
- Used `host(client_addr)` for the independent application-connection check. PostgreSQL demonstrated that the previous `inet::text` returned `127.0.0.1/32`, causing the plain-host comparison to fail.
- Normalized Windows paths in generated Next action metadata and used the existing `logoutAction` over real authenticated HTTP. Its action ID comes from this runtime's generated manifest; no test endpoint, fake session or action double was added.
- Accepted the observed unauthenticated **307 `/login`** response as route authorization denial instead of incorrectly requiring a 200 failure payload. Identity preservation was independently read back after the request.
- Added focused core/enabled modes, same-account password fallback after unlink, protected-route rejection after logout and a shared actual Mailpit OTP group. Installed Next `encodeReply` serialization was also round-trip checked locally; it did not establish successful Google initiation over that HTTP path.

The real UI Logout click stalled on Settings with repeated Settings requests and a session cookie still present. Its root cause was not established. The successful HTTP action test proves cookie deletion and server-side logout/protected-route behavior; it does **not** establish that the UI button worked. No broader UI/authentication change was attempted.

### F1 transport matrix

| Required contract | Result | Actual evidence / limit |
| --- | --- | --- |
| Eligible password login | PASS | Real Login form and Server Action, actual JWT/cookie and disposable user |
| Session cookie/current-account resolution | PASS | HttpOnly, SameSite=Lax, local Secure=false, approximately seven days; authenticated Settings and current Google association |
| Authenticated Account Settings | PASS | Real page, Connected Accounts content and correct synthetic account state |
| Unlink server authorization | PASS | Captured real request replayed after logout; 307 `/login`; sentinel association unchanged and exactly one unlink event |
| Link password-confirmation rejection | PASS | Enabled-configuration wrong-password operation returned the fixed failure and created no attempt; anonymous Settings/callback denial separately passed |
| Individual unauthenticated linking replay | NOT TESTED | Enabled callback/replay group not completed; deferred with Google-specific integration |
| Incorrect-password rejection | PASS | Actual unlink with Google disabled and actual link confirmation with valid-shaped synthetic Google configuration enabled; disabled-feature rejection is not counted as password validation |
| Disabled/unavailable Google for authenticated account | PASS | Unlink worked; afterward Google was not connected, connecting unavailable and Connect control absent |
| Secure unlink without Google connectivity | PASS | Association cleared and one intended activity event; final core process kept Google disabled |
| Same-account password fallback after unlink | PASS | Same synthetic account and unchanged password logged in again, reached Student/Settings and remained unlinked |
| Logout and subsequent protected-route denial | PASS over HTTP | Existing generated logout Server Action returned 200, cookie removed, protected Settings returned 307 `/login` |
| UI Logout button | BLOCKED | Click did not complete in this isolated browser; not counted as accepted |
| Student OTP issuance and verification | PASS | Real request/confirmation actions and loopback Mailpit; pending cookie with no normal session, wrong code rejected, correct code verified in PostgreSQL, subsequent password login allowed |
| Controlled enabled Google initiation/callback integration | BLOCKED | Native initiation reached a real redirect, but interception failed; the later no-follow HTTP variant returned failure without a redirect. No compatible controlled callback completion was established |
| Real Google identity/consent/token/callback acceptance | NOT TESTED | Requires separately approved configuration and owner-led WP3-A3.3 acceptance |

**Containment incident:** one synthetic-client native-form attempt followed a 303 redirect past Playwright's request handler and reached Google's public OAuth error page. The disposable browser had no personal Google account, no Google password was supplied, no consent/identity authentication completed and no token exchange/callback completed. The browser was closed. This was an unintended provider contact; the follow-up must not be described as having zero provider contact overall. Browser-based provider navigation was stopped. The subsequent HTTP variant used redirects disabled and the final successful core run kept Google disabled, with zero provider navigation in that final run. Real-provider acceptance is not inferred from the error page.

### Target, evidence and cleanup

New exclusive disposable target: `127.0.0.1:55439`, database `wp3_a31_dc7b5b7fd53e4622a7d3d8e561c9ced9`, OID `33513`, role `r2_disposable`, existing local cluster system identifier `7706835794155776020`. Its absence before creation, configured-target exclusion, local postmaster/data directory and loopback server were verified. Process-only application configuration excluded environment files and hosted settings. The installed Drizzle migrator applied the existing chain through `0027` (28 ledger entries) as setup. The 18 PostgreSQL groups and previously accepted security/build suites were not repeated.

Next.js connections were independently identified in `pg_stat_activity` using a unique application name and checked against this database OID, role and loopback address. The browser forms, Settings, unlink and OTP used actual routes/actions; logout additionally used the real generated Server Action over HTTP. No action doubles, provider response mocks or production-accessible bypasses were introduced.

Accepted final command: `node tests/wp3-google-transport.browser.cjs --core-only`, exit 0, **5/5 core groups PASS**. The enabled-configuration wrong-password group separately passed. Targeted ESLint and JavaScript syntax checks passed. No TypeScript source changed and no production build was repeated. Private ignored evidence is in `test-results/wp3a31-f1/`, especially `final-transport-result.json`, `final-application-identity.json`, `final-transport-server.log`, `disabled-acceptance.json`, the initial/preservation inventory and cleanup receipt. `attempt1` through `attempt9` retain the preceding diagnostic results; these failures are not replaced by the final core PASS. The final raw runtime files remain under `test-results/wp3a31/`; older failure files there are historical, not the final core result.

The F1 database was dropped after identity/exclusive-creation and zero-client checks. The pre-existing database catalog was unchanged. No other client connections remained before stopping the disposable cluster, restoring its incoming stopped state. Owned Next, Chromium and Mailpit processes stopped; the isolated application copy, node_modules junction and Mailpit SQLite files were removed. Normal Google authentication remains disabled. The regular PostgreSQL service stayed running; no regular development, Preview or Production database operation, real email, Google Cloud configuration or Git publication occurred.

### F1 repository delta and next action

Only these two incoming untracked files changed:

1. `tests/wp3-google-transport.browser.cjs` — the bounded harness corrections and focused core mode above.
2. `docs/WP3_A3_1_GOOGLE_DATABASE_VERIFICATION.md` — this separated F1 record and historical-status pointer.

Initial and final inventory: **84 paths, 18 modified and 66 untracked**; no added/removed paths. All other 82 incoming hashes match, including all original 46 unrelated paths, all 32 WP3-A2 paths and all three protected documents. Branch/HEAD remain `feature/development` / `3e0dc2266f7c51a2a24b27cb2d1922bff9300b59`; empty index; stored remote comparison 5 ahead / 0 behind, no fetch. No stage/commit/push/merge/deployment.

**Smallest next action:** review the core transport PASS alongside the unresolved isolated-browser Logout interaction and provider-interception incident. Do not claim complete interactive Google acceptance. WP3-A3.2 normal-database target/backup/migration requires separate authorization; WP3-A3.3 Google configuration and owner-led real-provider linking/login/callback/unlink acceptance remain separate. No next phase starts automatically.
