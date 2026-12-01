# Research Tracker — Approved Development Specification

Updated: 2026-11-30 (Asia/Manila). Scope: UI-03 requirements and UI-03D technical planning.

## Status, provenance and current behavior

The owner's supplied UI-02/UI-03 assignment is the approval source for the functional policies below and the accepted-in-principle UI-03D architecture. This is a future-development contract, not an implementation or runtime-validation report.
This checkpoint satisfies the documentation portion of RT-01 only; implementation-stage technical contracts remain subject to validation. RT-02 and later are not started or authorized.
[CURRENT](CURRENT.md) owns current scope and next action; the [roadmap](THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md) schedules the functional overhaul after system-wide UI/UX implementation.

The [R1 contract](R1_MINIMAL_RESEARCH_PROGRESS.md#behavior-and-authority) records the existing paper-scoped manuscript-evidence tracker and its historical acceptance limits. [WP4 reporting](WP4_CONSOLIDATED_CLOSURE.md) records existing institutional milestone analytics.
Those implementations and acceptance records remain unchanged. In particular, existing R1 describes incomplete-only overdue counts and verification clearing on real deadline edits; the future overdue and extension policies below deliberately differ. Manual requests, institutional templates, the dedicated tracker and archived-progress access are planned functionality.

## Institutional requirements and template assignment

- Extend the existing `research_milestones` architecture; retain independent paper-level milestone records.
- Standardize institutional requirements across all strands. The current Main Research Adviser configures templates from scratch; no predefined or automatically seeded academic milestones.
- Allow one active institutional template globally, with explicit activation. Empty templates cannot be activated.
- Apply a template only to newly created papers matching its school year; automatically assign its eligible requirements during authorized paper creation.
- Preserve template assignment provenance. Template revisions affect future papers only; preserve existing papers, milestones and verification history. No automatic backfill or bulk assignment.
- Keep paper creation available without an applicable active template. No additional individual milestones on template-assigned papers; preserve individual creation for legacy/unconfigured papers.
- Display sequence is presentation order and imposes no completion dependencies.

Match school years using existing research-group cohort labels. Mismatched or malformed labels must not receive an incorrectly matched template, while paper creation remains available.
Do not introduce an academic-year entity or infer academic years from dates or Student affiliation. Canonical label matching remains an implementation-stage validation concern.

### Excel Draft import — owner-approved RT-B.1 enhancement (2026-12-01)

The current active Main Research Adviser may import a blank-template Excel workbook into an empty Draft or explicitly replace all requirements in an existing Draft. School year is selected in the system. Requirements remain individually editable, removable and reorderable through existing Draft controls.

Require a read-only preview with row-level validation; any invalid populated row or empty workbook blocks the entire import. Confirmation must bind the actor, exact workbook content, target Draft/school year, current version, expiration and initial-import versus replacement intent. Revalidate on confirmation and replace requirements plus audit atomically; stale state or lost authority requires a fresh preview. Nonempty Draft replacement requires an explicit warning and confirmation.

Active/Historical requirements remain immutable. Import does not synchronize or selectively merge workbooks, store them permanently, activate templates, backfill papers or alter assigned milestones, deadlines or verification history. Existing activation safety and all other functional policies remain unchanged.

## Verification and evidence

Support manual verification and Approved manuscript-based verification. Both require explicit verification by the current Main Research Adviser to count as completed.

### Manual verification

- Eligible Students may initiate completion requests; Main may also directly verify completion.
- Verification notes are mandatory. Prevent duplicate pending requests for a milestone.
- Returning a request requires a reason; Students may resubmit after return, preserving structured request history.
- Direct Main verification resolves any pending request for that milestone atomically with verification and audit attribution.

### Manuscript-based verification and changes

- Continue requiring an officially Approved submission belonging to the milestone's own paper. Approved-but-unverified evidence is not completion.
- Preserve current Student group-member evidence permissions, exact submission evidence relationships and verification attribution. A newer upload alone does not replace linked evidence or verification.
- Permit evidence replacement after verification only with an explicit warning and atomic verification invalidation.
- Preserve verification on no-op edits and sequence-only changes. Substantive requirement changes invalidate existing verification where applicable and supersede incompatible pending requests.
- Provide no standalone verification revocation operation. The owner explicitly accepts the accidental-verification correction limitation for the initial release.
- No archival or permanent deletion of assigned milestones.

These workflows remain separate from official manuscript decisions, revision responses, chat, notes and group tasks. No AI verification or arbitrary evidence upload is introduced.

## Deadlines and progress

Use fixed institutional deadlines. Authorized paper-specific extensions require a reason and audit attribution; preserve original baseline and effective deadlines.
Extensions do not invalidate completed verification. Late-created papers retain institutional deadlines and may immediately be overdue; do not shift dates automatically.
Calculate overdue by date in Asia/Manila: the effective deadline precedes today's Manila date; due today is not overdue. Overdue is independent of verification status and must remain distinguishable from completion.

Retain equal-weight progress:

`Verified milestones / configured milestones × 100`

- Manual and manuscript-based milestones count equally. Pending requests and Approved-but-unverified evidence do not count as completion.
- No configured milestones means **Not configured**, not 0%.
- Institutional progress is total verified milestones divided by total configured milestones across eligible active-group papers. Do not average paper percentages or include archived groups in that aggregate.
- Keep research progress separate from manuscript status, revision completion and group task completion; reuse the same completion calculation across interfaces and reporting.

## Authority and archive boundaries

- The current active Main Research Adviser controls institutional templates and milestone verification; paper-specific extensions and management retain current Main authority.
- Current eligible Student group members may perform authorized evidence/request actions only for their own papers, preserving existing group-member permissions.
- Preserve ordinary Adviser and Co-Adviser boundaries. No expanded Admin or Panel tracker authority.
- Archived research progress is accessible only to the current Main Research Adviser, read-only. No archived-group milestone mutation; historical Student access remains outside scope.
- Preserve UI/pages → Server Actions → Zod → services → repositories → Drizzle → PostgreSQL. Validate untrusted input and recheck current active-account, role, designation, ownership/membership and resource authority server-side; visibility or client assertions do not grant access.

## Planned interfaces — RT-05

### Main Research Adviser

Provide a dedicated Research Tracker with **Overview**, **Verification queue** and **Template management** views:

- Institutional summary and paper-level progress.
- School year, strand and section filters based on research-group cohort labels, not Student affiliation.
- Overdue, awaiting-verification and unconfigured-paper indicators.
- Direct access to paper-level milestone management and read-only archived progress.

### Student

Provide direct research-progress access, milestone descriptions/deadlines, manuscript evidence linking, manual verification requests, returned reasons and resubmission.
Use the shared progress calculation, manual refresh and post-mutation revalidation. Preserve existing Student submission destinations and navigation compatibility.
Correct the duplicate desktop/compact tracker-rendering defect confirmed in the owner assignment during future implementation; this documentation checkpoint does not reproduce or fix it.
Use the approved [design foundation](../DESIGN.md), preserving keyboard/focus behavior, responsive layouts and Light/Dark/System functionality.

## UI-03D technical architecture — accepted in principle

### Persistence and lifecycle

Retain `research_milestones` as the authoritative paper-level progress entity. Proposed new tables:

| Entity | Purpose |
| --- | --- |
| `research_milestone_templates` | Institutional template identity, school year and lifecycle |
| `research_milestone_template_requirements` | Template requirements and provenance |
| `research_milestone_verification_attempts` | Structured requests, return/resubmit history and pending-request uniqueness |

Extend `research_papers` with template assignment provenance. Extend `research_milestones` with verification type, descriptions, completion criteria, display sequence, template provenance, baseline deadline, extension metadata and current manual-verification reference.
Retain submission evidence relationships, verification attribution and optimistic revisions. A separate verification-attempt entity is justified by structured history, return/resubmit operations and pending-request uniqueness.
Exact columns, constraints and indexes remain subject to implementation-stage validation; this document is not executable schema.

Templates have **Draft**, **Active** and **Historical** states. Activated requirements are immutable; revisions use a new draft rather than rewriting historical requirements.
Enforce the single-active-template invariant and preserve template/requirement provenance.

### Transactions and concurrency

- Create an authorized paper and automatically assigned milestones atomically.
- Use transaction-scoped shared/exclusive advisory locking for assignment versus activation, subject to implementation-stage lock-order validation.
- Enforce database uniqueness for active templates, assigned requirements and pending verification attempts.
- Preserve account, designation, group, membership, submission and paper authorization locks, including existing submission-before-paper ordering.
- Retain optimistic milestone revisions and atomic audit attribution. Stale updates require reload and deliberate resubmission.
- Inspect durable state after uncertain writes; never retry automatically or infer success from transport failure.

### Migration compatibility and operational boundaries

- Use an additive, backward-compatible migration. Existing milestones remain manuscript-based.
- Preserve evidence IDs, verification timestamps, verifier attribution, revisions and audit history; do not seed templates or backfill existing papers.
- Review compatibility with older writable deployments and explicitly specify minimum runtime privilege changes.
- Preserve Local, Preview and future Production isolation, strict target/TLS verification, private Storage and disabled Supabase Data API.
- Migration execution and hosted operations require separate scoped authorization. No database connection, migration, provider change or Production initialization follows this documentation checkpoint.

### Reporting and queries

Extend the shared completion predicate by verification type and update relevant dashboard/report consumers while preserving institutional aggregate semantics.
Keep manual verification separate from official manuscript-decision activity statistics.
Use bounded server-side filters/pagination, avoiding duplicated calculations, multiplied join counts and N+1 queries. Institutional summaries and lists require consistent snapshots.

### Remaining implementation-stage validation

These are technical validation concerns, not unresolved owner functional requirements:

- Canonical school-year matching using existing research-group labels, including malformed/mismatched cases.
- Exact constraints/cross-row invariants, transaction lock ordering and independent-connection races.
- Legacy migration preservation, minimum runtime privileges and deployment compatibility with older writable releases.
- Browser accessibility/responsive behavior and controlled hosted Preview acceptance.

All are **NOT TESTED in this documentation checkpoint**. Documentation review establishes no PostgreSQL, browser, hosted or physical-device result and does not close prior R1 acceptance gaps.

## Accepted implementation sequence and exclusions

| Stage | Scope | Status at this checkpoint |
| --- | --- | --- |
| RT-01 | Policy and technical contract finalization | Documentation portion consolidated; implementation-stage validation remains |
| RT-02 | Additive persistence and backward compatibility | Not started; separate authorization required |
| RT-03 | Templates and atomic paper creation | Not started; separate authorization required |
| RT-04 | Verification workflows and deadline extensions | Not started; separate authorization required |
| RT-05 | Tracker interfaces and reporting integration | Not started; separate authorization required |
| RT-06 | Controlled Preview deployment and owner acceptance | Not started; separate operational authorization required |

Out of scope: parallel tracker engine; weighted milestones; completion dependencies; automatic backfill; seeded academic requirements; assigned-milestone deletion/archival; explicit verification revocation; automated reminders; real-time subscriptions; background jobs; arbitrary evidence attachments; additional Storage mechanisms; AI milestone verification; expanded Co-Adviser authority; new dedicated milestone report exports; Production initialization.

The functional overhaul stays deferred until scheduled. Owner review of UI-02/UI-03 documentation precedes separately scoped system-wide UI/UX implementation; no automatic RT-02 or later work.
