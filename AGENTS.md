<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# ThesiSHS AI — Standing Agent Instructions

## Start with the assigned task

- ThesiSHS AI is an undergraduate capstone maintained by a sole developer. Prefer the smallest secure, maintainable solution; no enterprise modernization by default.
- Use Medium reasoning for normal implementation, Low for minor edits, and High only for exceptional complexity. Match investigation and verification effort to the actual risk.
- Read [CURRENT](docs/CURRENT.md) first, then the current owner assignment and actual Git baseline. Read only directly relevant contracts/source; do not load whole historical reports unnecessarily.
- Verify branch, HEAD, index and working tree; recorded SHAs are historical until checked.
- Use [INDEX](docs/INDEX.md) to select relevant contracts and source, not entire document histories.
- The current owner assignment controls scope and authorization; historical permissions do not persist as execution grants.
- Prefer the simplest secure, maintainable capstone implementation and essential focused checks.
- Do not reopen accepted work or repeat unchanged suites without a changed risk or confirmed defect.
- Keep unrelated work intact; use exact approved paths for edits and any separately authorized staging.
- Do not broadly stage, reset, stash, clean, checkout or restore unrelated work.
- Never delete suspected unused code solely from a textual search or tool score.

## Documentation responsibilities

- [CURRENT](docs/CURRENT.md) owns current checkpoint, completed baseline, deferrals and next action.
- [Roadmap](docs/THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md) owns future priorities and sequencing.
- [Source of Truth](docs/SOURCE_OF_TRUTH.md) owns durable product/security contracts.
- [Architecture](docs/ARCHITECTURE.md), [Database](docs/DATABASE.md) and [Deployment](docs/DEPLOYMENT.md) own technical boundaries and guarded operational procedures. Legacy detailed references preserve topic anchors/evidence; retrieve only matching sections.
- [Master Context](docs/MASTER_CONTEXT_UPDATED.md) retains dated evidence and handoffs; retrieve relevant headings only.
- [Archive index](docs/archive/README.md) identifies inactive instructions, designs and historical evidence.
- Date status changes, name evidence provenance and retain unresolved limits; do not invent SHAs or PASS results.
- Update only affected contracts/status records; link their canonical owner instead of duplicating full reports.

## Scope and operational gates

- A roadmap, example command, archived instruction or Skill grants no implementation or execution authority.
- Commits, pushes, merges, deployments, hosted/configuration/provider changes and migrations require explicit applicable owner authorization.
- Database/Storage connections, mutations, fixture creation, cleanup and Production operations retain their scoped approval gates.
- No automatic next phase, provider activation, account setup, seed or migration follows a documentation checkpoint.
- Complete necessary local migrations within an implementation assignment when explicitly authorized for that target/migration; reuse existing tooling and safeguards. Source generation alone does not complete an authorized local installation. Without applicable authorization, report the remaining gate; hosted migration approval is always separate.
- Do not change dependencies, architecture, caching, indexes, migrations or external services outside approved scope.
- For Preview publication read the affected [playbook](docs/THESISHS_PREVIEW_DEPLOYMENT_PLAYBOOK.md), [baseline](docs/VERCEL_PREVIEW_BASELINE.md) and relevant prevention entries.
- Reuse unchanged verified evidence and focused delta checks; do not replay completed hosted preparation.
- Production requires isolated database/private Storage, controlled access/data and separately approved readiness/release.
- Production is a stable release destination; the demonstration environment is a separate owner decision.

## Architecture and security contracts

- Preserve UI/pages → Server Actions → Zod → services → repositories → Drizzle → PostgreSQL.
- Business rules and authorization belong in services; database access belongs in repositories.
- Validate untrusted input with Zod and enforce current active-account, current-role and ownership/assignment checks server-side.
- UI visibility, JWT claims and client assertions do not replace current account or resource authority.
- Preserve custom bcrypt/JWT/session authentication, current cookie protections, rate limits and password fallback.
- Google authentication is deliberate existing-account linking/sign-in; no automatic registration, merging or role elevation.
- Preserve fresh password/session binding for linking/unlinking, state/nonce/PKCE and matching identity rules.
- Keep callbacks canonical without query delimiters/parameters, fragments or trailing whitespace; retain sanitized diagnostics.
- Student email verification and institutional confirmation are separate; Google does not bypass OTP or grant confirmation.
- Soft institutional confirmation and academic affiliation grant no research-group or account authority.
- Keep Supabase Data API disabled in every environment; do not enable REST/RPC as a fallback.
- Keep secrets server-only; never commit environment files or log credentials, tokens, personal data or signed capabilities.
- Keep research PDFs in private Storage; authorize signed access server-side and store object paths, not public URLs.
- Preserve the 10 MiB PDF contract and upload intent/finalization authorization and history integrity.
- Cancellation does not revoke provider capabilities; do not claim expiry/revocation without evidence.
- Preserve default/Student/repository signing TTL 300 seconds and Adviser-review-only TTL 1,800 seconds with 1,680-second explicit-renewal threshold.
- Preserve multiple research projects per group, at most one active Student group and formal submission/version/feedback history.
- Do not silently change role/status semantics, add a Resubmitted status or reopen Panel Evaluation.
- Keep chat/notes/tasks distinct from official academic feedback, decisions and publication.
- Preserve transactional audit/history changes, lock ordering, concurrency/version checks and uncertain-write handling.
- Do not retry an uncertain mutation automatically or infer success from a transport failure.

