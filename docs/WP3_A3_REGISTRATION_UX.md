# WP3-A3: Student registration UX and local failure correction

## Current local acceptance closure (2026-11-27)

**WP3-A3: PASS / CLOSED for the agreed local scope, based on owner-reported actual acceptance.** The owner confirms all six results: Mailpit received the resent OTP; Student email verification succeeded; the Admin dashboard displays the account as verified; actual Google linking succeeded; repeated Google Sign-In succeeded; existing password login continued working. Codex did not independently rerun these workflows. This closure supersedes earlier pending acceptance wording below within these six accepted scenarios only.

The remaining cosmetic correction applies the existing green `--feedback` / approved-status surface convention to successful Google connection feedback in Settings and successful disconnection action feedback. OAuth failures and email mismatches retain the existing red error appearance. Wording, authentication behavior and Settings layout are unchanged. Disconnection styling is checked as presentation only: **manual unlinking and disconnected-account rejection are NOT TESTED by this closure**. Earlier synthetic evidence retains its original scope and is not upgraded to manual acceptance.

**Focused presentation verification PASS:** actual Settings and connected-account components were rendered with synthetic service/action state only, checking linked success, OAuth failure, email mismatch, disconnection success and disconnection error classes. Success text contrast is 6.94:1 Light / 9.51:1 Dark; existing error colors also pass 4.5:1. Targeted ESLint, source TypeScript and whitespace checks pass. No authenticated workflow or browser suite was run. Anti-Slop During: Hard Gate PASS for scoped rendering/contrast with existing responsive layout retained; Purpose-Gate PASS for reused approved-status theme tokens; Liveliness PASS with unchanged ENERGY 1 / RHYTHM 2 / MOTION 1; Craftsmanship PASS for explicit success/error classification and preserved wording. No new icon or layout element was needed.

This checkpoint changes only Settings feedback rendering, the connected-account feedback class, its existing CSS module and this report. The three protected documents and unrelated pending work remain unchanged. No authentication/database/OTP/browser suite, dependency, migration, hosted operation, staging, commit, push or deployment is authorized or performed. WP3-A4 does not start.

Historical implementation checkpoint, 2026-11-27: acceptance was pending at that time. The current local closure above supersedes that status; no hosted acceptance or publication is claimed.

## Confirmed failure and correction

A new synthetic `.invalid` registration against the configured local `thesishs_ai` database reproduced: `Unable to create the account. Check the supplied details or sign in.` No user row was created. The database connection and required `users` columns were present, and shared development authentication limiting was disabled under its existing compatibility rule. Calling the actual pending-cookie key function failed because `THESISHS_EMAIL_OTP_SECRET` was absent. Registration checked this key before insertion, then hid that configuration failure behind the conflict message. This confirms the current local failure; the owner's exact Gmail address was not inspected.

Added an independent random OTP secret, `THESISHS_LOCAL_MAILPIT=enabled` and loopback verification origin to ignored `.env.development.local`, preserving existing settings and `.env`. No secret is included in this report or tracked files. Started the existing synthetic-only Mailpit launcher. Local Gmail delivery remains unsupported by design: the Mailpit adapter and SMTP recipient restrictions accept `.invalid` recipients only. A Gmail registration can save its account but cannot complete local email delivery; password sign-in resumes the existing verification flow without another account.

Registration now reports configuration/unexpected infrastructure failures as temporary unavailability. Actual rate-limit denials retain their wait guidance. Existing-email conflicts and PostgreSQL unique-insert races share the existing generic public message. Signing availability is checked before account lookup, preserving existence-independent behavior when configuration is unavailable. Student role assignment, hashing, authorization, database insertion and OTP delivery/retry contracts are retained.

## Form and password behavior

Compact route-local card; `Create your account` heading; Student description; semantic Account details / Verify email progress; desktop paired names and mobile stacked names; email/code explanation; keyboard-operable password visibility buttons; live requirements and matching feedback; field errors with first-invalid-field focus; pending label, disabled submission and immediate duplicate-submit guard. Failed submissions retain names/email in component memory and clear passwords. No password browser persistence is added. Existing Sign in and home links work. A short note explains connecting Google in Settings after verification.

