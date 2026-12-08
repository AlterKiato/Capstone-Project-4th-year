# Temporary Student demonstration selector

Updated: 2026-12-09 (Asia/Manila). Owner conditionally accepts implementation and authorizes selective commit, branch-scoped Preview configuration, one normal feature/development push and its Preview deployment after focused correction verification.

The existing login form gains a collapsed **Demo Student Accounts** button. Its compact selector offers only the nine owner-authorized fictional Students, email/password copy, password reveal and **Use account**. Autofill does not submit. Normal authentication, validation, authorization, rate limits, Google Sign-In and registration remain unchanged.

Changed files for this assignment:

- `app/(auth)/login/page.tsx` and `components/auth/login-form.tsx`: gated selector integration and form autofill.
- `components/auth/demo-student-selector.tsx` and `components/auth/demo-student-selector.module.css`: compact responsive selector and states.
- `lib/auth/demo-student-accounts.ts` and `app/api/demo-student-accounts/route.ts`: server configuration, exact roster/target/expiry gates and no-store response.
- `tests/demo-student-accounts.unit.cjs` and `tests/demo-student-selector.browser.cjs`: focused offline and isolated-browser verification.
- `docs/DEMO_LOGIN.md`, `docs/CURRENT.md` and `docs/INDEX.md`: handoff and checkpoint. Pre-existing unrelated changes remain intact and are excluded from selective staging.

## Configuration and target

The ignored `.env.demo-login.local` was prepared from exactly the nine matching records in the existing private `C:\ThesiSHS-Private\PR7\demo-student-participants.csv`. It contains credentials: keep it private, outside reports and commits. This custom filename is **not automatically loaded by Next.js** and does not enable the local application.

The authorized publication requires these server-only variables, restricted to Vercel **Preview / feature/development**:

| Variable | Required value |
| --- | --- |
| `THESISHS_DEMO_STUDENT_ENABLED` | Literal `true` |
| `THESISHS_DEMO_STUDENT_ACCOUNTS` | Raw JSON array copied privately from the prepared file: exactly nine objects with `name`, `email`, `password`; do not include the environment-file quoting |

Never prefix these variables with `NEXT_PUBLIC_`. Installation/readback is pending at this pre-publication checkpoint. Vercel must report `VERCEL_ENV=preview`, branch `feature/development`, and, if present, `VERCEL_TARGET_ENV=preview`. The request host must be exactly `thesishs-ai-git-feature-development-thesi-shs-ai.vercel.app`; immutable URLs and other hosts are disabled. Names, count and the hash of the ordered CSV email identities are pinned in server code; privileged, institutional, substituted, duplicated or additional identities fail closed.

The server refuses the list at or after **December 9, 2026, 20:00 Manila** (`2026-12-09T12:00:00Z`). This deadline cannot be extended with configuration. Missing, malformed, oversized or invalid configuration also disables it. Credentials are fetched only on expansion through a server-only configuration reader and a non-cacheable HTTPS endpoint. They are never serialized into login-page props or compiled into client code. The client clears the selector on collapse/expiration; copying failures offer manual field copying. No browser storage or service-worker caching is added; the existing worker has no fetch handler.

These are shared public synthetic credentials once enabled. Expiration stops serving the list; it does not invalidate copies, passwords or existing sessions. No password/session changes are part of this assignment.

## Focused verification

- TypeScript and affected ESLint: PASS.
- Six offline gate/endpoint tests: PASS, including exact private nine-record configuration, login-valid serialization, roster substitutions, other environments/branches/hosts, missing/invalid configuration, HTTPS, expiry boundary and browser/CDN no-store headers.
- Isolated Chromium with real login/selector/layout components and fictional response/action: PASS for initial collapse/no fetch, expansion/nine choices, reveal/reset, clipboard calls and denied-copy fallback, form autofill without submission, collapse clearing, disabled/unavailable/expired states, and no page errors.
- Rendered desktop 1440px Dark and mobile 390px Dark / 360px Light: PASS for no horizontal overflow and usable touch controls. Screenshots inspected locally; fixture branding/theme controls and login action are substituted. Actual Chromium clipboard write/read passed for both fictional email and password with browser permission granted; denied-permission fallback was simulated. Native mobile/PWA clipboard behavior remains NOT TESTED.
- Private comparison confirms the prepared configuration preserves exactly nine CSV records. Changed source/tests/docs contain none of the participant or existing private privileged email/password values; the configuration and one-use login verification helper are Git-ignored. No credentials were included in reports.
- One normal password login for an allowlisted synthetic Student on existing protected Preview: PASS; reached the Student dashboard. Exactly one login POST was permitted; workflow/AI POSTs were blocked. This verifies the existing hosted authentication path, not the undeployed selector. Normal session/limiter activity occurred; no database-preservation audit is claimed.
- Installed PWA and physical-device acceptance: NOT TESTED. No platform-specific API beyond the Clipboard API; its failure has a manual fallback.

**Credential discrepancy resolved (2026-12-09).** Christian Tolentino's CSV field contained a six-character discrepant value, while the original private credential record matched the same name/email and Student role with a 32-character password. Parsing and initial serialization reproduced the CSV faithfully; login validation was correct. Corrected only that private CSV field and the ignored configuration using the original record. During correction, PowerShell serialized its array with a metadata wrapper; the focused tests caught this before publication. Rewrote the configuration as a canonical JSON array with Node, then passed all six tests, including exact password preservation and unchanged login validation. A normal Christian password login on existing protected Preview reached the Student dashboard. All nine identities remain included. No account mutation, password reset or authentication-rule relaxation occurred.

Preserve existing environment/AI settings, canonical alias and its Deployment Protection exception. No migration, fixture, provider/AI request, Production release or unrelated local change is authorized. [CURRENT](CURRENT.md) owns release observations and remaining acceptance limits.
