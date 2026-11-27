# WP3-A2 Google Sign-In local implementation

November 27, 2026. Implementation is complete for the approved local source scope. Google remains disabled by default. Migration application, actual Google configuration/provider acceptance, PostgreSQL transactional verification and hosted activation are separate authorization checkpoints.

## Baseline and preservation

Branch `feature/development`, HEAD `3e0dc2266f7c51a2a24b27cb2d1922bff9300b59`; empty index; 5 ahead / 0 behind using existing local tracking references, without fetching. Incoming inventory: 46 pending files, comprising 3 modified and 43 untracked. The private ignored `test-results/wp3a2/initial-pending.json` records each path and SHA-256. All incoming content, including `.agents/`, external-skill work and `AGENTS.md`, is preserved. The three protected owner documents are unchanged and remain outside staging. No commit, push, merge, deployment or database operation is part of this checkpoint.

Final inventory: 78 pending files (18 modified, 60 untracked): the original 46 plus exactly 32 WP3-A2 paths below. HEAD/branch and empty index are unchanged. Final checks verified all 46 incoming SHA-256 values, the complete historical journal prefix, snapshot predecessor, exact dependency delta and zero drift across the 606-file isolated build source manifest.

## Delivered behavior

- Optional Google-only OIDC code flow for existing Admin, Adviser and Student accounts. Panel is excluded. Public registration and existing managed-account creation remain unchanged; Google cannot create, merge or email-discover-link accounts.
- Settings linking requires a current eligible session, same-origin Server Action and fresh bcrypt confirmation. The attempt binds the account, role, account update timestamp, exact session digest and browser. A new link attempt invalidates older attempts for that account.
- Verified Google email must match the application's current normalized email during linking. Gmail dots/plus aliases are not collapsed. Later login uses only the case-sensitive stored Google subject. Google claims never replace application email/profile or set email verification fields.
- Five-minute attempts and password confirmation; independent random state/nonce/PKCE; S256; atomic claim before provider contact; final locked authority check. Nonce and verifier are authenticated-encrypted using a domain-separated key derived from the existing JWT secret. Only digests represent state/browser/session bindings in PostgreSQL. No password, session credential, authorization code or provider token is retained there.
- Fixed Google authorization/token/JWKS endpoints, only `openid email`, RS256 ID-token signature verification explicitly enabled, issuer/audience/authorized-party/expiry/nonce checks, five-second network timeouts, no redirect following or provider payload logging. Callback destinations/messages are fixed and callback responses are non-cacheable and non-referring.
- PostgreSQL-backed global/source/account authentication limits are reused with three fixed Google operation policies. Lazy cleanup deletes at most 32 expired attempts with `SKIP LOCKED`; no background infrastructure.
- Link/unlink state and numeric allowlisted audit events share transactions. Successful Google session issuance and its event occur while the account is locked, with transaction-aware reuse of the existing `createSession` and current-account validation. This avoids an additional pool checkout while retaining normal JWT/cookie behavior. No denied-event flood or historical password/OTP logging expansion is introduced.
- Fresh-password unlink remains available without Google connectivity or enabled provider configuration. It clears the association and invalidates relevant attempts, including callbacks already claimed but still exchanging with Google. New Google logins must find the current association under lock.
- Existing sessions are not revoked by unlink: they retain the existing seven-day lifetime and current-account checks. Browser tabs continue to share the existing cookie model; there is no new generalized session-revocation or cross-tab response-order mechanism.

## Dependency and schema

One direct dependency added: **`openid-client` 6.8.8**, exact pin. Its supported Node baseline is 20; local Node is 24.18.0 and the accepted recorded Vercel baseline is Node 24. Required lock changes: `oauth4webapi` 3.8.9 added and existing `jose` moved from 6.2.3 to 6.2.18 to satisfy `openid-client`'s `^6.2.12` requirement. Other dependency entries are unchanged. Installation used `--ignore-scripts --no-audit --no-fund`.