The existing registration schema requires at least **8 JavaScript string code units**, at most 100 code units, and **no more than 72 UTF-8 bytes**. The byte ceiling is the effective upper bound (72 ASCII characters; fewer multibyte characters). No uppercase, number, symbol or strength requirement was added. No truncation is performed. Existing bcrypt cost 12 and legacy login handling remain unchanged. Frontend validation imports the same schema and limits as the server.

The requested authenticated Google mismatch wording was already implemented in `lib/auth/google-feedback.ts`, the Settings page and the confirmed-link mismatch flow. It remains `Google account email does not match.` followed by `Use the same email as your registered account.` Login and other OAuth failures retain generic feedback. No Google source was changed.

Design inspiration was reviewed from the supplied [shadcn signup blocks](https://ui.shadcn.com/blocks/signup), [signup form reference](https://github.com/satnaing/shadcn-admin/blob/main/src/features/auth/sign-up/components/sign-up-form.tsx), [GOV.UK password input](https://design-system.service.gov.uk/components/password-input/) and [Chrome signup guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/forms/autofill-sign-up-form). No reference template or dependency was installed.

## Focused verification

- **PASS: actual local registration** through the existing Next Server Action and PostgreSQL; exactly one active Student with mandatory verification, no initial verification timestamp.
- **PASS: invalid password and mismatch** feedback, empty-field errors, first-error focus, 74-byte accented-password rejection and matching feedback in Chromium. Unit coverage additionally checks 8/72/73 ASCII bytes, 72/74 accented bytes and 72/76 emoji bytes.
- **PASS: conflict** keeps the generic error, one database row, names/email retained and both passwords cleared. Delayed actual action submission shows `Creating account…`, disables the button and blocks a second Enter submission.
- **PASS: Mailpit OTP transition**, actual code capture, actual OTP verification and verified Student password login to `/dashboard/student`. Temporary synthetic account and its verification row were removed afterward; one local captured synthetic email remains in Mailpit.
- **PASS: responsive usability** at 360px and 1280px, Light and Dark, measured name layout and absence of horizontal overflow. Password/confirmation visibility toggles work with Space; Sign in and existing brand/home links navigate. Theme controls work for Light/Dark/System and Escape restores trigger focus. Controls meet 44px minimum heights. Minimum measured text contrast: Light 5.24:1; Dark 7.34:1. Focus has a visible 3px solid outline. Screenshots were visually inspected.
- **PASS: six focused unit cases** plus parent (7 reported tests): exact password boundaries, missing signing configuration before lookup/insertion, distinct limiter/infrastructure responses, generic conflicts/unique races, safe action state and failed delivery recovery with one creation. Command: `node --import tsx --test tests/wp3-registration.unit.cjs`.
- **PASS: targeted ESLint, source TypeScript and whitespace.** Source TypeScript used an ignored temporary config extending the project settings and excluding retained `test-results` copies. The initial unrestricted project scan exhausted the default Node heap; no project config was changed and no unrestricted PASS is claimed.
- Actual browser run: six focused flow groups, zero external browser requests, zero page errors. Existing development server was reused; a second server was not started. Mailpit remains available at `http://127.0.0.1:8025` for local owner acceptance. No full build, old WP3 authentication/PostgreSQL/browser suites, disposable database or migration was run.

Private ignored evidence: `test-results/wp3a3/verification-result.json`, `accessibility-result.json`, screenshots, incoming hashes and preservation receipt. The temporary local script exercises existing routes directly; it adds no application endpoint, fixture mode or authentication bypass. One early browser-script attempt stopped before registration because its locator expected the old accessible name after toggling visibility; the locator was corrected. An initial inline Unicode schema probe was invalidated by shell encoding and replaced by the UTF-8 regression file. These are check-script corrections, not application defects.

## Anti-Slop During and React/UI review

- **Hard Gate PASS:** actual empty/error/loading/success interaction, both themes, measured contrast, visible keyboard focus, 44px controls, responsive screenshots, functional navigation, no invented assets/claims or new decorative copy.
- **Purpose-Gate PASS:** retained academic colors, branding and Manrope; eye icons identify visibility controls; two-step progress reflects the actual workflow. No new animation, palette, illustration, badge, shadow system or UI dependency.
- **Liveliness PASS:** declared ENERGY 1 / RHYTHM 2 / MOTION 1; Create account is the primary action; spacing groups identity, email and passwords; existing branding supplies identity.
- **Craftsmanship / quality locks PASS:** existing requirements and themes preserved, actual route transport and recovery checked, private values excluded from returned state, shared schema prevents rule drift. React/UI review found no remaining scoped findings.

## Exact change scope and remaining limits

Six existing files changed: `app/(auth)/register/page.tsx`, `components/auth/register-form.tsx`, `lib/actions/auth.action.ts`, `lib/services/auth.service.ts`, `lib/validations/auth.ts`, `types/auth.ts`.

Four new files: `app/(auth)/register/register.module.css`, `components/auth/register-form.module.css`, `tests/wp3-registration.unit.cjs`, this report. Ignored development-local environment configuration and private test evidence are additional local artifacts.

Incoming unrelated files and all three protected documents were verified byte-for-byte unchanged. No staging, commit, push, deployment, hosted connection/configuration, provider operation, dependency or schema/migration change occurred. Supabase Data API and existing live-AI controls remain untouched.

**NOT TESTED:** owner acceptance, real Google matching-email linking, physical devices/software keyboards, screen-reader speech, hosted delivery and Production. Real Gmail OTP delivery is outside this local synthetic Mailpit scope. Stop here; no next phase starts automatically.

## Approved local recipient and minimalist password refinement (2026-11-27)

This section supersedes the earlier synthetic-only recipient limitation and password checklist presentation. Gmail SMTP/Preview behavior and all password rules remain unchanged.

### Private owner configuration

In ignored `.env.development.local`, set **`THESISHS_LOCAL_MAILPIT_TEST_EMAIL`** to your one dummy Gmail address. Do not commit or share the value. Both the application adapter and Mailpit launcher use this same setting. It accepts one valid email address, with surrounding configuration whitespace removed and case-insensitive matching. Missing/empty retains `.invalid`-only support; malformed configuration fails closed. No personal address was configured by this checkpoint.

Retain `THESISHS_LOCAL_MAILPIT=enabled`, the existing private `THESISHS_EMAIL_OTP_SECRET` and a loopback `THESISHS_VERIFICATION_ORIGIN` matching your local application. Run in development outside Vercel. Restart both the development server and the existing Mailpit process after configuring/changing the address; start Mailpit with `npm run mailpit:local`. The launcher now loads the same Next development environment files, so an ignored development-local setting reaches both filters without exporting it through the shell.

Use that address for the owner's manual registration check and read the captured code at **http://127.0.0.1:8025**. Mailpit captures the message locally; it does not send it to the Gmail inbox. SMTP remains bound to `127.0.0.1:1025`; relay, forwarding and webhooks remain disabled. Other real recipients remain blocked. A configured real test recipient is refused outside development or when Vercel is present. OTP issuance, expiration, quotas, confirmation, password login and Google linking requirements are unchanged; there is no verification bypass.

### Password presentation

Only the compact live `At least 8 characters` indicator and muted `For added strength, mix letters, numbers and symbols.` helper remain below the password input. Confirmation is silent while empty, then displays `Passwords match` or `Passwords do not match`. Visibility buttons remain. Both oversized-password validation messages now read `Password is too long. Use a shorter password.` The 8/100 UTF-16-unit bounds, 72-byte UTF-8 cap, exact confirmation and optional composition policy are unchanged; only error copy changed in `registerSchema`.

### Focused delta evidence and scope

- **Transport PASS:** actual OTP capture for a process-configured, generated Gmail-format test address and a `.invalid` address. Both application and SMTP filters reject unapproved real recipients, prefix matches and regex-near matches. Case-insensitive exact matches work. Removing the setting restores synthetic-only behavior in both filters. Malformed configuration, production and Vercel guards fail closed. Verification used the actual adapter and launcher with only loopback ports redirected to 1027/8027 and a separate temporary local Mailpit inbox; no external email, owner address or database access. Owned test Mailpit processes were stopped.
- **Password/UI PASS:** focused schema-boundary checks retain ASCII/multibyte/whitespace behavior and the requested oversized copy. The current registration form verifies the single indicator/helper, relevant-only match/mismatch feedback, keyboard visibility buttons and the shorter error message. 360px Light and 1280px Dark screenshots show no horizontal overflow; zero form POSTs, external browser requests or console/page errors. Previous authentication/database/browser suites were not rerun. Owner registration and actual Google linking remain manual.
- **Static PASS:** targeted ESLint, source TypeScript using the existing ignored source-only config, and whitespace checks. No dependency, migration, persistent environment, protected document or unrelated incoming file was changed.
- **Anti-Slop During PASS:** Hard Gate uses the targeted UI interaction/screenshots and unchanged theme tokens/prior contrast evidence; Purpose-Gate retains existing typography, branding and meaningful visibility icons; Liveliness retains ENERGY 1 / RHYTHM 2 / MOTION 1; Craftsmanship retains shared schema enforcement with compact relevant feedback. No extra card, checklist, meter, divider or spacing change.

Exact delta: `lib/email/mailpit-delivery.ts`, `scripts/mailpit-local.cjs`, `components/auth/register-form.tsx`, `lib/validations/auth.ts` and this report. Private ignored check scripts/results/screenshots are in `test-results/wp3a3-refinement/`; they contain no owner email or external delivery. All three protected documents and unrelated work were preserved. No staging, commit, push, hosted configuration or deployment occurred.

## Actual configured local failure diagnosis (2026-11-27)

Read-only inspection of the configured local database and actual repository confirmed that the configured test identity already has one active, unverified Student account with required verification. Its prior OTP request is expired, unconsumed and has no failed attempts. The current generic registration error is therefore the expected existing-account rejection: registration exits before insertion and OTP delivery. No underlying database exception was observed, and no diagnostic logging or public error change was needed.

The actual Next development environment loader reads `.env.development.local` and `.env`; the configured recipient validates, OTP signing succeeds, Mailpit mode is selected and SMTP is reachable. However, the running Mailpit process rejected the configured recipient with SMTP 550 and had no captured message for it. This demonstrated stale active SMTP recipient configuration despite valid current source/environment settings.

Correction: stopped only the process whose executable matched the workspace Mailpit installation and restarted the existing launcher with current development environment loading. Inbox files were preserved. The active SMTP listener now returns 250 for the configured recipient and still rejects an unapproved real recipient. These checks stopped at RCPT/RSET/QUIT: no message body or OTP was sent. No application/configuration change, database mutation or account deletion occurred. Only this handoff document changed; protected documents and unrelated incoming work remain unchanged.

**Owner recovery pending:** sign in using the original registration password to resume verification, request a fresh code, read it privately in Mailpit, verify, then complete Student password login. Registration need not be repeated. Full actual-owner acceptance remains **NOT COMPLETE** until those steps succeed; previous synthetic transport/UI results do not establish it. No previous suite, new harness, disposable database, migration, hosted operation or Git publication was run.

### Actual SMTP rejection after a subsequent private configuration edit

Follow-up local inspection confirmed the running Mailpit filter did not match the current `THESISHS_LOCAL_MAILPIT_TEST_EMAIL`. Direct inspection of that process's command line compared the filter privately and reported only booleans; the address/filter were not printed. The private environment file was modified after that Mailpit process started. Effective development loading read the current valid setting from `.env.development.local`, while the existing SMTP process still used its earlier startup filter. This explains why an earlier acceptance check succeeded but the later configured recipient received SMTP 550. No regex-escaping or normalization defect was demonstrated.

Correction was a restart of only the identity-verified workspace Mailpit process, retaining its inbox and existing launcher/settings. On the actual `127.0.0.1:1025` listener, the current configured recipient and `.invalid` recipient now receive SMTP 250, while an unapproved real recipient receives 550. Direct process inspection also confirmed loopback SMTP/HTTP endpoints, relay disabled and forwarding disabled. Hosted Gmail delivery was untouched.

After the owner was asked to request a fresh code from the existing verification page, a new `Verify your ThesiSHS AI email` message appeared in the running Mailpit inbox for the actual configured recipient. **Actual configured local OTP capture: PASS**, independently observed from inbox metadata, with no address or OTP content exposed. The existing account remained active and unverified during inspection; no account was deleted/recreated or reset. Email confirmation and subsequent password login are separate owner actions and are not claimed complete. No application code or persistent environment change was required; only this report changed.

**Operational requirement:** Mailpit's recipient filter is fixed when its process starts. After changing `THESISHS_LOCAL_MAILPIT_TEST_EMAIL`, restart Mailpit with `npm run mailpit:local`; a Next.js environment refresh does not update an already running Mailpit process. Retain the original browser's verification session to request a fresh code for the saved account. No further workflow or automated suite was executed after observing actual delivery success.
