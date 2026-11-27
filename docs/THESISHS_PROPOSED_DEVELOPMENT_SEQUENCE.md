# ThesiSHS AI — Proposed Development Sequence

**Prepared:** November 22, 2026

**Planning status:** Reconciled through WP3 local closure on November 27, 2026; future packages still require scoped authorization

**Current baseline:** WP1, WP2-A, WP2-B, M01 and WP3 CLOSED for agreed local scope; `feature/development`, application checkpoint `71c299112a76a1641cc65c983c293d08d287d664`

## Purpose

Organize the agreed planning backlog into manageable work packages for CASAP and final-defense preparation. The sequence is a recommendation, subject to scope review, dependency checks, and explicit implementation approval.

## Completed baseline and remaining sequence

| Checkpoint | Current status and reference |
| --- | --- |
| WP1 | CLOSED: security/accountability baseline, Admin history/filtering and essential event coverage; local commits `6b3325d` / `067647d` |
| WP2-A | CLOSED: leadership and delegated permissions; [closure](WP2_A_LOCAL_CLOSURE.md) |
| WP2-B | CLOSED: messaging and persistent unread lifecycle; [closure](WP2_B_LOCAL_CLOSURE.md) |
| M01 | CLOSED: approved balanced maintenance and isolated verification; [closure](M01_MAINTENANCE_CLOSURE.md) |
| WP3-A1 | CLOSED: authentication source review/design basis |
| WP3-A2 | CLOSED: optional Google authentication/account linking |
| WP3-A3 | CLOSED: registration UX and accepted local authentication scope |
| WP3-A4 | CLOSED: soft institutional confirmation and role-reassignment integrity |
| WP3-B | CLOSED: bounded Admin Activity Log PDF/XLSX exports |
| Consolidated WP3 local commit | COMPLETED: `71c299112a76a1641cc65c983c293d08d287d664`; [closure and evidence limits](WP3_CONSOLIDATED_CLOSURE.md) |
| WP4 | NEXT: targeted UI/UX refinements; implementation NOT AUTHORIZED |
| WP5 | FUTURE: reliability and synthetic demo preparation |
| WP6 | FUTURE: hosted demo deployment and acceptance |

The original requirements below remain planning history for completed packages 1-3, not instructions to repeat them. Accepted WP2 messaging includes floating panels and unread state, superseding the original non-floating proposal. WP3 includes accepted registration and soft institutional verification work in addition to the initial Google/export proposal. Hosted Google OAuth, real email delivery, PDF/XLSX packaging/downloads and optional export explanatory UI note remain deferred. Local acceptance is not hosted verification; authentication/transport/device limitations remain in the linked closures.

Use the approved capstone-centered two-agent workflow: Agent 1 (Codex) implements and performs essential focused checks; Agent 2 (GitHub Copilot) independently reviews and, within authorized scope, reproduces relevant repository behavior; Codex corrects confirmed defects; Copilot reviews corrections; the owner accepts visible workflows. Keep each evidence class separate. Prefer simple, secure, maintainable changes and reuse accepted evidence. This is not standing operational authority or a requirement to assign Copilot for housekeeping.

## Original package outline (completed rows 1-3 are historical)

| Order | Work package | Backlog items | Intended outcome |
|---|---|---|---|
| 1 | **Security and accountability** | `SEC-01`, `ADMIN-AUDIT-01`, `ADMIN-AUDIT-02` | Verify existing security controls, correct confirmed gaps, and provide an Admin Activity Logs page with appropriate important-event coverage. |
| 2 | **Student research collaboration** | `STUDENT-GROUP-01`, `STUDENT-COMM-01` | Add group leadership, member permissions, and polling-based shared Group–Adviser messaging. |
| 3 | **Additional security and reporting** | `SEC-02`, `ADMIN-AUDIT-03` | Evaluate/implement secure Google account linking and sign-in; add bounded activity-log XLSX/PDF exports if justified. |
| 4 | **Targeted UI/UX refinements** | `UIUX-01` | Fix verified usability and responsive-layout issues; reuse existing components. |
| 5 | **Reliability and demo preparation** | `RELIABILITY-01`, `DEMO-01`, `DEMO-02` | Test critical concurrent operations and prepare synthetic accounts, research groups, PDF versions, review scenarios, and repeatable demo walkthroughs. |
| 6 | **Demo deployment and acceptance** | `DEPLOY-01`; fallback `DEPLOY-02` | Prepare a stable demonstration environment with an isolated database, PDF storage, controlled access, and focused acceptance. |

## Work-package requirements

### 1. Security and accountability

