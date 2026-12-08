# PR7.2 - controlled Preview concurrency execution receipt

Updated: 2026-12-08 (Asia/Manila). **Recommended PASS for the intended 30-user demonstration and prepared 36-user headroom, within the tested HTTP read workload.** Owner-authorized distribution: **32 Students + 1 current MRA + 2 current RAs + 1 Admin = 36 distinct users**. Intended demonstration target: 30. [Execution contract](PR7_CONCURRENT_USER_HANDOFF.md). PR7.3 is now owner-accepted and closed locally; stop before AI-DEMO and Production preparation.

## PR7.3 owner acceptance and local closure (2026-12-08)

Owner accepts PR7.2 for the tested 30-concurrent-user demonstration and 36-user headroom. No performance optimization is authorized or needed for the agreed capstone targets. The measurements below remain the actual PR7.2 evidence; this closure performed no new hosted requests, load/regression/migration testing or database operations.

One bounded offline review compared the 51 saved database samples, k6 summary, provider summary and integrity comparison. The 23 rollback increments were each +1 in 23 sampling intervals: baseline 2, ramp-15 1, moderate 4, ramp-30 1, target 6, ramp-36 1, headroom 4, ramp-down 1, cooldown 1 and additional recovery 2 (interval classification by ending sample). Thus increments also occurred with zero active load, rather than only at peak concurrency or ramp-down. This cadence does not identify a transaction, query, actor or cause; background activity is a possibility, not a finding. All 4,436 completed requests succeeded, provider records reported no function error codes, deadlock delta was zero and all 28 covered integrity sets matched. Existing evidence identifies **no material application or integrity defect requiring escalation**. The **23 database-wide rollbacks remain unattributed**. No extra hosted diagnostics were initiated.

Retained limits: database CPU and pooler utilization/wait metrics unavailable; restricted runtime-state visibility; bounded short Preview HTTP read workload, not guaranteed Production capacity. Other PR7.2 measurement limits below remain intact.

Fixture disposition: retain all marked synthetic Students 7-38, RA 39/position 2, groups/projects 3-10, submissions 10-17, requirements 2-9, related assignments/memberships/audit/in-app notifications and private synthetic PDF objects. No deletion was performed. Future reuse needs a new scoped owner assignment, fresh target/current active-role/assignment checks and genuine unexpired sessions; old receipt/cookies/bootstrap exception grant no standing execution permission. Existing run/fixture refusal guards must not be bypassed or identifiers reused blindly. Future cleanup requires separate explicit authorization, private ownership-manifest reconciliation, dependency/Storage-object mapping and applicable backup/recovery safeguards. Preserve original Admin 1, MRA 2, RA 4 and unrelated records; do not delete by broad namespace alone or cascade into unrelated history. The private manifest is the ownership reference, not a public credential source.

Selective local closure includes only PR7 scripts, focused test, INDEX registration, this receipt/handoff and PR7 CURRENT entries. Pre-existing AGENTS.md bytes and the unrelated PR6-C publication receipt in CURRENT.md remain unstaged. Private credentials/cookies/configuration are outside the repository; all test-results/raw evidence remain ignored and excluded. Reuse accepted 4/4 focused-test and helper lint/syntax evidence; closure adds only necessary artifact/secret/path/whitespace checks. No push/deployment, UI/AI/configuration changes, fixture deletion or application optimization. **Stop before AI-DEMO and Production preparation.**

## Target and reused gates

Pinned Preview origin: `https://thesishs-j0dffwspk-thesi-shs-ai.vercel.app`, deployment `dpl_BFrfZapqoq4uRjLStYiaBG7vLVPT`, SHA `1d1d55faae4703a287bbbe710ace81fa2b07b652`. Ready / Preview / exact SHA and existing deployment protection were checked before execution. No Production resource requests or operations.

Official Windows winget k6 **2.4.0** installation, strict-TLS operator/database identity, exact 38-entry migration ledger, Preview-scoped Storage identity and distinct reserved Production identity were reused. Functional runtime/database binding was established at 15:57:35 Manila by one expected missing-bearer 401 and its correlated single Preview limiter increment/runtime connection, without extracting the sensitive runtime URL. Direct decrypted endpoint-string equality remains unverified; correlated runtime/SQL evidence is the accepted operational check. Accepted Data API-disabled and PR6 regression evidence were reused; no provider configuration or broad regression suite was repeated.

