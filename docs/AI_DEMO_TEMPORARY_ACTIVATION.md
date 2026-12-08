# AI-DEMO - temporary synthetic demonstration activation

Updated: 2026-12-08 (Asia/Manila). Local implementation ready for owner review; **hosted activation and actual Groq functionality NOT TESTED in this assignment**. December 9 demonstration / December 13 defense only through separately configured short windows. No commit, push, deployment, hosted configuration or provider call performed. PR1-PR7 remain accepted; PR7 closure HEAD is `44c0278a668dea2bbb7c0380c7d3da4366b4c04e`, accepted Preview source is `1d1d55faae4703a287bbbe710ace81fa2b07b652`. Neither baseline contains this uncommitted change.

## Existing architecture and smallest change

The existing `DeveloperAIEvaluation` panel is already embedded in the Adviser submission assistant and Admin Reports (`/dashboard/admin/reports`). Its Server Actions call `developer-ai-evaluation.service.ts`; current active account/role, same-origin and operator account allowlist checks precede the existing PostgreSQL quota and Groq transports. Preview-only identity checks pin the Git provider/repository/branch and canonical branch URL. Production, local development, tests/CI and missing metadata deny activation. No client flag supplies activation or identity.

This separate synthetic path does not grant institutional eligibility/consent. The normal institutional research and Admin interpretation code gates remain false with unfinished terms; real-content processing remains unavailable. The Student guide, mobile availability/layout, deterministic assistant, institutional approval workflow and normal authorization are unchanged. AI Workflow Assistant stays deferred.

Confirmed limitations before this change: the synthetic demo had an account allowlist but no expiry or synthetic submission-context allowlist; its Adviser service still used retired Co-Adviser delegation rather than the current RA authority resolver. Existing provider payloads were already strictly synthetic.

Changes are limited to:

- `lib/ai/developer-evaluation-config.ts`: reuse `GROQ_DEMO_ENABLED` and the strict account CSV; require a server-only approval JSON, explicit adult/synthetic operator certification, a valid start/expiry window of at most 24 hours, and unique reviewed synthetic submission IDs. Missing/malformed/future/expired approval denies by default.
- `lib/services/developer-ai-evaluation.service.ts`: require approved synthetic submission ID plus the existing current MRA/RA resolver and current group/submission scope. Retired Co `assignmentId` does not grant demo access. Existing before-dispatch/after-response configuration/account/scope rechecks now also enforce expiry and approval revocation.
- `tests/developer-ai-evaluation.unit.cjs`: extend the existing offline harness for temporary approval, current RA scope and denial/revocation cases. No new framework, provider, UI or dependency.

## Required server-only configuration

| Name | Purpose |
| --- | --- |
| `GROQ_DEMO_ENABLED` | Exact `1` enables consideration; unset or `0` denies. |
| `GROQ_DEMO_ALLOWED_USER_IDS` | Existing comma-separated allowlist, 1-16 distinct positive account IDs. Operator must independently confirm every listed account is an adult synthetic demonstration identity. Role/activity/assignment remain checked from current server records. |
| `GROQ_DEMO_APPROVAL_JSON` | New trusted operator manifest below; never accept it from an end user, request body/header or public environment variable. |
| `GROQ_API_KEY` | Existing server-only Groq credential; no new key, rotation or secret value is included here. |

Trusted existing Vercel runtime metadata must still identify `feature/development` in `AlterKiato/Capstone-Project-4th-year`, Preview in both environment labels, valid project/deployment/commit identity, and branch URL `thesishs-ai-git-feature-development-thesi-shs-ai.vercel.app`. Use that canonical branch origin for the demo; immutable Preview origins do not pass the existing same-origin policy. Keep Deployment Protection enabled and existing authorized access. Do not fabricate runtime metadata or loosen guards to resolve a failed availability check.

Illustrative approval JSON (not installed; exact account/submission choices require owner confirmation):

```json
{
  "adultSyntheticAccountsConfirmed": true,
  "startsAt": "2026-12-09T00:00:00Z",
  "expiresAt": "2026-12-09T12:00:00Z",
  "syntheticSubmissionIds": [10, 11]
}
```

This example covers **December 9, 08:00-20:00 Manila**, not the actual event schedule. Both timestamps must be valid UTC ISO strings, expiry later than start and no more than 24 hours apart. Exact expiry is denied (`now >= expiresAt`), not just the next calendar day. Submission IDs must be 1-64 unique positive IDs of independently reviewed synthetic versions. PR7 retained submissions 10-17 are candidate synthetic contexts; do not infer current authority, adulthood or new execution permission solely from that historical receipt. Select only the versions needed by the designated MRA/RA; current RA group assignment is still required.

`adultSyntheticAccountsConfirmed` is an explicit **trusted server-operator certification of every CSV identity**, not automated age verification, a user self-assertion or an institutional eligibility record. If the owner cannot establish adulthood/synthetic ownership, omit the account and leave approval disabled. No DOB, institutional verification timestamp, eligibility/consent row or general authentication rule is changed.

## Activation, expiration, deactivation and December 13 reuse

