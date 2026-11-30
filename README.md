# ThesiSHS AI

Senior High School research management and repository system: groups, research projects, versioned private PDFs, Adviser review/feedback, approved publication and role-scoped administration/reporting.

## Current checkpoint

See [CURRENT](docs/CURRENT.md) for current status and [INDEX](docs/INDEX.md) for task-specific references.
Entry baseline: feature/development at 7c54684c5a49bae813eeee65362295243a138e48; verify actual Git state before work.
WP4 protected Preview acceptance is owner-reported 53/53 PASS. WP5-A implementation/publication are complete per owner direction; no fresh hosted verification is claimed.
WP5-B implementation and Production R1 preparation are deferred; the [WP5-B.0 summary](docs/archive/design/WP5_B0_PRESERVED_SUMMARY.md) preserves the reviewed historical design.

The [revised roadmap](docs/THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md) places documentation, UI/UX foundations, tracker review and other improvements before Production readiness.
Production is a stable release environment, not necessarily the capstone demonstration environment. That choice remains separate.
Current authorization is documentation only; no implementation, tests/builds, database/hosted operation, commit, push or deployment.

## Architecture and boundaries

Next.js App Router, React, TypeScript and Tailwind CSS provide an online-first responsive PWA.
UI/pages → Server Actions → Zod → services → repositories → Drizzle → PostgreSQL.
Custom bcrypt/JWT sessions and current account/role/ownership checks protect workflows. Research PDFs use private Supabase Storage with server-authorized signed access.
Supabase Data API remains disabled. Preserve submission versions, feedback/audit history, group authority and private document access.

- Student: account verification, own-group research/workspace, versioned submissions, feedback and notifications.
- Adviser: assigned-group management/review, supervision, feedback and reports within current authority.
- Admin: accounts, groups, academic sections/import, publication and reporting.
- Panel role exists; Panel Evaluation remains excluded unless reopened by the owner.

Institutional Live AI/real manuscript processing remains disabled; restricted synthetic Preview evidence does not authorize institutional activation. Student guidance stays static; AI never makes academic decisions.
PWA installation/standalone acceptance is historical owner-reported Windows 6/6 and Android Chrome 6/6. Private documents remain outside offline caching; native Expo/Electron remain deferred.

## Development and verification

Read [AGENTS](AGENTS.md), CURRENT, the current assignment and actual Git baseline; use INDEX to select relevant contracts/source.
Use the checked-in npm lockfile and a Node.js version supported by the installed Next.js release. Read applicable installed Next.js guides before writing code.
Installation/environment setup is separately scoped; never commit credentials or environment files. No setup command is executed by this documentation checkpoint.

Available commands for appropriately authorized work are listed in package.json: dev, lint, build, start and guarded operator tools.
There is no npm test script; select existing focused tests for affected behavior. Do not run every historical suite automatically.
Database seeds, initialization, migrations and cleanup tools require their exact documented target/identity and operational approval gates; they are not onboarding defaults.
Local Mailpit is a guarded development capture option. HEAD source supports explicitly configured Google/Gmail OTP on Vercel Preview/Production; this is not evidence that Production is configured or accepted.

## Documentation and design

- [INDEX](docs/INDEX.md): document responsibilities and task-specific reading routes.
- [Source of Truth](docs/SOURCE_OF_TRUTH_UPDATED.md): durable requirements; [Architecture](docs/ARCHITECTURE_UPDATED.md) and [Database](docs/DATABASE%20%281%29.md): affected technical references.
- [DESIGN](DESIGN.md) and [UI guidelines](docs/UI_UX_IMPLEMENTATION_GUIDELINES.md): current implementation context and independent quality requirements, subject to the upcoming overhaul.
- [Preview playbook](docs/THESISHS_PREVIEW_DEPLOYMENT_PLAYBOOK.md) and [baseline](docs/VERCEL_PREVIEW_BASELINE.md): scoped operating procedure and environment/fixture facts.
- [Master Context](docs/MASTER_CONTEXT_UPDATED.md) and [archive index](docs/archive/README.md): targeted historical evidence and relocation mapping.

Anti-Slop is inactive historical guidance. Do not automatically load/apply it, including for UI tasks, unless the owner explicitly requests it.
Accessibility, responsiveness, usability, functional correctness, security and maintainability remain requirements. No replacement aesthetic rules or new design system are introduced here.
The original README and other archival records retain historical evidence without granting execution authority.