## Authorized fixtures retained

Owner explicitly approved exactly 32 new synthetic-only Student bootstraps after the normal managed UI was confirmed Admin/Adviser-only and public registration would require excluded OTP delivery. The bootstrap used existing bcrypt-12 hashing, verification requirement false with verified timestamp null, no institutional confirmation/AI eligibility, actor/target/ledger guards, one transaction and independent readback. Eleven existing-table preservation checks passed. No existing account was updated.

| Retained fixture | Actual IDs / state |
| --- | --- |
| New Students | 7 to 38, 32 marked synthetic accounts |
| Additional RA | 39, active RA position 2; original RA 4/position 1 and current MRA 2 retained |
| Groups | 3 to 10; four Students each, eight leaders, alternating RA assignments |
| Projects | 3 to 10, one per synthetic group |
| Initial submissions | 10 to 17, normal signed upload/finalization, Submitted; no review/decision/clearance/publication |
| Manual Tracker requirements | 2 to 9, pending/unverified, one per project |
| Synthetic PDF | Two pages, 3,724 bytes; generated and visually checked, no real manuscript data |

RA creation, groups/membership/assignments, projects/submissions and Tracker requirements used normal authorized workflows with independent Preview readback. Normal in-app fixture notifications were retained; no AI calls, external notification delivery or destructive cleanup. Private ownership/uncertain-write manifest: `C:\ThesiSHS-Private\PR7\fixture-manifest.json`; no pending fixture intent remained before load.

## Authentication and preparation

The owner populated the ACL-restricted email/password-only file; the agent resolved IDs and active roles/designations itself through Preview SQL. Existing Admin, MRA and RA normal logins succeeded. The first MRA browser diagnostic was unclassified; only the separately owner-approved diagnostic login was repeated, and it succeeded. No stored password hash was read/compared, fabricated session used, credential rotated or guard weakened.

All **36 genuine sessions** were complete at **17:13:04 Manila**. Completed logins were reused. Remaining first logins were sequential with five-second pacing. Preparation included authenticated page/identity checks and actual notification/unread/Tracker/Progress reads; RAs also had assigned submission/PDF access. Browser event capture stalled or missed reads; bounded timeouts were added, and remaining Students reused the observed deployment-global read templates, individually validated under their own genuine session and own project. Only Progress's documented own-project parameter varied. One diagnostic Student Tracker read returned 200 with correct scope. These tool-capture problems are separate from measured workload request failures. This is neither a concurrent-login benchmark nor hydration/mobile/PWA acceptance.

Private passwords stay solely in the original supplied credential file or generated fixture credential file. Sessions/actions stay in the ACL-restricted directory, never repository artifacts. Automatic approval review rejected a proposed duplicate plaintext-password output and a stored-hash diagnostic; duplicate output was removed and the hash diagnostic never ran. The authorized normal-login route was used successfully.

## Execution and evidence

The first local `k6 inspect` correctly refused authorization because inspect excludes system environment by default; no load was sent. The controller now uses the documented `--include-system-env-vars` for local inspection and an explicit empty local k6 config. Inspection then accepted the exact stages. No actual workload was retried.

Run started **2026-12-08 09:14:33 UTC / 17:14:33 Manila**. Stages: ramp to 5 in 30s / hold 60s; ramp to 15 in 30s / hold 120s; ramp to 30 in 45s / hold 180s; ramp to 36 in 30s / hold 120s; ramp down in 30s / zero-VU observation 60s. Planned workload duration **705s**. Read-only database observation continues for 780s, including additional recovery. Authentication/denial/rate-limit/exhaustion/scope violations abort; ordinary valid success below 99% aborts after its 30s evaluation delay. Dashboard/heavy p95 thresholds remain 2s/5s.

Load rotates actual SSR pages, sequential observed read actions and at-most-once-per-minute assigned RA PDF signing/downloads. Tracker latency includes its page plus actual Tracker/Progress read durations; reports/activity logs use page latency. Think time is 4 to 9s. It excludes AI, OTP, external notifications, messaging acknowledgments/sends, uploads and academic mutations. Positive Student Tracker/Progress responses are checked against confirmed project IDs. No negative authorization probes are mixed into valid-request success; accepted authorization evidence is reused. Zero positive-run denials alone cannot establish universal absence of leaks.