1. Owner reviews this source/configuration and confirms the adult synthetic account IDs and exact synthetic submission versions. Keep the flag off until a separately authorized protected Preview release containing this source is prepared. **Do not enable the old accepted Preview bundle: it lacks these new gates.** Publication/configuration access is outside this assignment.
2. For that separately authorized release, configure the existing server-side key and CSV plus the approval JSON, and opt in with `GROQ_DEMO_ENABLED=1`. Confirm the deployed current account/role/group assignment and trusted Preview metadata; no fixture bootstrap or institutional activation is implied. Use the existing synthetic evaluation panel, not the still-disabled institutional Live selector.
3. Before `startsAt` and at/after `expiresAt`, availability and generation fail closed automatically on server evaluation. No cron, migration, polling or operator intervention is needed for expiry. Configuration, role and resource scope are rechecked after quota reservation and after provider response; revoked/expired responses are not delivered.
4. To deactivate early, set `GROQ_DEMO_ENABLED=0` or remove approval and apply it to the serving runtime through a separately authorized configuration/redeployment operation. Vercel environment edits alone do not rewrite an already running deployment. Older deployments retain their own settings until replaced/otherwise disabled or their expiry; do not claim immediate cross-deployment revocation. Already sent provider requests cannot be recalled; previously displayed output is not retroactively erased. Existing UI revalidates on focus/visibility or another action; no background expiry polling is added.
5. For December 13, independently reconfirm participants/versions and replace the timestamps with a new window of at most 24 hours (for the same illustrative Manila hours, `2026-12-13T00:00:00Z` through `2026-12-13T12:00:00Z`), then apply the approved Preview configuration and explicitly opt in again. Reuse the existing credential without rotating it. Do not extend December 9's window across both dates or reset the usage ledger.

Limits remain **3 attempts/account/UTC day, 10 attempts globally/UTC day, 120-second per-account cooldown, one concurrent request globally**, with counted failures and existing timeout/output validation/no automatic retry. Configuration reactivation does not clear quotas or release a stranded global slot. If a worker leaves a slot unreleased, the existing guarded recovery procedure needs separate operational authorization; never reset it blindly.

## Server-enforced synthetic-data boundary

- Adviser input accepts only fixed question selectors and an approved submission context. Current MRA/RA authority and current submission/group scope are checked independently. The exact version allowlist is operator-controlled; a client `synthetic=true`, arbitrary prompt, excerpt, model or report is rejected by the strict request schema.
- Groq receives **only the bundled `RESEARCH_DEMO_EXCERPT` and reviewed writing question**, never the selected submission's PDF/text/title, group/account IDs, feedback, notes or chat. Submission IDs are authorization context, not provider payload. This is the existing fictional writing/follow-up demonstration, not actual PDF analysis or unrestricted research chat.
- Admin Groq receives **only fixed server-owned synthetic count bands** from `pilot-fixtures.ts`, not the on-screen institutional report or a database aggregate. Existing k=5/complement suppression and strict response schemas remain intact. It is fictional report interpretation, not an interpretation of live counts.
- No eligibility is inferred from a label, file name, client assertion or possession of a manuscript. Operator-reviewed version IDs plus server-owned fixed payloads establish the demonstration boundary. No manuscript/Storage/real institutional aggregate is fetched for provider dispatch. Provider errors return the existing unavailable/fallback result; no output is an academic decision.

## Actual verification and owner checklist

Offline focused tests: **27/27 PASS** (`developer-ai-evaluation.unit.cjs` 16, existing institutional Admin report suite 11). Actual service/configuration/current-role resolvers and transports run with synthetic persistence and mocked provider responses; unexpected network connections are forbidden. Cases cover default-off, strict approval/window, MRA and assigned RA success, Admin success, unlisted/inactive/wrong-role/Student denial, non-approved contexts/client data denial, exact expiry and in-flight expiry/revocation, retired delegation denial, current assignment checks, quotas, malformed/provider failure and unchanged institutional adult/consent/configuration gates. TypeScript `--noEmit`, affected ESLint and `git diff --check` PASS. No hosted Groq, real database, browser/device or provider configuration acceptance is implied.

Short owner review/acceptance checklist:

- Confirm the fixed fictional-content limitation meets the demonstration objective and review the exact adult synthetic account/version roster.
- Review default-off, event timestamps/timezone and the separate protected Preview publication/configuration gate; no Production activation.
- In a later separately authorized hosted check, confirm one intended MRA, assigned RA and Admin response within unchanged budgets; confirm a non-roster/Student/foreign-resource request is denied.
- Confirm fixed bands/fictional text and honest generated/unavailable labels, without real manuscript or report content leaving the server.
- Verify a short expiry/deactivation check and prepare the separate December 13 window without quota resets.

No local implementation blocker remains. Hosted readiness still requires owner review and separate Preview publication/configuration authorization, verified adult synthetic participants, a usable existing key/quota and actual hosted acceptance. **Stop for owner review; no commit, push, deployment, hosted AI activation, PD1.1 or AI Workflow Assistant work.**