- **`SEC-01` — Security baseline review:** Verify student email OTP, login protections and rate limits, session behavior, authorization boundaries, and other existing safeguards before adding code.
- **`ADMIN-AUDIT-01` — Admin Activity Logs page:** Add a dedicated Admin-only page with paginated history, useful search/filter controls, and navigation from the existing Recent Activity card.
- **`ADMIN-AUDIT-02` — Important-event coverage:** Record meaningful authentication, user-management, group, submission, review, repository, permission, and reporting events where currently missing. Avoid sensitive data in logs, and distinguish historical coverage from complete auditing.

### 2. Student research collaboration

- **`STUDENT-GROUP-01` — Group Leader and member permissions:** One Adviser-designated Group Leader per research group and a dedicated Student **Manage Members** page. The Group Leader delegates **Manage Tasks** and **Submit PDFs** independently. All members retain Notes editing/linking/deleting, PDF viewing/downloading, and adviser-feedback reading access. Restricted operations must be checked server-side.
- **`STUDENT-COMM-01` — Group–Adviser messaging:** One persistent conversation per group, readable by all current group members and assigned Main/Co-Advisers. The leader and up to two delegated students may send; assigned advisers may reply. Proposed third independent **Can Send Messages** permission. Use polling (initially approximately five seconds while the page is active), PostgreSQL message history, and a dedicated non-floating dashboard page styled consistently with the existing Adviser Research AI chat. Chat does not constitute official manuscript feedback or approval.

### 3. Additional security and reporting

- **`SEC-02` — Google Sign-In:** Assess secure account linking for existing accounts across roles. Authentication via Google must not create or elevate institutional roles; retain an appropriate existing-login fallback.
- **`ADMIN-AUDIT-03` — Activity Log exports:** Evaluate bounded XLSX/PDF exports, reusing the current reporting infrastructure and accurately disclosing event-coverage limitations.

### 4. Targeted UI/UX refinements

- **`UIUX-01`:** Prioritize documented problems in Student, Co-Adviser, Main Adviser, and Admin interfaces, including task/notes/submission workflows, member controls, messaging, navigation, accessibility, mobile responsiveness, confirmations, loading, empty, and error states. Avoid wholesale redesign and unnecessary new dependencies.

### 5. Reliability and demo preparation

- **`RELIABILITY-01`:** Focused concurrency and consistency acceptance for simultaneous PDF submissions, conflicting adviser decisions, permission revocation, concurrent task updates, chat sending, report exports, and account deactivation. Start with existing workflows; test proposed features after implementation.
- **`DEMO-01` — Controlled demo setup:** Use an explicitly authorized, non-production setup script rather than adding a permanent Super Admin. Prepare synthetic Student/Admin/Adviser/Co-Adviser accounts, approximately 10–12-member example groups, fictional PDFs and versions, and Pending/Revision Required/Approved scenarios. Enforce explicit environment/database/storage identity checks and prevent overwriting real records.
- **`DEMO-02` — Walkthroughs:** Prepare stable, repeatable Student, Adviser, and Admin demonstration scenarios, including successful workflows and authorization-denial cases.

### 6. Demo deployment and acceptance

- **`DEPLOY-01` — Primary:** Vercel Production-hosted demonstration using a fresh isolated demo database and separate PDF storage, while keeping protected development Preview available. This is a **production-hosted demo**, not a claim of institution-ready production status.
- **`DEPLOY-02` — Backup:** If Plan A cannot meet the available time, use a temporarily accessible, separately configured Vercel Preview demo (preferably on its own demo branch) with fresh isolated database/storage and synthetic records; keep the existing development Preview protected where possible. Restore protection after the demonstration.
- Both options require target/environment verification, correct auth and permissions, restricted operational access, release approval, and focused deployment acceptance.

## Scope and sequencing safeguards

1. **No automatic development:** Feature agreements above are planning decisions; each work package needs an explicit implementation scope and authorization.
2. **Avoid duplicate work:** Reconcile originally planned Phase 10.E5 integrated reporting tests and 10.E6 reporting closure against already completed E2–E4.1 validation before scheduling more reporting work.
3. **Keep the core workflow authoritative:** Chat is informal consultation; research manuscript feedback, version history, and review decisions remain in the existing formal workflow.
4. **Prefer simpler implementation:** Reuse current authentication, memberships, repositories, reports, and UI patterns; do not introduce a permanent Super Admin or custom real-time messaging infrastructure solely for the demonstration.
5. **Separate environments:** Never allow a public demo or its initialization script to modify the existing development/Preview, Production, or real institutional data inadvertently.
6. **Final priorities are provisional:** P1/P2 designations guide review only. Actual order may change based on defects, dependencies, evaluator needs, and remaining time.

## Next planning action

Review and authorize a bounded WP4 UI/UX scope using documented usability issues and existing design rules. Do not restart WP1-WP3 or M01. WP5 and WP6 remain future scoped work; no implementation, database/configuration/provider operation, push or deployment is authorized by this sequence. The separately authorized pre-WP4 housekeeping stops after its local commits; it does not authorize WP4.
