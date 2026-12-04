# ThesiSHS AI

A Senior High School research-management and repository system, developed as an undergraduate capstone by a sole developer. It supports group projects, private versioned PDFs, Adviser review, revision responses, milestones, shared Tasks/Notes, protected project archival and approved repository publication.

## Start here

[CURRENT](docs/CURRENT.md) records the current checkpoint and unresolved limits; [INDEX](docs/INDEX.md) routes task-specific reading. Functional scope is frozen and manual UI/UX polishing is owner-confirmed complete. Local consolidation does not authorize Preview preparation/execution or publication automatically.

## Local development setup

1. Use Node.js 24 (the recorded accepted development/deployment baseline) and npm with the checked-in lockfile. Inspect the installed Next.js version/docs before framework changes.
2. Run `npm ci` when dependency installation is within the task scope.
3. Configure private local environment files using [DATABASE](docs/DATABASE.md), [DEPLOYMENT](docs/DEPLOYMENT.md) and the affected authentication/Storage references in INDEX. Never copy hosted credentials into local commands or commit environment files. The existing regular local database is recorded at 0033; no reset, seed or migration is an onboarding default.
4. Run `npm run dev` for authorized local development. `npm run build` / `npm start` are available for scoped production-mode verification; builds never apply migrations.

`npm run lint` invokes ESLint; prefer exact affected paths for incremental work. Use `node node_modules/typescript/bin/tsc --noEmit` when source changes warrant it. There is no npm test script: choose existing focused tests for the changed risk. Do not run all historical suites by default.

## Architecture and roles

Next.js App Router / React / TypeScript / Tailwind - Server Actions - Zod - services - repositories - Drizzle - PostgreSQL. Authentication uses custom bcrypt/JWT sessions. Supabase supplies private PDF Storage; its Data API stays disabled. This is an online-first responsive PWA, with private research documents excluded from offline caching.

Students work within current group/project permissions. Main and assigned Co-Adviser authority, private recommendations and official academic decisions remain distinct. Admin manages institutional resources/publication under current authority. Panel Evaluation and deferred providers/native apps remain outside approved scope. Institutional Live AI/real manuscript processing stays disabled.

## Authoritative documentation

| Owner | Purpose |
| --- | --- |
| [AGENTS](AGENTS.md) | Scope, efficiency, security and verification rules |
| [DESIGN](DESIGN.md) | Approved visual/interaction standards |
| [CURRENT](docs/CURRENT.md) | Current checkpoint, acceptance limits and next action |
| [SOURCE_OF_TRUTH](docs/SOURCE_OF_TRUTH.md) | Product, permissions and academic contracts |
| [ARCHITECTURE](docs/ARCHITECTURE.md) | Layer boundaries and reusable patterns |
| [DATABASE](docs/DATABASE.md) | Schema source, installed-state evidence and migration safeguards |
| [DEPLOYMENT](docs/DEPLOYMENT.md) | Local/Preview/Production procedures and release checklist |
| [INDEX](docs/INDEX.md) | Specialized specifications, operational references and history |

Preserve dirty-tree work and migration history. Database operations, Git publication, deployments and hosted configuration require explicit applicable authorization. Production remains a separately approved stable release destination; Preview acceptance is not Production readiness.