Relevant primary references reviewed: [maintainer runtime/API guide](https://github.com/panva/openid-client), [code grant](https://github.com/panva/openid-client/blob/v6.8.8/docs/functions/authorizationCodeGrant.md), [explicit signature validation](https://github.com/panva/openid-client/blob/main/docs/functions/enableNonRepudiationChecks.md), [Google OIDC](https://developers.google.com/identity/openid-connect/openid-connect) and [Google button branding](https://developers.google.com/identity/branding-guidelines). Installed library declarations/source and the installed Next.js cookies, Server Actions and Route Handlers guides were checked before integration. Framework-migration suggestions in the generic authentication skill were inapplicable under the owner's explicit custom-authentication requirement.

Generated offline with the existing Drizzle configuration: `0027_google_auth.sql`, matching snapshot and appended journal entry (28 source entries through 0027). It adds only nullable unique `users.google_subject` and `google_auth_attempts` with its purpose/binding/time constraints, foreign key and two bounded-lookup/cleanup indexes. Existing accounts remain unlinked. No institutional-confirmation fields, eligibility backfill or history rewrite.

**GENERATED, NOT APPLIED.** No existing local, disposable, Preview or Production database was connected to or migrated. PostgreSQL DDL execution, constraints, uniqueness, row locking and real concurrency are NOT TESTED.

Existing authentication lookups now explicitly select their previous columns, excluding `google_subject`. The existing Student progress actor check likewise selects only its unchanged required fields. This avoids making disabled-provider password access or that guard depend on the unapplied new column. Google connection status reports unavailable until its schema can be read.

## Configuration for a later authorized checkpoint

All variables are server-only and must be configured privately:

| Name | Requirement |
| --- | --- |
| `THESISHS_GOOGLE_AUTH_ENABLED` | Exact `enabled` opt-in; absent/invalid is disabled. |
| `THESISHS_GOOGLE_CLIENT_ID` | Google Web application OAuth client ID. |
| `THESISHS_GOOGLE_CLIENT_SECRET` | Matching private client secret. |
| `THESISHS_GOOGLE_REDIRECT_URI` | Exact registered URL ending `/api/auth/google/callback`, no credentials/query/fragment. |

HTTPS is required except loopback HTTP in genuine local development. Production Vercel activation is refused by this checkpoint. Preview requires a separately authorized exact origin/callback and credential scope; preserve deployment protection. No extra context-encryption secret is needed; the existing JWT secret must contain at least 32 UTF-8 bytes for Google availability. Rotating it invalidates outstanding encrypted flow context as well as existing JWTs.

Missing/invalid configuration hides initiation controls and fails direct Google requests safely without breaking password registration/login/OTP or module startup. No real variables, Google client, provider account or hosted setting were inspected/configured. Existing Preview-only Gmail and synthetic-only local Mailpit rules remain unchanged. Supabase Data API remains unused and must stay disabled.

## Exact changed-file inventory

| Purpose | Paths |
| --- | --- |
| Persistence | `db/schema/users.ts`; `db/schema/google-auth-attempt.ts`; `db/schema/index.ts`; `db/migrations/0027_google_auth.sql`; `db/migrations/meta/0027_snapshot.json`; `db/migrations/meta/_journal.json` |
| Google flow | `lib/auth/google-config.ts`; `lib/auth/google-flow.ts`; `lib/auth/google-provider.ts`; `lib/auth/google-feedback.ts`; `lib/services/google-auth.service.ts`; `lib/repositories/google-auth.repository.ts`; `lib/actions/google-auth.action.ts`; `app/api/auth/google/callback/route.ts` |
| Existing authority/compatibility | `lib/auth/session.ts`; `lib/auth/account-principal.ts`; `lib/auth/auth-rate-limit-config.ts`; `lib/repositories/user.repository.ts`; `lib/repositories/research-progress.repository.ts` |
| UI | `app/(auth)/login/page.tsx`; `app/dashboard/settings/page.tsx`; `components/auth/google-controls.tsx`; `components/auth/google-controls.module.css` |
| Audit and safe logging | `lib/validations/admin-activity.ts`; `next.config.ts` |
| Dependencies | `package.json`; `package-lock.json` |
| Verification | `tests/wp3-google-provider.unit.cjs`; `tests/wp3-google-auth.unit.cjs`; `tests/wp3-google-ui.browser.cjs`; `tests/phase101d2-auth-security.unit.cjs` |
| Handoff | `docs/WP3_A2_GOOGLE_SIGN_IN.md` |

## Focused verification

- **PASS: 13 provider tests**, actual pinned library and real generated signing keys, with intercepted HTTPS responses. Signed-token verification actually fetches synthetic JWKS; invalid signature, issuer, audience, expiry, nonce/state, PKCE endpoint rejection and authorized-party mismatch are rejected. Temporary context tampering and strict callback shape are covered. No live provider request.
- **PASS: 20 Google service/repository tests**, actual service, bcrypt, JWT/cookies and Drizzle SQL over a synthetic transactional driver. Includes exact valid-session replacement, expired confirmation, previous-attempt invalidation, duplicate subject rejection, pending OTP/Panel/inactive denial, identity removal/unlink during exchange, audit rollback and uncertain-commit cookie suppression. These are controlled models, not PostgreSQL concurrency evidence.
- **PASS: 47 existing OTP/limiter checks** in the affected isolated verification files. **PASS: 12 existing JWT/auth-security checks** after adapting the malformed-token test fixture to use `CompactSign`; newer `jose.SignJWT` refuses to construct invalid numeric claims. Application validation was not relaxed. The initial regression invocation failed on that fixture and its parent test; the corrected security file was rerun successfully.
- **PASS: 5 sequential synthetic Chromium groups** for actual Google controls with action doubles: loading/error, password/cancellation, disconnect/password clearing, disabled/unavailable, keyboard/44px targets/no overflow at 360/1280 Light/Dark. Login and responsive screenshots were inspected. Zero external requests or page errors. This does not establish Next Server Action transport, real Google redirect behavior, installed PWA or owner acceptance.
- **PASS: source TypeScript**, 477 files, zero diagnostics, with ignored build-source copies and generated `.next` files excluded only by the private in-memory verification program. **PASS: targeted ESLint**, zero warnings. **PASS: Drizzle history check** and changed/new-line whitespace checks; pre-existing whitespace outside the delta is preserved.
- **PASS: isolated Next.js 16.4.6 webpack production build**, TypeScript and **38/38 page-generation tasks**, including `/api/auth/google/callback`, Login and Settings. It uses one worker, no copied environment files and synthetic non-routable database/Storage settings. The first restricted attempt could not download the existing Manrope font. A network-enabled attempt compiled but exposed a source-copy harness omission (`scripts/` needed by an existing seed); after correcting the copy inventory, the final build exited 0. The inherited multiple-lockfile/root-inference warning is retained. Build success does not establish database connectivity, credentials or actual Google acceptance.

React/Anti-Slop During review: existing account/auth surfaces and themes retained; clear labels and semantic forms; password autocomplete; accessible pending/error/status messages; keyboard activation/focus and measured 44px controls; no new UI library, motion, profile synchronization or persistence. Browser/esbuild initially encountered the established filesystem-sandbox resolution restriction; its one bounded outside-sandbox verification path passed. No application behavior was changed to work around verification infrastructure.

Ignored evidence and helper scripts remain in `test-results/wp3a2/`. WP1/WP2/M01 full suites, Fallow, CodeInt and authenticated user acceptance were not repeated. Existing WP2/M01 owner-reported results retain their original attribution and limits.

## Remaining WP3-A3 work

Authorize an exact disposable PostgreSQL target for migration/uniqueness/locking/concurrency verification, then separately authorize application to the intended local target. Verify source/ledger/target and preservation under the established procedure. Do not use direct schema push or Supabase Data API.

Separately configure the Google Web client and local callback, and perform owner-led real-provider acceptance for linking, subject login, cancellation, wrong-email denial, unlink and password fallback. Use approved synthetic application records; personal Google participation is optional. Do not automate personal Google login. Hosted migration-source reconciliation/runtime grants, Preview credentials/callback and protected round-trip acceptance remain separately authorized work. Institutional verification, exports and WP5 provisioning are excluded.

Smallest next action: owner review of this source delta, followed by explicit disposable-database verification authorization. No Git publication or real-provider activation is implied.
