# PR7.1 — Concurrent-user preparation / Antigravity handoff

Updated: 2026-12-08 (Asia/Manila). **PR7.3 owner-accepted and closed locally.** See the [execution/closure receipt](PR7_CONCURRENT_USER_RESULT.md#pr73-owner-acceptance-and-local-closure-2026-12-08) for acceptance, bounded offline rollback review, retained limitations and fixture reuse/cleanup gates. Original commands below are historical procedures, not renewed execution grants. No further hosted testing; stop before AI-DEMO and Production preparation.

**Current execution overlay:** Owner authorized guarded Preview fixtures and the exact 36-user workload, then explicitly approved the 32-new-Student bootstrap exception: bcrypt-12, `email_verification_required=false`, `email_verified_at=null`, no institutional confirmation or AI eligibility. This exception applies only to the marked new synthetic accounts. Credentials were supplied privately; Admin/current MRA/existing RA IDs and active authority were resolved independently. All three privileged normal logins succeeded; the MRA's one diagnostic retry was separately authorized. k6 installation and functional runtime-binding evidence are complete and reused. Historical future-approval / NOT TESTED language below describes PR7.1 and is superseded only by the [actual execution receipt](PR7_CONCURRENT_USER_RESULT.md).

Fixtures are now provisioned: 32 Students, second RA, eight four-member groups, eight projects/submissions and eight pending manual Tracker requirements. All writes except the explicit Student bootstrap used normal authorized application workflows and independent Preview readback. No cleanup or academic decisions followed. Private ownership/uncertain-write receipt: `C:\ThesiSHS-Private\PR7\fixture-manifest.json`.

Completed session preparation retained genuine cookies incrementally and reused completed logins. All 36 sessions and the staged workload are complete; the execution receipt owns actual results. Browser read-response capture proved timing-sensitive; remaining Students use the already observed deployment-global read templates, validated under each own genuine session with only the documented own-project Progress parameter varying. Every route receives an authenticated SSR/identity check; Tracker/Progress results receive project-scope checks. This is HTTP preparation, not hydration acceptance. Partial preparation cannot launch the workload.

Current execution entry points (local only, existing credentials/protection injected internally):

```powershell
$env:PR7_ALLOW_AUTH = 'owner-authorized-pr72'
node --require tsx/cjs scripts/pr7/run-session-preparation.cjs
# Only after complete 36-account preparation:
$env:PR7_ALLOW_LOAD = 'owner-authorized-pr72'
node --require tsx/cjs scripts/pr7/run-workload.cjs
# After the bounded workload/recovery window:
node scripts/pr7/analyze-workload.cjs
node scripts/pr7/collect-provider.cjs
```

The execution controller refuses replay, checks k6 options against complete private sessions, captures read-only academic/business digests before/after, observes database counters every 15 seconds through workload/recovery, and adds one separately recorded Admin read after observation. It retains private runner/provider diagnostics. A nonzero exit requires reconciliation, never automatic workload retry. The raw metric file remains ignored locally. Stop before PR7.3; no commit/push/deployment or optimization.

## Scope and decision

PR6 is owner-accepted and closed: core 12/12 PASS, Desktop PWA PASS, platform specialization 16/16 PASS, hosted delta 11/11 PASS. Reuse these results; UI/UX freeze remains. This is owner-reported evidence, not a new comprehensive certification.

Accepted SHA: `1d1d55faae4703a287bbbe710ace81fa2b07b652`. Immutable origin: `https://thesishs-j0dffwspk-thesi-shs-ai.vercel.app`. Deployment: `dpl_BFrfZapqoq4uRjLStYiaBG7vLVPT`.

Owner selected **32 Students + 1 MRA + 2 RAs + 1 Admin = 36 distinct users** during preparation. Current schema/validation permit only RA positions 1 and 2. Target remains 30; headroom is now 36. No six-RA/40-user claim or authority/schema change.

## Live preflight receipt

Read-only observations on December 8, approximately 15:30–15:45 Manila:

| Check | Result / evidence limit |
| --- | --- |
| Git | `feature/development`, accepted SHA, empty index. Pre-existing `AGENTS.md` and `CURRENT.md` publication receipt preserved. |
| Deployment | CLI explicitly reports Preview / Ready. Independent metadata matches exact SHA/project; Production branch is `main`. API target is null for this Preview; use CLI target classification too. |
| Protection | SSO enabled; anonymous GET `/login` returned 302 to `vercel.com`, redirects not followed. |
| Automation access | Existing bypass configured; one authorized GET `/login` returned 200 and actual password form. Token stayed in memory. No application login. |
| Database | Existing private operator profile, exact approved Preview/session route, strict TLS and live identity/role checks passed. One repeatable-read READ ONLY transaction matched all 38 migration hashes/timestamps. |
| Resource configuration | Selected variables are Preview-scoped. Storage host matches approved Preview database project ref; Production has a distinct reserved identity. No Production resource requests. Private Storage behavior reuses PR6 acceptance. |
| Sensitive runtime binding | `DATABASE_URL` is Preview-scoped but sensitive; API returns no readable value. **Direct deployed endpoint equality NOT VERIFIED.** An initial comparison with an unavailable value is not an actual mismatch. Confirm privately before execution. |
| Data API | Disabled per accepted owner PR6 evidence; fresh provider inspection NOT TESTED. Reconfirm unchanged before execution. |

Refresh operational facts before PR7.2. The private evidence receipt below records actual observations/authorization; it does not verify them automatically. Stop on uncertainty, wrong target or loss of protection. No configuration changes are needed for this preparation.

## Tool and exact changed files

Use local **Grafana k6 HTTP VUs**, with existing Playwright for sequential real login and representative desktop checks. No cloud load or fleet of browsers. k6 is not installed; installation/runtime validation remain pending. No application dependencies or lockfiles changed.

Reviewed primary documentation: [ramping executors](https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/), [threshold aborts](https://grafana.com/docs/k6/latest/using-k6/thresholds/), [request parameters](https://grafana.com/docs/k6/latest/javascript-api/k6-http/params/), [cookies](https://grafana.com/docs/k6/latest/using-k6/cookies/). Installed Next.js `server-actions.md` was read: action IDs are deployment-specific; Origin matters; HTTP 200 alone is not action success.

| File | Purpose |
| --- | --- |
| `scripts/pr7/contracts.mjs` | Fixed Preview/SHA, distribution, routes, evidence and Flight-response guards |
| `scripts/pr7/fixture-plan.mjs` | Offline namespace/account/group plan; no database executor |
| `scripts/pr7/inspect-preview.cjs` | Guarded read-only synthetic inventory/exact-ledger check |
| `scripts/pr7/prepare-sessions.mjs` | Sequential legitimate password login; private cookies and observed read-action templates |
| `scripts/pr7/workload.mjs` | k6 workload, stops and sanitized summary |
| `tests/pr71.unit.cjs` | Focused offline safety/contract checks |
| `docs/PR7_CONCURRENT_USER_HANDOFF.md` | This handoff |
| `docs/CURRENT.md` | PR6 closure / PR7 preparation status |

## Synthetic fixtures — separate hosted authorization required

Fresh read-only inventory selected only known `preview.*@example.com` and `pr7-*@example.invalid` namespaces, without names, passwords/hashes or personal accounts:

| Candidate ID | Current state |
| --- | --- |
| 1 | Active Admin, email eligible |
| 2 | Active Adviser, current singleton MRA, email eligible |
| 3 | Active Student, email eligible, one active group |
| 4 | Active Adviser, RA position 1, email eligible |

Only **one current RA** exists globally. Candidate labels do not authorize reuse. Resolve credentials, assignments and suitable synthetic versions privately. At least 31 more Students and one RA account/designation are needed if all four candidates can safely be reused. Prefer 32 new Students if reusing Student 3 would require moving membership or changing accepted history.

Offline reusable plan command:

```powershell
node scripts/pr7/fixture-plan.mjs pr72-20261208-review
```

The plan proposes eight groups of four Students, existing MRA and alternating assignments to two current RAs. Resolve actual cohort/catalog IDs and existing memberships first. Under separate fixture authorization, use existing Admin managed-account creation (`createManagedAccount` → `hashPassword`, bcrypt cost 12), Admin RA designation, and MRA group/member/RA-assignment workflows. Preserve singleton MRA and current RA position 1. Do not replace designations or move existing memberships merely to fit a plan. Ensure login eligibility through approved workflows; public signup/bulk OTP is excluded. Managed account creation does not send bulk OTP or certify AI eligibility.

Provision only synthetic projects, at most 10 MiB PDF versions and representative Tracker data through existing workflows. Each RA needs a currently assigned active group and accessible submission detail/PDF. Prefer suitable existing versions; never fabricate approvals, clearances, publication or academic decisions. Preserve existing history/Storage/audit/notifications. Keep actual IDs in a private manifest; collisions stop, never overwrite/reset. No direct SQL insert/upsert or automatic cleanup path is supplied. Reusing application workflows is the guarded provisioning approach for this capstone-sized set.

For later Production demonstration reuse, generate a new namespace, credentials and ID manifest against separately approved resources. Never copy Preview sessions/targets/objects automatically.

## Private configuration

Keep files outside the checkout in an ACL-restricted private directory. Windows `mode: 0600` is not NTFS ACL verification. Never attach credentials, sessions or raw private receipts to reports. Session output uses exclusive creation; use a fresh filename. Do not invent cookies/JWTs, credentials, action IDs or submission IDs.

| Variable | Purpose |
| --- | --- |
| `PR7_EVIDENCE_FILE` | Absolute private JSON safety/authorization receipt |
| `PR7_ACCOUNTS_FILE` | Absolute private JSON array of 36 actual synthetic credentials/routes |
| `PR7_SESSIONS_FILE` | Absolute private output/input with legitimate cookies and captured actions |
| `PR7_BYPASS_SECRET` | Existing bypass injected privately; never a command-line literal |
| `PR7_ALLOW_AUTH`, `PR7_ALLOW_LOAD` | `owner-authorized-pr72` only after actual approval |
| `PR7_SUMMARY_FILE` | Local summary destination |
| `K6_NO_USAGE_REPORT`, `K6_WEB_DASHBOARD` | Disable usage reporting and dashboard |

Evidence JSON: `origin`, `sha`, `target: "preview"`, ISO `checkedAt`; booleans `ready`, `anonymousDenied`, `authorizedAccess`, `dataApiDisabled`, `syntheticOnly`, `ownerAuthorizedPR72`, all true from actual checks. Also private 20-character refs `previewDatabaseRef`, `previewStorageRef`, `storageOrigin: "https://<previewStorageRef>.supabase.co"`, and `productionRefs` array. If Production remains unprovisioned, use its verified reservation `"reserved:unprovisioned"`; otherwise include every actual Production DB/Storage ref. Preview refs cannot overlap. Evidence must be under one hour old at authentication/load preparation start; refresh after long provisioning.

Accounts JSON: array records with positive unique actual `id`, `role` (`student`, `mra`, `ra`, `admin`), private `email`/`password`, `marker` and `routes`. Use exact base route lists from `contracts.mjs`; each RA additionally needs its own `/dashboard/adviser/submissions/<actual ID>`. Marker must be 4–80 ASCII letters/digits/spaces/underscores/hyphens and account-specific visible text/name present in **every** route, literally in server HTML as well as rendered text. Verify it privately first. A marker is a success sentinel, never authorization. The scripts do not forge sessions or use the Student-only mobile bearer endpoint for web roles.

## Exact commands

**Future PR7.2 commands are a handoff, not current permission.** Owner review, separate fixture/PR7.2 authorization and fresh safety checks come first. Run from repository root, individually; stop after any nonzero exit.

```powershell
# Offline verification:
node --test tests/pr71.unit.cjs
node --check scripts/pr7/workload.mjs

# Authorized read-only refresh, separate from offline checks:
node --require tsx/cjs scripts/pr7/inspect-preview.cjs 'C:\ThesiSHS-Private\Connections\preview-operator.env'

# PR7.2 setup only, if missing:
winget install --id GrafanaLabs.k6 --exact
k6 version
# If existing Playwright Chromium is missing, stop and resolve setup once:
# node node_modules/playwright/cli.js install chromium

# PR7.2 only, after fixtures and evidence are approved:
$env:PR7_EVIDENCE_FILE = 'C:\ThesiSHS-Private\PR7\evidence.json'
$env:PR7_ACCOUNTS_FILE = 'C:\ThesiSHS-Private\PR7\accounts.json'
$env:PR7_SESSIONS_FILE = 'C:\ThesiSHS-Private\PR7\sessions-run1.json'
$env:PR7_ALLOW_AUTH = 'owner-authorized-pr72'
# PR7_BYPASS_SECRET must already be injected by approved private tooling.
node scripts/pr7/prepare-sessions.mjs
if ($LASTEXITCODE -ne 0) { throw 'Stop: reconcile authentication preparation.' }

New-Item -ItemType Directory -Force -Path test-results/pr7 | Out-Null
$env:PR7_ALLOW_LOAD = 'owner-authorized-pr72'
$env:PR7_SUMMARY_FILE = 'test-results/pr7/summary-run1.json'
$env:K6_NO_USAGE_REPORT = 'true'
$env:K6_WEB_DASHBOARD = 'false'
k6 inspect scripts/pr7/workload.mjs
if ($LASTEXITCODE -ne 0) { throw 'Stop: inspect failed.' }
k6 run --out json=test-results/pr7/metrics-run1.json scripts/pr7/workload.mjs
```

Do not use `--http-debug`, cloud output, insecure TLS, arbitrary origins/stage overrides, or extra VUs. Never print environment dumps. Metric URL/error tags, bodies and capabilities are omitted; request names are fixed. Keep runner stderr private: transport errors can still contain a URL. Review/redact before sharing. Private sessions do not belong in `test-results` or Git. Stop after significant browser infrastructure failure; no repeated repair/retry loop.

Authentication is separate from steady load: one real password login per account, one context at a time, at least five seconds between accounts. Source login defaults are 10/account, 300/source and 1200/global per 15m; actual hosted overrides/other traffic may lower available quota. Stop on failure and reconcile; no automatic retry, parallel burst, rate-limit change or fabricated JWT. Record sequential preparation wall time separately; this is not a concurrent-login benchmark. The browser captures only dashboard notification/unread reads and RA PDF signing; it never opens messaging conversations (which would acknowledge messages).

## Workload and metrics

| Stage | Ramp | Steady |
| --- | --- | --- |
| Baseline | 0 → 5, 30s | 5 for 1m |
| Moderate | 5 → 15, 30s | 15 for 2m |
| Target | 15 → 30, 45s | 30 for 3m |
| Headroom | 30 → 36, 30s | 36 for 2m |
| Recovery | 36 → 0, 30s | 0 for 1m provider observation |

Total **11m45s**, excluding login preparation. Zero-VU cooldown issues no probe traffic; observe provider recovery. A later single read must be separately recorded. Baseline includes Admin/MRA/two RAs/one Student; headroom includes 32 Students. Lower-stage role proportions differ and must be reported.

HTTP reads rotate real Student dashboard/workspace/submissions/Tracker; MRA groups/submissions/Tracker/reports; assigned-RA groups/submissions/detail; Admin dashboard/users/groups/reports/activity logs. Delay 4–9s per page cycle. Notification preview and idle group-message unread actions replay no faster than 15s/VU using observed deployment-specific IDs/bodies. Notification preview normally refreshes on mount/open, not a timer; this approximates visits. Actions remain sequential per VU, matching Next.js dispatch.

Each RA signs and retrieves one authorized PDF at most once/minute. Only pinned Preview Storage origin plus `/storage/v1/object/sign/` is accepted; no app cookies/bypass header reaches Storage, no redirects followed. Signing TTL/renewal contracts are unchanged. Excludes AI, OTP, external notifications, message sends/read acknowledgments, PDF uploads and academic mutations. PDF downloads have real egress cost; include it in provider observations.

Browser preparation uses desktop 1440×900; k6 uses desktop UA and measures HTTP/SSR, not hydration/mobile/PWA. Advanced Admin oversight/Adviser review/report tools remain desktop per PR6. Existing mobile acceptance is reused, not re-certified. Browser/session capture and actual k6 execution remain NOT TESTED.

Targets: **≥99% ordinary valid success**, dashboard p95 preferably ≤2s, heavy Tracker/report p95 preferably ≤5s; zero exhaustion, authorization violations or academic integrity violations. Latency threshold breaches fail the run; success below 99% aborts after a 30s evaluation delay. Any authentication redirect/401, unexpected 403/semantic denial, 429/semantic rate limit, or recognizable connection-exhaustion response stops immediately without retry. Other HTTP/action/render failures count as unsuccessful valid requests. Notification/unread/PDF responses receive semantic checks, not HTTP-only success checks.

No expected-negative tests are mixed into valid-request success. Expected denials/rate limits from separately authorized checks are reported separately. Any denial in this positive-only run is unexpected. Zero denial responses does not prove absence of authorization leaks; reuse accepted authorization evidence and inspect provider/owner observations. HTML/Flight checks cannot prove every embedded business result. Confirm representative **nonempty** synthetic content before starting; empty pages alone are insufficient coverage.

Capture private before/after academic state, group/assignment/version IDs, history/audit counts and UTC/Manila window. During load/cooldown observe available Vercel durations/errors/function concurrency/resource use and Supabase CPU/memory/connections/pooler waits/Storage errors/egress. Availability depends on the current provider plan; no collector or provider setting is changed. Stop with Ctrl+C for exhaustion, real-user traffic, unexpected writes, leaked authority or changed academic state, including errors visible only in provider metrics. No optimization or automatic retry follows.

Outputs: `test-results/pr7/metrics-run1.json` (stage/role/request-tagged local samples), `summary-run1.json` (aggregate metrics/thresholds and explicit integrity/provider gaps), and Antigravity-authored sanitized `report-run1.md`. Assess **each steady stage** from tagged samples; aggregate p95 alone is insufficient. Report sample counts, latency/throughput, 2xx/3xx/401/403/429/5xx/transport outcomes, abort/recovery, provider metrics and before/after integrity. Missing provider metrics or unperformed integrity checks remain **NOT TESTED**, never zero/PASS. No cleanup follows automatically.

## Verification and remaining gates

Local focused tests **3/3 PASS**, Node syntax checks PASS, affected ESLint PASS, existing esbuild bundle check with external k6 modules PASS, offline fixture plan 36 slots/eight groups, `git diff --check` PASS. These are contract/syntax checks, not actual k6/browser/PostgreSQL load evidence. Actual k6 parse/runtime, browser login/action capture, provisioning, authenticated workload, provider metrics and integrity/recovery remain **NOT TESTED**.

Remaining: owner PR7.1 review and separate fixture/PR7.2 authorization; suitable synthetic credentials/groups/versions/Tracker data and second RA; private markers/manifest; k6/Chromium runtime setup; private deployed runtime binding confirmation and fresh safety evidence. No application defect requiring optimization was established. No commit, push, deployment, migration, hosted fixture creation or concurrent workload occurred. Stop for owner review and Antigravity handoff; no automatic PR7.2.
