# ThesiSHS AI — Development and Protected Preview Playbook

> Current routing (2026-12-04): manual UI/UX polishing is owner-confirmed complete; repository/documentation consolidation is complete locally. [CURRENT](CURRENT.md) owns the checkpoint and [DEPLOYMENT](DEPLOYMENT.md#release-preparation-checklist) owns the upcoming separately authorized 0029-to-0033 Preview preparation. Old next actions, exact-source pins and local-only activation evidence below are dated; they do not authorize an expanded upgrade or hosted activation.

**Updated:** 2026-11-30 (Asia/Manila). Canonical operating procedure for small feature batches. This document grants no execution permission. Current progress belongs in [CURRENT](CURRENT.md); dated evidence belongs in [Master Context](MASTER_CONTEXT_UPDATED.md) and the affected feature handoff; configuration and synthetic fixtures belong in the [Preview baseline](VERCEL_PREVIEW_BASELINE.md); incident causes and established remedies belong in the [prevention register](PHASE10_S34B1_PREVIEW_OPERATOR.md#preview-prevention-register).

## WP4-PAC operating handoff (2026-11-30)

WP4 protected Preview acceptance is **OWNER-REPORTED 53/53 PASS across eight checkpoints, CLOSED / PASS with no outstanding defects reported**; [the WP4 closure](WP4_CONSOLIDATED_CLOSURE.md#wp4-pac-consolidated-preview-acceptance-2026-11-30) owns results and limitations. Preview migrations through 0029 (30 entries), runtime privilege verification and publication/acceptance are recorded complete. Reuse these accepted prerequisites instead of replaying migrations or repeating accepted suites. The revised roadmap prioritizes improvements before Production. WP5-A implementation/publication are owner-reported complete; WP5-B implementation and Production preparation are deferred. After this documentation review, separately scope UI/UX design foundations.

OAuth configuration lesson: use an exact canonical callback in both the application and Google Cloud, without an empty query delimiter (`?`), tracking parameters, fragment or trailing whitespace. The owner reports that removing trailing question marks from both callbacks and redeploying resolved linking. The original specific provider error was not conclusively identified; retain sanitized diagnostics. The proposed noncanonical callback guard remains deferred/unimplemented. Environment edits require a separately approved deployment before acceptance; an older immutable deployment retains its previous configuration. This reconciliation changes no configuration or operating authorization.

## 1. Default: two prompts per feature batch

**Permanent release direction (owner decision, 2026-11-29):** Local → feature/development → protected Preview → manual acceptance → separately approved merge into main → stable Production. Continue later development through Local/Preview independently. [WP4 closure](WP4_CONSOLIDATED_CLOSURE.md) owns the current delta/readiness and [the roadmap](THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md) owns release ordering. This extends the release destination without changing the operating steps/authorization gates below or adding CI/CD infrastructure. Production needs isolated database/private Storage and its own security/readiness approval.

**Prompt 1 implements the approved feature and, only if explicitly authorized, creates one reviewed local commit. Prompt 2 publishes that pinned commit to protected Preview after explicit push/deployment authorization.** Owner-led acceptance follows publication, one action at a time. Simple batches may use one prompt containing both explicitly authorized checkpoints, conditional on every applicable gate passing. Two prompts are a default, not permission to cross a security boundary.

Before a Preview push, read this playbook and the affected baseline sections, current `AGENTS.md` and CURRENT. Retrieve only relevant Source of Truth contracts and historical feature evidence; do not read full accumulated histories automatically. Inspect actual Git state and affected source. Treat dated handoffs as historical evidence, never reusable authorization. Preserve unrelated work. Prefer the smallest check that detects a concrete changed risk; reuse accepted evidence when its dependencies are unchanged. Do not turn routine UI work into a complete infrastructure or recovery audit.

## 2. Compact dependency check before coding

Record each row as **changed / unchanged / not applicable**, with only the affected prerequisite, existing evidence and next check. Resolve implementation dependencies before coding; do not connect to hosted services merely to fill this table.

| Dependency | Change-sensitive question |
|---|---|
| Schema and migration operator | Does the feature need a migration? Does the actual intended local database have it? Can the guarded Preview operator inspect and apply exactly that transition? Source files alone prove neither applied state nor operator support. |
| Grants and authorization | Which runtime permissions and current role/account/paper/assignment checks change? Prepare minimum-grant support and focused denial/integrity tests in the same batch. |
| Existing local/Preview data | Does current ledger or workflow state satisfy the feature? Reuse the baseline fixture inventory before proposing creation; do not reset history to fit a test. |
| Private Supabase Storage | Does upload/signing/path/TTL/policy behavior change? Development and Preview share test Storage; local PostgreSQL does not make a Storage workflow local-only. |
| Authentication and session | Are login, active-account/current-role checks, session lifetime or revocation affected? Test the changed boundary. |
| Environment and scopes | Any new/renamed variable, target, origin, routing or secret scope? Compare names/scopes only; reuse unchanged baseline evidence. |
| Notifications and providers | Any new recipients, privacy exposure, post-commit side effects or external calls? Keep failures isolated and Groq/Resend disabled. |
| Fixtures and acceptance | Which existing disposable account/paper/version and current status are needed? State safe actions, owner authorizations and deferred coverage before testing. |

For UI work read `DESIGN.md` and applicable UI guidance; retain accessibility, responsiveness, usability, themes, routes and workflow semantics. Anti-Slop is inactive historical guidance: do not automatically load or apply it, even for UI tasks, unless explicitly requested by the owner. Existing visual direction is subject to the upcoming overhaul. Read relevant installed Next.js guides before writing application code. Preserve UI → Server Actions → Zod → services → repositories → Drizzle layering and server-side authorization.

## 3. Risk tiers and execution boundaries

| Tier | Scope | Minimum relevant checks |
|---|---|---|
| **A — UI/read-only** | Layout, CSS, read-only views/queries | Affected behavior, accessibility and query scope; focused static/build checks when relevant; Git and Preview routing delta. No comprehensive database audit. |
| **B — Authentication, permissions, data-writing** | Sessions, submissions, feedback, publication, enrollment | Tier A plus focused authorization/data-integrity regressions, intended test resource, reusable synthetic records and bounded acceptance prerequisites. |
| **C — Schema/infrastructure/sensitive resources** | Migrations, grants, Storage policy, secret scope, Production routing | Prepare reviewed operator support with implementation. Before execution require separate explicit approval, exact resource/target/source/ledger/grant checks and risk-appropriate preservation/recovery. |

Assign the highest applicable tier; a UI label does not hide a write or permission change. Preparation of an approved additive migration/operator is local work; an unexpected security-sensitive or destructive requirement stops at its applicable approval boundary.

Separate explicit authorization remains required for hosted migrations/grants, destructive or unbounded changes, new fixture creation/cleanup, push/deployment, sensitive configuration changes and all Production operations. Publication alone authorizes none of those other actions. Reusing fixtures is not authorization to mutate them. A single prompt can pre-authorize precise safe conditional steps; unmet gates stop only the dependent operation.

**Hard stops:** wrong/unverified sensitive-write target or Production isolation, unexpected remote/commit, secrets exposed, cross-user authorization failure, automatic destructive database step, or actions beyond approved scope. **Supabase Data API must ALWAYS remain disabled in Preview and Production, including testing.** If enabled is observed, stop and report; never toggle it or use REST/PostgREST as a migration/runtime fallback. Retain strict CA/hostname TLS, private credential-file safeguards, runtime/operator separation, private PDFs, audit/history and Deployment Protection.

Follow the [release policy](SOURCE_OF_TRUTH_UPDATED.md#future-release-policy-owner-decision-2026-11-05). Routine releases do not require repeated synthetic-account backup/restore setup. Existing guarded operators retain their own prerequisites: the 0017 backup gate and the historical 0016-only waiver are not interchangeable. Destructive work needs its separately approved recovery precautions.

## 4. Prompt 1 — implementation and local Git checkpoint

1. Inspect actual branch/HEAD/index/tree, approved specification and affected source/contracts. Identify dependencies using section 2, classify A/B/C and consult only applicable prevention entries.
2. Implement the complete approved batch. Prepare needed additive migration, operator compatibility, minimum-grant plan and acceptance support together. Keep hosted execution separately gated. Reuse existing Preview fixture inventory.
3. Run focused unit/integration and authorization checks, relevant lint/TypeScript and build checks. Include changed transport/persistence boundaries rather than only component mocks (for example multipart FormData normalization). Distinguish doubles, real local database tests and hosted evidence. No hosted test mutation without approval.
4. Inspect the diff for secret disclosure, authorization/schema regressions, install/build migration or seed side effects, and unintended changes. Check tracked diffs and each approved new/untracked file for whitespace before staging; after separately authorized exact-path staging, run `git diff --cached --check` over the entire index, including additions, before committing. See section 7.1 for the native new-file check. Fix routine test whitespace, documentation reconciliation and commit preparation in this same checkpoint. Update only affected canonical documentation.
5. If committing was explicitly authorized, review exact file scope, branch, parent, remote ancestry, staged diff and whitespace; create **one local commit**. Preserve unrelated modifications; no broad staging, push, merge or deployment. If committing was not authorized, leave edits unstaged and report that status.
6. Return SHA (or explicitly no commit), tier, validation and evidence limits, new variables/schema/operator/grant implications, fixture prerequisites, concrete blockers and the smallest next action.

Do not spawn a new planning checkpoint for routine corrections. A meaningful failure or unexpected sensitive/destructive dependency justifies a bounded stop and specific next step.

## 5. Prompt 2 — guarded Preview publication

1. Confirm explicit authorization covers **one normal fast-forward push and its automatic protected Preview deployment**. Pin exact local HEAD on `feature/development`; require clean working tree and index. Confirm origin URL, destination ref and fresh remote tip through an authorized read-only remote query/fetch; verify remote is an ancestor of pinned HEAD. Stop on drift/divergence; no force push, merge, rebase or `main` advancement.
2. Review only changes since the prior reviewed/published checkpoint: dependencies, scripts/CI, build/install overrides, routing, env, auth, schema and Storage. Reuse previously accepted repository/project, branch mapping, protection and variable-scope evidence in the baseline unless affected or contradicted. Verify only new/changed variables and routing; do not rediscover all 16 entries.
3. For schema-dependent code, establish that the **separately approved** migration and minimum grants are applied to the correct Preview target using applicable durable receipts/current delta checks. Source presence or a local migration does not suffice. If required state is missing/unverified, stop publication of incompatible code; do not run the migration under push approval.
4. Perform **one authorized fast-forward push** of the pinned commit to `origin/feature/development`. Observe the Git-triggered protected Preview build. Do not create an additional CLI deployment or retry a push after an uncertain result; inspect the remote/deployment first.
5. When accessible, verify deployed SHA, Preview environment, status, URL and protection. If access is unavailable, use the section 7 fallback and label each missing fact. A GitHub deployment-completed notification is a reported completion, not independent Ready/runtime acceptance.
6. Return pinned SHA, Preview URL, observed deployment status/provenance, configuration deltas and a short acceptance procedure: intended fixture, changed feature, one affected prior workflow/role restriction and remaining gaps. **Stop before executing the user workflow.** Do not automatically submit, finalize, delegate, enroll, publish records or clean up data.

A historical passed check is reusable evidence, not a claim that the present deployment was inspected. Missing noncritical metadata is not automatically a Tier A publication blocker when unchanged accepted evidence remains consistent. Exact deployed SHA/environment/protection may remain unconfirmed and must be reported as such; never turn that uncertainty into PASS.

## 6. Owner-led manual acceptance

The **owner performs hosted user-facing acceptance**. Codex gives **ONE action at a time**, with fixture/current-state prerequisite, expected visible result and any authorized mutation made explicit. Wait for the owner's **PASS / FAIL / BLOCKED** before the next action. A short overall checklist may accompany publication; execution remains sequential and owner-led.

Reuse safe historical synthetic records after fixture lookup. Obtain owner authorization for actual hosted mutations; fixture reuse does not permit resets. Preserve submissions, feedback, assignment/audit rows, notification history and Storage objects. Previously accepted tests repeat only when an affected dependency or contradiction justifies it. Focused technical verification remains useful for unit tests, authorization regressions and repeatable technical checks; whole browser user workflows are not the default. Necessary automation is sequential, bounded and resource-limited.

Record **local automated**, **owner-reported hosted**, **deployment metadata**, **BLOCKED** and **NOT TESTED/deferred** separately. Full device/reliability/security/expiry gates and Production readiness remain separate. A partial accepted scope can close as **PARTIAL PASS** while named coverage remains untested. Fix observed failures narrowly and obtain new commit/push approval when needed.

## 7. Anti-loop escalation

Attempt the approved authenticated inspection channel **once**. If unavailable, classify it as **TOOLING / EVIDENCE ACCESS**, then use accepted dated evidence or owner Dashboard screenshots where sufficient. Request only facts that evidence cannot establish. Continue the existing checkpoint when applicable gates pass; do not repeatedly repair unrelated browser tooling or duplicate accepted configuration checks. No cookie extraction, protection bypass or token request.

| Classification | Response |
|---|---|
| Application failure | Capture the affected behavior and repair/retest the narrow defect. |
| Configuration failure | Identify the wrong setting/target; obtain required configuration authorization before changing it. |
| Tooling failure | Use the one-attempt fallback above; do not label it an application defect. |
| Missing evidence | Name the exact required fact and smallest suitable observation; advisory gaps do not become blanket release gates. |
| Authorization/security failure | Stop the affected operation, preserve evidence and resolve the applicable hard requirement. |

The intended public CA certificate's visibility advisory is nonblocking by itself; it is not independent proof of TLS failure. Actual CA/hostname verification failures, wrong target, secret exposure or disabled-Data-API violations remain security gates. See the [incident register](PHASE10_S34B1_PREVIEW_OPERATOR.md#preview-prevention-register) for established resolutions and fresh-check triggers.

### 7.1 E1P lessons and narrow failure recovery

The [evaluation operator handoff](FEATURE_E1PP4A_PREVIEW_EVALUATION_OPERATOR.md#current-handoff---e1p-p4b-complete-2026-11-19) records completed 0021–0023 and pending application publication/E1E. Use that completion receipt; never replay the migration to prepare a push.

- **Reuse evidence and discover approved access.** Consult the baseline, affected handoffs and sanitized local reports for existing private operator profile locations before declaring access unavailable. For E1P, the approved profile was already recorded outside Git. Use the existing private-file/configuration guards only within the current authorization; permission denial does not establish file absence. Do not copy credentials, search unrelated private directories or connect merely to rediscover accepted configuration. Refresh only affected or contradictory evidence, retaining its date and limits.
- **Catch new-file whitespace early.** `git diff --check` omits untracked files. For each exact approved new text path, use the native comparison below; it catches the E1P extra-blank-line-at-EOF defect without touching the index. Then require the full staged check after authorized staging. Never broad-stage to make a check see a file or silently alter unrelated formatting.
- **Classify assertions before recovery.** A literal quoted-identifier expectation can reject a valid PostgreSQL backup. Verify exact schema/object/owner semantics for quoted and unquoted identifiers, not line counts or arbitrary quote stripping; use the bounded contract in the evaluation handoff. Compare persisted database values without treating driver `Result`/plain-array prototypes as data drift. Preserve sanitized diagnostics and distinguish an assertion defect from missing ownership, corrupt archives, changed records, wrong targets or privilege failures.
- **Retain valid backup evidence.** Preserve the archive, checksum, inventory, decoded metadata and private ACL evidence. Reuse an artifact only after its required integrity, completeness, recovery, source/target/catalog/data binding and freshness conditions pass. Renew a receipt only after actual revalidation under the existing policy; do not merely change its timestamp, extend expiry or create a redundant export to refresh evidence. A genuinely unsuitable artifact requires separately authorized preparation; offline decoding is not a restore test.
- **Resume the affected step.** When a tooling-only defect is confirmed and its correction is authorized, test that correction with synthetic offline cases, recheck affected prerequisites and continue the existing checkpoint. Keep target/source/ledger/TLS/privilege/lock/backup/preservation guards intact. Do not turn a harmless representation fix into a new phase, framework, repeated full audit or duplicate acceptance run. Unexpected sensitive-state discrepancies remain hard stops. After any attempted or uncertain migration, inspect durable state before deciding anything further; never automatically retry, restore or repair history.
- **Keep authorization separate.** Migration/grant and other hosted writes, private backup preparation, local Git commits, push/automatic protected deployment and all Production operations each require their applicable explicit scope. A tooling fix or completion receipt authorizes none of those actions by itself. Preserve protected pending files; update the affected unprotected handoff with exact completed/pending evidence instead.

Native checks (read-only; replace the placeholder with one approved path, not a glob):

```powershell
$previewNewPath = '<exact-approved-new-text-path>'
if (!(Test-Path -LiteralPath $previewNewPath -PathType Leaf)) { throw 'Approved new file missing' }
$previewWhitespace = @(git -c core.whitespace=blank-at-eol,blank-at-eof,space-before-tab,cr-at-eol -c core.safecrlf=false diff --no-index --check -- /dev/null $previewNewPath 2>&1)
$previewWhitespaceExit = $LASTEXITCODE
# --no-index returns 1 for a clean nonempty addition, 0 for identical/empty input.
# A missing/unreadable path can also return 1: require an existing file AND no diagnostics.
if ($previewWhitespaceExit -notin @(0, 1) -or $previewWhitespace.Count -ne 0) { throw 'New-file whitespace or path check failed' }

# Only after separately authorized exact-path staging:
git -c core.whitespace=blank-at-eol,blank-at-eof,space-before-tab,cr-at-eol diff --cached --check
if ($LASTEXITCODE -ne 0) { throw 'Staged whitespace check failed' }
```

The `-c` settings apply only to these commands, allowing conventional CRLF while retaining EOF/trailing-whitespace checks. The focused offline command regression is `node --test tests/preview-checkpoint-whitespace.unit.cjs`; existing backup receipt guards can be selected with `node --import tsx --test --test-name-pattern="backup is fresh" tests/preview-evaluations.unit.cjs`. Neither command authorizes database access or Git writes.

## 8. Reusable prompts (future instructions; no present authorization)

### Prompt 1 template — approved feature batch

```text
Read AGENTS.md, CURRENT and affected Preview playbook/baseline sections; select relevant contracts, architecture/database guidance and prevention entries through INDEX. Implement only this approved feature specification: [paste exact approved scope, roles, validation rules and exclusions]. Do not infer the entire roadmap as approved.

Inspect actual Git/source state; identify dependencies before coding and classify Tier A/B/C. Reuse current-Main/paper authority and existing architecture. Prepare any approved additive migration, guarded operator compatibility, minimum-grant plan and acceptance prerequisites in the same batch. Use the reusable Preview fixture inventory; do not create/reset fixtures. Read installed Next.js guidance and DESIGN.md/applicable UI guidance when relevant; do not load/apply inactive Anti-Slop unless explicitly requested by the owner.

Run focused relevant tests/static/build checks, inspect secret/authorization/schema regressions, correct routine test/documentation issues and update only affected docs. I authorize ONE reviewed local commit containing only this approved batch after applicable checks pass. Preserve unrelated work. Stop for an unexpected security-sensitive/destructive requirement. No push, deployment, database/Storage connection or hosted mutation, configuration change or provider call is authorized. Return SHA, validation/evidence limits, Preview dependencies and the smallest next action.
```

### Prompt 2 template — publish the reviewed R1 checkpoint

```text
I authorize ONE normal fast-forward push of reviewed R1 commit [full SHA] from feature/development to origin/feature/development in AlterKiato/Capstone-Project-4th-year and its automatic protected Vercel Preview deployment. Read the playbook/baseline/current handoff. Verify pinned HEAD, clean tree/index, destination, fresh remote ancestry and applicable delta checks. Reuse unchanged accepted Vercel configuration evidence; check only affected routing, scripts and new/changed variable names/scopes. Preserve protection; no force push or main change.

If R1 needs schema/grants, publish only after the separately approved exact migration/minimum-grant result is established on the intended Preview target: [receipt/reference, or not applicable]. Stop incompatible publication if missing; this prompt does NOT authorize migration/grant execution. Push once, observe the automatic deployment, and report URL, deployed SHA/environment/protection/status when accessible with evidence limits. Use the one-attempt tooling fallback.

Prepare a short owner-led acceptance procedure using existing safe fixtures, one action at a time when I begin testing. Stop before executing it. No hosted user-workflow writes, fixture creation/cleanup, Storage operation, sensitive configuration change, provider call or Production operation is authorized.
```

Replace placeholders before use. Schema execution can require an additional explicit authorization; the two-prompt default never waives it. The owner reviews this documentation checkpoint before authorizing a documentation commit or beginning separately scoped development.
