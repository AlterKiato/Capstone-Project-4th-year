# Maintenance 01 local closure

Completed November 26, 2026. **PASS for the agreed local scope.** M01-A investigation/recoverable baseline, owner-approved Option B balanced lean cleanup (B1/B2/B3), and M01-C installation/build/preservation verification are complete. The owner separately approved Option A for two local Git closure commits: WP2-B first, maintenance second.

## Exact maintenance source inventory

Eight deletions:

- `app/dashboard/adviser/submissions/DownloadSubmissionButton.tsx`
- `lib/services/group.service.ts`
- `lib/services/paper.service.ts`
- `lib/validations/group.ts`
- `lib/validations/paper.ts`
- `lib/validations/submission.ts`
- `types/api.ts`
- `types/database.ts`

Eleven modifications:

- `components/dashboard/admin-overview.module.css`
- `components/dashboard/adviser-submissions.module.css`
- `components/dashboard/messaging/messaging-provider.tsx`
- `components/dashboard/messaging/messaging-shortcut.tsx`
- `components/dashboard/messaging/messaging-workspace.tsx`
- `components/dashboard/student-ui.module.css`
- `lib/reporting/admin-report.ts`
- `lib/repositories/research-paper.repository.ts`
- `lib/utils/adviser-submissions.ts`
- `package.json`
- `package-lock.json`

One source addition: `components/dashboard/messaging/messaging-context.tsx`. This closure document is a separate documentation addition beyond that exact 20-path source delta.

Cleanup removed eight obsolete files and 13 unused declarations, with seven export-only simplifications. Active Student PDF download, Adviser AuthorizedPdfPreview, `listWorkspaceNotesAction`, `submitResearchAction` and historical regression consumers remain. Three exact direct development declarations were reconciled: `@next/env` 16.4.6, `esbuild` 0.25.12 and `http_ece` 1.2.0. All non-root lock entries stayed unchanged; Tailwind and framework-managed server-only behavior were preserved.

The independent messaging context/hook eliminates both messaging circular paths. The single client owner, polling, unread behavior and `lib/messaging/messaging-client.ts` remain unchanged by maintenance. The existing group-member/research-group schema cycle is retained.

## Recorded static-analysis comparison

CodeInt 0.6.0 and Fallow 3.48.0 were used. These advisory findings are not confirmed application defects; scopes differ and their counts must not be combined.

| CodeInt production metric | Before | After |
| --- | ---: | ---: |
| Files | 476 | 469 |
| Source lines | 25,134 | 25,021 |
| Duplication | 6.75% | 6.50% |
| Duplicated lines | 1,697 | 1,627 |
| Erosion | 56.95% | 57.01% |
| Modules in cycles | 5 | 2 |
| Unresolved imports | 0 | 0 |
| Test files | 195 | 195 |
| Unlisted dependencies | 4 | 1 |

| Fallow full metric | Before | After |
| --- | ---: | ---: |
| Unused files | 235 | 227 |
| Explicit unused exports | 60 | 42 |
| Unused types | 19 | 17 |
| Duplicated lines | 3,913 | 3,849 |
| Circular paths | 3 | 1 |
| Maintainability | 77.7 | 77.8 |
| Reported unlisted dependencies | 2 | 0 |
| Entry points | 91 | 91 |

| Fallow production metric | Before | After |
| --- | ---: | ---: |
| Analyzed files | 515 | 508 |
| LOC | 30,899 | 30,726 |
| Unused files | 40 | 32 |
| Explicit unused exports | 109 | 91 |
| Unused types | 20 | 18 |
| Duplicated lines | 1,015 | 951 |
| Duplication | 3.4% | 3.2% |
| Maintainability | 84.0 | 84.1 |
| High-complexity findings | 644 | 644 |
| Entry points | 82 | 82 |

Erosion increased slightly; complexity and several other counts stayed unchanged. No claim that every metric improved is made.

## Verification and acceptance

Reused M01-B evidence: B1 **50**, B2 **12**, B3 **17** focused checks passed (79 total), plus one bounded synthetic Chromium fixture, TypeScript, lint and whitespace. M01-C passed isolated clean installation with lifecycle scripts disabled, dependency smoke checks, local encryption/decryption, and production build/TypeScript with **37/37 page-generation tasks**. Both Messages routes and every source-defined route were present. The build used synthetic configuration and bounded font-only network access; it did not establish authenticated runtime behavior or deployed configuration.

Actual owner-reported M01-C3 acceptance on November 26: **5 PASS, 0 FAIL, 0 NOT TESTED**. A: Student PDF submission/access; B: Adviser review/PDF preview; C: Admin overview/reporting; D: messaging/unread; E: floating panels/mobile behavior. No notes were provided. Codex did not independently execute these authenticated checks. This later owner result supersedes the private M01-C report's earlier pending acceptance status, while preserving that historical report.

The original private recovery snapshot and manifest were retained and verified: **918 files, zero integrity failures**. Git closure compares current accepted source to M01-C hashes and separates pre-maintenance WP2-B blobs from the exact approved maintenance delta without replacing live source. Protected documents and unrelated incoming work remain unchanged and uncommitted. No full scans, build, browser acceptance or dependency installation were repeated solely for Git closure.

Intentionally retained: schema cycle; security/operational/test false positives; server actions; disabled-provider adapters; framework-managed server-only and Tailwind consumers; broader complexity/duplication findings. No coverage/performance improvement is claimed. Hosted acceptance, Preview migration-source reconciliation/runtime grants, Production readiness, other clean-install platforms and arbitrary lifecycle hooks remain unverified or deferred. No database, Storage or provider operation, push, merge or deployment occurred during this closure. WP3 was not started.