Before load, one repeatable-read READ ONLY snapshot captured opaque digests/counts for **28 covered table/authority sets**, including submissions, evaluations, revisions, clearances, repositories, assignments, notifications, messages, activity logs and account authority. Passwords, tokens and email columns were excluded from account selection; raw business values were not output. Operational auth/limiter state is excluded. After-load comparison **PASS: all 28 covered sets matched**, no changed table/authority digests.


## Actual stage measurements

All **4,436 completed HTTP requests returned 200 and passed semantic checks**; 2,097 iterations completed. Authentication failures/redirects, unexpected denials, 429/rate-limit responses, recognized connection-exhaustion responses and detected Student project-scope violations: **0 each**. All configured thresholds passed; no abort or workload replay. Twenty requests were successful private PDF downloads. No 3xx/401/403/429/5xx or completed transport failures were recorded.

Times below are milliseconds. HTTP p95 covers individual requests. Heavy p95 covers actual Tracker page plus sequential Tracker/Progress reads, or reports/activity-log page requests. Parentheses give dashboard/heavy sample counts. Stage request counts use request tags; semantic-success completion tags can shift a boundary sample into an adjacent stage.

| Stage | Users / duration | HTTP samples | Valid success | HTTP p95 | Dashboard p95 (n) | Heavy p95 (n) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| ramp-5 | 0 to 5 / 30s | 23 | 100% | 1045.37 | 1055.75 (4) | 470.42 (1) |
| baseline | 5 / 60s | 88 | 100% | 575.12 | 895.30 (10) | 407.55 (9) |
| ramp-15 | 5 to 15 / 30s | 86 | 100% | 569.66 | 785.12 (13) | 605.76 (6) |
| moderate | 15 / 120s | 535 | 100% | 500.04 | 608.96 (54) | 572.49 (54) |
| ramp-30 | 15 to 30 / 45s | 323 | 100% | 528.03 | 682.15 (38) | 712.02 (26) |
| target | 30 / 180s | 1618 | 100% | 519.42 | 819.63 (159) | 807.21 (155) |
| ramp-36 | 30 to 36 / 30s | 304 | 100% | 613.93 | 842.28 (32) | 876.46 (30) |
| headroom | 36 / 120s | 1290 | 100% | 465.24 | 634.67 (122) | 799.39 (122) |
| ramp-down | 36 to 0 / 30s | 169 | 100% | 440.55 | 523.66 (21) | 569.42 (15) |
| cooldown | 0 / 60s | 0 | No requests | N/A | N/A (0) | N/A (0) |

Steady throughput: **1.47 / 4.46 / 8.99 / 10.75 requests/second** at 5 / 15 / 30 / 36 users. Actual distinct user slots were 5 / 15 / 30 / 36; role samples confirmed respectively **1 / 11 / 26 / 32 Students**, each with **two RAs + one MRA + one Admin**. Sessions were distinct; no account was duplicated across VUs.

Overall dashboard p95 **751.31 ms** (threshold 2,000 ms); heavy p95 **805.89 ms** (threshold 5,000 ms). Target/headroom holds completed for their full configured durations. k6's zero-ending ramping-VU executor exited at **09:25:19 UTC / 17:25:19 Manila** once active users reached zero, about 646 seconds after controller start; the configured final 60-second zero-user cooldown was observed by the separate monitor, which continued through **09:27:32 UTC / 17:27:32 Manila**. This is not a 705-second active-load claim or an abort. No application traffic was added during cooldown.

## Available infrastructure and errors

Vercel returned **4,419 request records and 4,419 function records**, all status 200, pinned deployment/Preview, all request user agents matching this k6 runner, no reported function error codes. Runtime-log query returned zero records. No log-query pagination cursor remained. Function duration p95 **453 ms**, Active CPU p95 **89 ms** / max **746 ms**, maximum reported per-record peak memory **419 MB**. These are provider invocation measures, not total database CPU, function concurrency or a configured memory ceiling.

| Steady users | Function records | Duration p95 ms | Active CPU p95 ms | Peak memory MB | Sampled max DB / runtime sessions |
| --- | ---: | ---: | ---: | ---: | ---: |
| 5 | 83 | 518 | 158 | 287 | 17 / 6 |
| 15 | 532 | 433 | 89 | 401 | 19 / 8 |
| 30 | 1607 | 458 | 87 | 412 | 21 / 10 |
| 36 | 1291 | 389 | 66 | 411 | 21 / 10 |

