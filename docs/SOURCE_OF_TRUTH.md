# ThesiSHS AI — Product and Security Contracts

Consolidated: 2026-12-04 (Asia/Manila). This is the authoritative entry point for approved functionality and permissions. [CURRENT](CURRENT.md) owns status and acceptance; [DESIGN](../DESIGN.md) owns presentation. A document is not execution authorization.

## Accounts and authority

- Preserve custom bcrypt/JWT sessions, protected cookies, password fallback, rate limits and current active-account/current-role checks. Validate untrusted inputs with Zod; resource authority is enforced in services, not UI visibility or client claims.
- Google sign-in/linking is deliberate and existing-account-only: no automatic registration, merging or role elevation. Preserve fresh password/session binding, state/nonce/PKCE and identity matching. Callbacks have no query delimiter, fragment or trailing whitespace. Google identity, Student email OTP and institutional confirmation are distinct.
- Academic affiliation is informational; it grants neither group membership nor institutional confirmation. Preserve initial Student selection, Admin management, role-transition clearing and audit/history rules in the [WP4 contract](WP4_G_CONSOLIDATED_CLOSURE.md).
- Students have at most one active group and multiple research projects. Current Main designation, assigned/delegated Adviser scopes and current managed-group leadership remain authoritative. Ordinary members and delegates acquire no extra academic or lifecycle authority. Panel Evaluation remains excluded.

## Research, review and publication

- Preserve immutable submission versions, recorded feedback/decisions, rubric evaluation, attribution and audit history. Do not introduce a Resubmitted status or per-correction approval workflow.
- Current Main official decisions, assigned Co-Adviser private recommendations and internal group Notes/Tasks remain separate. Group-visible academic narrative feedback does not broaden submitter-only criteria evaluations or private recommendations.
- Research PDFs remain in private Storage. Enforce the 10 MiB PDF limit, intent/finalization authorization, signed access and history integrity. Store object paths, never public document URLs. Cancellation does not prove provider capability revocation.
- Default/Student/repository signing TTL is 300 seconds; Adviser review TTL is 1,800 seconds with explicit renewal at the 1,680-second threshold. Preserve publication eligibility, Admin authority and repository access contracts in [WP3](WP3_CONSOLIDATED_CLOSURE.md).
- Preserve lock ordering, expected revisions, transactional audit/history changes and uncertain-write safeguards. Never automatically retry an uncertain mutation.

## Revisions and Notes

The [revision foundation and handoff](REV_A_OFFICIAL_REVISION_FOUNDATION.md) owns detailed REV-A/B/C behavior and evidence. Current rules:

- One official group response per correction; saved responses are distinct from unsaved drafts and historical individual responses. Responses are limited to 2,000 characters. Preserve current membership, leader/delegated PDF-submission permissions and ordinary-member read-only access.
- PDF preflight permits no-correction or complete saved-response cycles; incomplete cycles open the shared editor. Both manuscript writers validate current version/correction scope and atomically freeze official and applicable legacy responses with the new submission. Upload failure/cancellation preserves saved responses.
- Main revision inspection distinguishes frozen responses submitted with a manuscript, corrections issued for that reviewed version and project correction history. Unconfirmed official decisions retain drafts and pause retries.
- Notes are internal group research material, not exposed to Advisers and never official feedback. Only their creator may edit, link, bookmark, soft-delete or restore within current authorized project scope. Deleted Notes retain content and creator-only recovery; archived history is read-only.
- Revision bookmarks associate an existing Note with a pending reviewed submission, optionally a correction in that submission. They are not project-wide favorites and create no duplicate Notes. Preserve historical associations and restrict current marking server-side.
- Revision references prioritize correction-specific Notes, then general Notes for the reviewed version, then other project Notes. Full/excerpt insertion appends without overwriting the response or mutating the source Note. Preserve conflict/draft recovery and no nested dialogs.

## Research Tracker

[Tracker specification](RESEARCH_TRACKER_DEVELOPMENT_SPEC.md) and [implementation handoff](RT_B_IMPLEMENTATION_HANDOFF.md) retain detailed academic rules. Approved templates are Excel-first, explicitly activated and apply to future matching-year projects; existing papers are not automatically backfilled. Preserve explicit same-paper Approved manuscript evidence or valid resolved manual attempts, current Main verification, independent deadlines/overdue calculations, returned requests, supersession, immutable history and atomic audits. Submission/Task completion alone never verifies a milestone. Operational activation is separately guarded; see [DEPLOYMENT](DEPLOYMENT.md#release-preparation-checklist).

## Group-level project archives

- Archive lifecycle is separate from academic status and repository publication. Only the current eligible Group Leader of an active leader-managed group may archive Draft or Approved projects, after active upload/pending review work is finished or cancelled. Current Group Leader or institutional Main Adviser may restore; Main restoration grants no archive power.
- Confirmation requires exact `ARCHIVE`, a trimmed nonblank 1–500 character reason validated server-side, exact project title/status, selected-project warning and explanation of whole-group impact/history preservation. Prevent duplicate/stale mutations.
- Archive and actor/project/reason Activity Log entry are atomic. Existing Admin-only activity access/redaction remains. Post-commit notifications target current active group Students and Main, deduplicated; reasons are omitted. Delivery failure never rolls back a committed archive or invites an archive retry. Restore/no-op does not emit archive notifications.
- Archived projects leave active selectors/Tracker aggregates; current authorized group members retain read-only submission/Workspace history outside Tracker. Archived Tracker remains current-Main-only/read-only. Preserve all research, revision, task, note, Storage and publication records; restore preserves academic status.
- Manage Projects stays reachable at `/dashboard/student/workspace?tab=projects`, including when no active project remains. Ordinary members receive no lifecycle controls. Whole-group Admin archival is unchanged.

## Student active project and navigation

The account-scoped, server-readable `thesishs-student-project` cookie remembers the last active project across Dashboard, Tracker, Submissions and Workspace for 30 days (HttpOnly, SameSite=Lax, Secure in production). Validate against current server-authorized active projects; malformed, unavailable or another-account preferences fall back safely or clear. Preserve explicit authorized deep links; archived history never becomes the active preference. No permanent database default or cross-device preference is introduced.

Keep one shared research-navigation guard, deferred/coalesced location notifications and safe history-wrapper ownership/cleanup. Ordinary background preference writes do not block navigation. Preserve genuine unsaved-draft cancellation/discard, pending consequential operations, browser Back/Forward and current Next navigation.

## Infrastructure and deferred capabilities

Supabase Data API stays disabled. Secrets are server-only. Keep recipient-owned notification access, group messaging/Notes/Tasks permissions, audit/export snapshot semantics and disclosure limits. Institutional Live AI/real manuscript processing, Groq activation, Resend activation and native Expo/Electron remain deferred; Student guidance is static and AI never makes academic decisions. Existing bounded synthetic AI consent, adult eligibility, quotas, k=5 suppression and failure fallbacks remain; consult the [detailed policy reference](SOURCE_OF_TRUTH_UPDATED.md) only for the affected topic.

## Retained specialized contracts

Use [INDEX](INDEX.md) to select the existing Tracker/revision, upload, Google/OTP, push, announcement, reporting and AI specifications. [Detailed legacy reference](SOURCE_OF_TRUTH_UPDATED.md) retains exact policy wording, research/license evaluation and dated evidence at stable anchors; its superseded status/next-action text is historical. No contract is discarded merely because it is summarized here. Current contradictions are resolved by the owner assignment, this document and the relevant later approved specialized contract; report unresolved ambiguity instead of silently changing behavior.
