# THESISHS AI ? EXTERNAL SKILLS INTEGRATION REPORT

**Status: PASS** ? tooling integration completed on 2026-11-24 (Asia/Manila). Live selector discovery remains NOT TESTED; disk layout is verified against official Codex documentation. This is not a numbered development phase.

## Pre-WP4 retention review (2026-11-27)

**PARTIAL: 40 tooling paths eligible for local commitment; three Web Design Guidelines files remain uncommitted.** The original 43-path tooling inventory is unchanged on disk. All original source hashes in `UPSTREAM_SOURCES.json` were rechecked successfully; no upstream skill content or pinned revision was changed. The manifest retains the full local inventory, including the blocked package; it is not a claim that every listed file is committed.

Licensing: the [pinned Supabase MIT LICENSE](https://raw.githubusercontent.com/supabase/agent-skills/c9be0e931b7930f7d02126d04774d904c381e7d7/LICENSE) supplies the full copyright, permission and disclaimer notice, retained verbatim locally. The [pinned Vercel README](https://raw.githubusercontent.com/vercel-labs/agent-skills/5a37a6329fbad3666c3207392a6a7c0110e92efb/README.md) declares MIT only; its corresponding root LICENSE URL returns 404. Authoritative evidence does not establish the complete redistribution notice for that revision. No license text or copyright attribution was invented. Leave `.agents/skills/web-design-guidelines/SKILL.md`, `UPSTREAM-README.md` and `references/command.md` locally intact and uncommitted pending authoritative notice evidence. This is an unresolved packaging blocker, not a conclusion that upstream forbids redistribution.

Supabase's 37 files, the provenance manifest, root guidance and this record form the 40-path tooling commit. The existing bundled React guide is reused. External guidance remains supplementary to project requirements, custom authentication, Drizzle/service authorization, approved design and operational boundaries. No runtime integration or application dependency is added. The current root guidance records the capstone-centered Codex/Copilot workflow and separate owner authorization gates.

Historical installation results below describe the original local installation; their PASS status does not supersede this retention limitation. Shared Web Design Guidelines instructions apply only where the package is available; a fresh checkout cannot assume these three uncommitted assets are present.

## Impeccable supplementary design skill (2026-12-05)

Owner-approved Approach A retains the existing `DESIGN.md` as the authoritative visual contract and Impeccable as supplementary guidance, not a new development phase. The project-local `SKILL.md` identifies skill version **4.13.2**; `scripts/VERSION` separately pins engine version **0.1.36**. The official [upstream tag](https://github.com/pbakaus/impeccable/tree/skill-v4.13.2) resolves to [commit `179c3919db60d1b097268e241c96cd198698a929`](https://github.com/pbakaus/impeccable/commit/179c3919db60d1b097268e241c96cd198a929); its [Apache-2.0 `LICENSE`](https://raw.githubusercontent.com/pbakaus/impeccable/skill-v4.13.2/LICENSE) is retained verbatim in the local skill directory. The tag has no `NOTICE` file.

The complete installed skill package is retained: skill instructions, agent descriptors, references, launchers, command metadata, version/checksum manifests and the bundled screenshot renderer. Three Markdown references have whitespace-only cleanup for clean repository diffs. The launcher obtains a platform engine in the user cache and verifies it against the pinned checksum manifest; no engine binary, application dependency or package-manager change is included.

Automatic hooks are disabled in `.impeccable/config.json` and the Codex hook list is empty. `.gitignore` excludes machine-local consent, Impeccable Live session/runtime state and generated font-index caches; none is part of the checkpoint. Live Mode remains deferred and no injection is present in application source. The upstream skill is supplementary to the Copilot/Codex workflow recorded in `AGENTS.md`; no variants or sub-agents are required by default.

## Historical installation baseline

- Branch: `feature/development`; unchanged HEAD: `d906dea8228cbc3267859d7864400463519dec7a`.
- Initial state: 6 modified tracked files, 14 untracked files, empty index. All 20 incoming files preserved byte-for-byte by SHA-256 comparison.
- Final state: those 20 paths plus modified `AGENTS.md`, this untracked record and 41 untracked files under `.agents/skills/`; index empty. Nothing staged or committed.

## Skill assessment

| Actual metadata name | Official repository and reviewed revision | Existing availability | Decision and compatibility |
|---|---|---|---|
| `vercel-react-best-practices` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/react-best-practices), `5a37a6329fbad3666c3207392a6a7c0110e92efb` | Bundled `vercel:react-best-practices`, metadata name `react-best-practices`; full 70-rule quick reference, 72 rule files and compiled AGENTS.md available | **Reused equivalent**; no duplicate installation. Bundled metadata differs, but its performance guidance substantially overlaps upstream. No claim that the bundled package has this upstream revision. |
| `web-design-guidelines` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/web-design-guidelines), `5a37a6329fbad3666c3207392a6a7c0110e92efb` | No matching local/user skill found in inspected discovery locations or supplied session catalog | **Installed**; scoped accessibility, interaction, forms, responsive and theme review complements DESIGN.md. Its former Anti-Slop coordination is historical and inactive under the 2026-11-30 owner decision; it does not reactivate that guidance. |
| `supabase-postgres-best-practices` | [supabase/agent-skills](https://github.com/supabase/agent-skills/tree/c9be0e931b7930f7d02126d04774d904c381e7d7/skills/supabase-postgres-best-practices), `c9be0e931b7930f7d02126d04774d904c381e7d7` | No matching local/user skill found in inspected discovery locations or supplied session catalog | **Installed**; PostgreSQL query/index/locking references supplement existing Drizzle service/repository architecture. No Supabase integration skill installed. |

Reviewed manifests, supporting references, file types, network instructions, dependencies and licensing. The three pre-WP4 selections documented above contain Markdown guidance only, with no executable scripts or required packages/tools to read them. Upstream collection build scripts, MCP configuration, dependencies and other skills were not installed or executed. Only the trusted Codex installer was executed.

## Installed Skills

Paths below are relative to the repository root.

- `.agents/skills/web-design-guidelines/`: unchanged SKILL.md and references/command.md, plus UPSTREAM-README.md retaining the repository MIT declaration (3 files).
- `.agents/skills/supabase-postgres-best-practices/`: unchanged SKILL.md, CHANGELOG.md and all 34 references, plus upstream MIT LICENSE (37 files).
- `.agents/skills/UPSTREAM_SOURCES.json`: source paths, pinned revisions and SHA-256 for every original skill file (1 file).

Installation used the built-in Skill Installer `install-skill-from-github.py`, explicit `--ref`, `--dest <repo>/.agents/skills` and `--method download`. No global installation or fallback. The bundled React skill remains managed by the existing Vercel plugin; its availability is session/plugin-dependent rather than vendored in this repo.

[Official Codex discovery guidance](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills) confirms repository `.agents/skills`, required name/description and automatic detection. Skills should be available on the next turn; restart Codex if they do not appear. No live skill-selector API was exposed in this session, so live activation is unverified.

## Conflict assessment

- React: caching, SWR, state or architectural changes in examples are conditional suggestions. Reuse bundled guidance; avoid loading an equivalent React guide alongside it. Installed Next.js documentation and actual version contracts take precedence over generic patterns (package.json: Next 16.4.6, React 19.2.4, Drizzle ^0.45.2, postgres ^3.4.9).
- UI: overlap with existing design/accessibility rules is supplementary. Approved visual identity, Light/Dark/System themes, PWA navigation and task scope govern conflicts. Generic typography, URL-state, virtualization and library suggestions do not mandate changes or dependencies.
- PostgreSQL: broad activation description also covers schema authoring. RLS/auth.uid(), role changes, ALTER SYSTEM, extensions, maintenance, statistics resets and SQL mutations are examples, never authorization. Preserve custom auth, service permissions, Drizzle migrations, TLS/target checks and history. Data API stays disabled.
- PostgreSQL references include simplified performance claims and version/driver-sensitive advice (pooling/prepared statements, UUID extensions, index choices and deadlock examples). Validate against actual query plans, driver/server versions and concurrency requirements before applying; do not treat examples as verified project fixes. EXPLAIN ANALYZE executes queries and needs the applicable execution scope.
- Web guidelines use a bundled snapshot, explicitly forbidding runtime network fetches. Its SHA-256 matches the manifest: `d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234`, attributed upstream snapshot revision `434b7f91364665f2f733b310ec54809bf8f37937`. Update commands exist but were not executed; updating needs separate scoped review.
- Licensing: Supabase MIT copyright/permission notice copied verbatim. Vercel README declares MIT, but this reviewed repository supplies no standalone LICENSE or full copyright notice. Retained its complete README unchanged; no invented attribution or license text. This is a recorded upstream packaging limitation.
- Resolution: concise coordination section added to root AGENTS.md. Existing project documentation, testing, deployment and approval policies remain authoritative. No custom Skills or workflow collection created.

## Validation

- **PASS:** branch/HEAD/index inspection; targeted README documentation index, architecture/database references, package stack, Preview playbook/baseline and root instructions reviewed.
- **PASS:** official repository identity, pinned source paths, metadata manually reviewed and structurally checked; both names match directory names; references present; no duplicate local names.
- **PASS:** all original installed files byte-identical to reviewed archives; web snapshot digest verified; provenance and upstream license notices retained.
- **PASS:** targeted private-key/token/credential-URL and machine-path scan; installed file-type review found no executables or configuration requiring credentials. Illustrative SQL placeholders are not credentials. This is not an exhaustive security certification.
- **PASS:** all 20 incoming file hashes unchanged; index empty; `git diff --check` (only existing Git line-ending notices); newly added file whitespace checked separately: one inherited trailing space at `.agents/skills/supabase-postgres-best-practices/references/_contributing.md:30`, retained to preserve upstream bytes; project-authored additions are clean.
- **PASS:** repository discovery directory and manifest layout checked against official documentation.
- **NOT TESTED:** live selector registration/implicit activation in a subsequent Codex turn. No assumption that selector detection has already occurred.
- **NOT RUN:** application builds, dependency installation, database/Storage connections, migrations, browser acceptance or regression suites; unnecessary for documentation-only skill installation.

Non-executing selection walkthrough:

| Example task | Expected guidance |
|---|---|
| Investigate slow dashboard rendering | Existing bundled React Best Practices |
| Improve mobile dashboard usability | Web Design Guidelines plus project design rules |
| Optimize research-report queries | PostgreSQL Best Practices plus actual queries/architecture |
| Fix a minor text typo | No external Skill |
| Commit approved changes | Existing project Git instructions and explicit authorization |
| Deploy to Vercel Preview | Existing deployment playbook and explicit authorization |
| Review group authorization | Existing project security rules; database guidance only if relevant |

## Files changed

- `AGENTS.md`: short supplementary-Skill coordination section and link to this record.
- `docs/EXTERNAL_SKILLS_INTEGRATION.md`: assessment, traceability, limitations and exact added-file inventory below.
- All `.agents/skills/` additions below: selected upstream guidance, notices and provenance. No upstream guidance edited.

## Scope confirmation

Application code and dependencies unchanged. Database and Storage unchanged; no connections made. No providers activated, configuration changed, deployment performed, new development phase started, or Git staging/commit/push/merge performed. Existing unrelated work preserved.

## Recommended next action

The pre-WP4 retention review above controls current commitment scope. Resolve the Web Design Guidelines licensing notice from authoritative upstream evidence before committing its three files; do not change pinned source bytes.

## Exact added skill-file inventory

- `.agents/skills/UPSTREAM_SOURCES.json`
- `.agents/skills/supabase-postgres-best-practices/CHANGELOG.md`
- `.agents/skills/supabase-postgres-best-practices/LICENSE`
- `.agents/skills/supabase-postgres-best-practices/SKILL.md`
- `.agents/skills/supabase-postgres-best-practices/references/_contributing.md`
- `.agents/skills/supabase-postgres-best-practices/references/_sections.md`
- `.agents/skills/supabase-postgres-best-practices/references/_template.md`
- `.agents/skills/supabase-postgres-best-practices/references/advanced-full-text-search.md`
- `.agents/skills/supabase-postgres-best-practices/references/advanced-jsonb-indexing.md`
- `.agents/skills/supabase-postgres-best-practices/references/conn-idle-timeout.md`
- `.agents/skills/supabase-postgres-best-practices/references/conn-limits.md`
- `.agents/skills/supabase-postgres-best-practices/references/conn-pooling.md`
- `.agents/skills/supabase-postgres-best-practices/references/conn-prepared-statements.md`
- `.agents/skills/supabase-postgres-best-practices/references/data-batch-inserts.md`
- `.agents/skills/supabase-postgres-best-practices/references/data-n-plus-one.md`
- `.agents/skills/supabase-postgres-best-practices/references/data-pagination.md`
- `.agents/skills/supabase-postgres-best-practices/references/data-upsert.md`
- `.agents/skills/supabase-postgres-best-practices/references/lock-advisory.md`
- `.agents/skills/supabase-postgres-best-practices/references/lock-deadlock-prevention.md`
- `.agents/skills/supabase-postgres-best-practices/references/lock-short-transactions.md`
- `.agents/skills/supabase-postgres-best-practices/references/lock-skip-locked.md`
- `.agents/skills/supabase-postgres-best-practices/references/monitor-explain-analyze.md`
- `.agents/skills/supabase-postgres-best-practices/references/monitor-pg-stat-statements.md`
- `.agents/skills/supabase-postgres-best-practices/references/monitor-vacuum-analyze.md`
- `.agents/skills/supabase-postgres-best-practices/references/query-composite-indexes.md`
- `.agents/skills/supabase-postgres-best-practices/references/query-covering-indexes.md`
- `.agents/skills/supabase-postgres-best-practices/references/query-index-types.md`
- `.agents/skills/supabase-postgres-best-practices/references/query-missing-indexes.md`
- `.agents/skills/supabase-postgres-best-practices/references/query-partial-indexes.md`
- `.agents/skills/supabase-postgres-best-practices/references/schema-constraints.md`
- `.agents/skills/supabase-postgres-best-practices/references/schema-data-types.md`
- `.agents/skills/supabase-postgres-best-practices/references/schema-foreign-key-indexes.md`
- `.agents/skills/supabase-postgres-best-practices/references/schema-lowercase-identifiers.md`
- `.agents/skills/supabase-postgres-best-practices/references/schema-partitioning.md`
- `.agents/skills/supabase-postgres-best-practices/references/schema-primary-keys.md`
- `.agents/skills/supabase-postgres-best-practices/references/security-privileges.md`
- `.agents/skills/supabase-postgres-best-practices/references/security-rls-basics.md`
- `.agents/skills/supabase-postgres-best-practices/references/security-rls-performance.md`
- `.agents/skills/web-design-guidelines/SKILL.md`
- `.agents/skills/web-design-guidelines/UPSTREAM-README.md`
- `.agents/skills/web-design-guidelines/references/command.md`