Provider app records exceed completed k6 app samples by **three** (4,419 versus 4,416, excluding 20 Storage downloads). All provider requests identify this runner. Provider start timestamps and completed client timing samples differ, and ramp-down may interrupt client samples; no per-request correlation was retained to prove the precise explanation. Counts are reported independently, not forced to match.

The **51 read-only database samples**, approximately every 15 seconds from 09:14:33 through 09:27:18 UTC, observed total sessions **16 initially / 21 peak / 10 finally**, runtime-role sessions **6 initially / 10 peak / 0 finally**. Server `max_connections` was 60; this is not the effective pooler quota or proof of 39 spare application connections. Cumulative deltas: **27,213 commits, 23 rollbacks, zero deadlocks, 19,779,720 temporary bytes**. Rollbacks/temp usage cannot be attributed to particular queries/requests or classified as request errors from these database-wide counters; no corresponding client/function error was observed. Block read/write timing remained zero, but timing collection was not independently established. No confirmed application bottleneck was identified with available evidence; no optimization followed.

**Unavailable measurements:** Supabase database CPU/memory, pooler quotas and wait durations, runtime active/idle/lock details (operator visibility hides them), exact function concurrency, query-level rollback attribution, and provider Storage aggregate egress/error metrics. Client Storage downloads/signing succeeded, but the 3,724-byte fixture does not establish 10-MiB PDF performance. No provider permissions/settings/plan or application logging were changed to obtain more data. Empty runtime logs and zero response heuristics do not prove universal absence of internal database errors.

## Recovery, disposition and retained artifacts

Database observation continued beyond the 60-second zero-VU cooldown. Runtime-role connections fell **10 to 0** by the final sampled interval; total sessions fell **21 to 10**. The separately recorded Admin dashboard read at **17:27:34 Manila** returned **200**, correct identity/no render error, **1,613 ms wall time**. Observer exit code **0**. After-load integrity at the end of this process matched all **28 covered sets** with **no changed digests**. Auth/limiter operational records are intentionally outside this comparison.

**Recommendation: PASS for the prepared 30-user demonstration and 36-user headroom.** Both steady stages exceeded the 99% valid-success target, met dashboard/heavy latency thresholds and showed no detected exhaustion, scope breach or covered academic-state change. This verdict is bounded to this short protected Preview HTTP read mix, role distribution, synthetic dataset and available telemetry. It is not capacity evidence for concurrent logins, mutations, AI/external services, full-size manuscripts, browser hydration, physical devices, long-duration soak or Production. Missing metrics and the unattributed rollback/record-count differences remain explicit limits, not zero-valued measurements or confirmed defects.

No installation or private-configuration blocker remains, and no minimum owner action is required to complete this authorized run. Stronger provider/query-level diagnostics would require separately available read-only access/evidence; they were not made a new setup requirement. No fixture cleanup was performed. Credentials/sessions, ownership manifest, 33 new accounts, eight groups/projects/submissions/requirements and synthetic Storage objects remain retained. Existing authorized accounts remain intact.

Evidence: ignored local `test-results/pr7/metrics-run1.json`, `summary-run1.json`, `analysis-run1.json`, `actual-role-distribution.json`, `workload-control.json`, `database-samples.jsonl`, `infrastructure-analysis.json`, `provider-summary.json`, `integrity-before.json`, `integrity-after.json`, `student-bootstrap.json`, and the synthetic PDF/render artifacts. Raw provider/runner diagnostics and credentials/cookies remain only in the ACL-restricted private directory. `report-run1.md` is the short sanitized handoff, authored by Codex from actual measurements.

Focused contract tests **4/4 PASS** are reused; the Tracker scope delta extended the original three cases. Actual k6 inspection/execution, affected helper syntax/lint and final diff checks are separate evidence from application regression acceptance. No accepted broad regression suite was repeated. Branch/HEAD remain `feature/development` / `1d1d55faae4703a287bbbe710ace81fa2b07b652`, index empty; pre-existing `AGENTS.md` hash remains `F1A9F11CE1978F92B0FF0565636500D3D4FBA254A71A0B945BDE27995B3BCD48`.

**PR7.2 stopped before PR7.3; the separately authorized PR7.3 closure is recorded above.** No Production traffic/operations, migrations, credential rotation, protection/auth/rate-limit weakening, AI/bulk external notifications, application optimization, unrelated record edits, destructive cleanup, commit, push or deployment.