## Database and provider boundaries

- Read applicable database/migration contracts before relevant work; source history is not applied-state evidence.
- Verify actual intended environment, target identity, TLS, routing and distinct operator/runtime roles before approved execution.
- Preserve strict hosted certificate/hostname verification and server-only THESISHS_DATABASE_CA_PEM handling.
- Inspect exact ledger/source pins, additive SQL, least-privilege grants and durable post-operation state as applicable.
- Never replay an empty initializer as an upgrade, repair history silently or weaken guarded target recognition.
- Destructive changes need separately scoped backup/recovery and approval; routine additive work follows the existing risk-tiered policy.
- No migration runs automatically during application build/startup.
- Institutional Live AI/real manuscript processing remain disabled; separately accepted synthetic Preview evaluation is bounded evidence.
- Preserve adult eligibility, versioned consent, k=5 suppression, strict provider contracts, quotas and static/failure fallbacks.
- Student guidance stays static; AI never makes final academic decisions.
- Do not activate Groq, Resend, native Expo/Electron or other deferred integrations from historical proposals.

## UI/UX work

- Read [DESIGN](DESIGN.md) and applicable [UI guidance](docs/UI_UX_IMPLEMENTATION_GUIDELINES.md) for an authorized UI task.
- **Owner-approved Impeccable workflow (2026-12-05):** DESIGN remains authoritative; the project-local Impeccable skill is supplementary. GitHub Copilot is primary for owner-assigned Impeccable-assisted UI/UX work; use Low effort for minor visual refinements and Medium for substantial overhauls. Prefer one cohesive pass across layout, typography, color, wording, redundancy and responsive behavior. Automatic hooks remain disabled and Live Mode remains deferred. Avoid unnecessary variants, sub-agents and exhaustive audits. Anti-Slop remains inactive; owner acceptance is required. Preserve all academic, authorization and data-integrity boundaries.
- Owner-directed manual UI/UX polishing is complete as of 2026-12-04; future UI work needs its own scope. Existing presentation is implementation context, not an immutable aesthetic restriction.
- Anti-Slop is inactive historical guidance. Do not automatically load or apply it, even for UI work, unless the owner explicitly requests it.
- Its former During mode, dials, gates and aesthetic rules have no active enforcement role.
- Preserve accessibility, responsiveness, usability, functional correctness, security and maintainability.
- Preserve role/workflow semantics, keyboard/focus behavior, meaningful states and Light/Dark/System functionality.
- Existing components/tokens are useful implementation references; changes need approved task scope rather than a new cleanup-time design system.
- No replacement aesthetic restrictions are introduced by this checkpoint.
- Figma Make inspection remains cancelled; do not recreate the cancelled UI_UX_REFERENCE.md plan.

## Focused verification and collaboration

- Select checks for the changed behavior, authority boundary, integrity/failure risks and applicable framework constraints.
- Owner direction (2026-12-02): ThesiSHS AI is a college-level capstone. Keep automated verification proportional: essential migration safety, authorization, data preservation, representative rollback and critical concurrency cases. Defer exhaustive race matrices, excessive automation and unnecessary infrastructure; reuse accepted evidence. Preserve backup, privilege, target identity and incompatible-writer exclusion safeguards.
- Keep source/offline/mock, isolated runtime, owner-reported, hosted and physical-device evidence distinct.
- Mark unexecuted checks NOT TESTED; static/mock success does not prove PostgreSQL, hosted or device behavior.
- Owner-led hosted acceptance is the default: one action, then wait for PASS/FAIL/BLOCKED.
- Necessary browser automation must be sequential, bounded and resource-limited; stop after significant infrastructure failure.
- Preserve useful tests/tools; avoid extensive matrices, large fixtures and repeated broad suites for routine changes.
- Reuse accepted evidence. Avoid excessive testing, documentation, broad investigation and repeated verification loops; stop when the approved requirements and essential checks are satisfied.
- Codex is primary for functional development and focused checks; GitHub Copilot is primary only for owner-assigned Impeccable-assisted UI/UX work. Owner accepts visible workflows.
- This coordination policy is not standing permission to spawn agents or assign another tool for housekeeping.

## Research and supplementary Skills

- Research unfamiliar, uncertain, security-sensitive or architecturally significant changes proportionately.
- Start with source/contracts, then official documentation; routine established changes need no speculative research.
- Check compatibility, security, maintenance and license obligations before reusing external code.
- For external implementation research use the retained [research policy](docs/SOURCE_OF_TRUTH_UPDATED.md#research-before-implementation-policy-owner-decision-2026-10-27), including proportional source/license evaluation; [SOURCE_OF_TRUTH](docs/SOURCE_OF_TRUTH.md) is the current contract entry point.
- Unknown licensing is not permission to copy; report uncertainty and material conflicts.
- Load Skills only when applicable; they supplement project contracts and grant no operational authority.
- Reuse bundled vercel:react-best-practices; do not load an equivalent duplicate React guide.
- Use local web-design-guidelines for scoped UI review, without reactivating Anti-Slop.
- Load supabase-postgres-best-practices for relevant PostgreSQL work while preserving Drizzle, custom auth and service authorization.
- Supabase Auth/RLS/configuration examples are conditional references, not approved architecture or database operations.
- Read installed Next.js guides before code changes; avoid new dependencies or abstractions when current code suffices.
- [External Skills integration](docs/EXTERNAL_SKILLS_INTEGRATION.md) retains provenance and licensing.
