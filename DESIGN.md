# ThesiSHS AI — UI/UX Baseline and Upcoming Overhaul

Owner direction updated: 2026-11-30 (Asia/Manila).

## Status and scope

The existing visual design direction is subject to the upcoming system-wide UI/UX overhaul.
This document records implementation context and independent quality requirements; it does not freeze the existing aesthetic or select a replacement.
[CURRENT](docs/CURRENT.md) owns present scope; the [roadmap](docs/THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md) places design foundations before separately authorized UI implementation.
No UI code, new design system or replacement aesthetic restriction is introduced by this documentation checkpoint.

Anti-Slop is inactive historical design guidance. Do not automatically load or apply it, including for UI/UX assignments, unless the owner explicitly requests it.
Its former During mode, ENERGY/RHYTHM/MOTION dials, gates and aesthetic restrictions are suspended.
The [archive index](docs/archive/README.md) retains provenance, licensing and original documents; these are historical references, not required reading.

## Current implementation context

- Product: ThesiSHS AI; audience: Senior High School Students, Research Advisers and Administrators.
- Existing presentation has an academic style; that style may be reconsidered in the authorized overhaul.
- Light, Dark and System theme functionality is implemented, default System; preserve usable theme behavior and contrast during approved changes.
- Current typography uses Manrope with Arial/Helvetica/sans-serif fallbacks; native PDF/browser-viewer fonts are outside that configuration.
- Current theme values come from app/globals.css. Palette C and previous layout/type/branding choices describe accepted implementation history rather than an immutable future palette.
- Existing product/institutional assets and their provenance are recorded in the archived Visual-V1.4/V1.5 reports; historical temporary-text-only statements are superseded by those implemented assets.
- Existing Tailwind CSS 4, components and token sources are implementation references. Dependencies and architecture still require applicable scope/approval.
- Responsive online-first PWA is implemented. Windows 6/6 and Android Chrome 6/6 installation/standalone acceptance are historical owner-reported evidence, not fresh testing.
- Android Chrome, desktop Chrome/Edge and iPhone Safari are target browsers; targets do not establish completed device acceptance.
- Private research documents remain outside offline caching; offline support and broad reliability are not implied.

## Requirements that remain active

1. Preserve security, privacy, current-account/role/ownership checks, academic workflow semantics and data/history integrity.
2. Preserve accessibility: semantic controls, associated labels, accessible names, keyboard operation, focus entry/restoration, readable contrast and non-color status cues.
3. Preserve responsiveness and usable content at supported viewport sizes/normal zoom; do not depend on zooming out to operate a workflow.
4. Preserve usability, clear information/status/error states, confirmations and protection against duplicate or uncertain writes.
5. Keep real application data and honest limitations; do not invent statistics, academic completion or unsupported capabilities.
6. Preserve functional correctness and maintainable implementation. Reuse existing patterns where useful without treating their current appearance as mandatory.
7. Retain Light/Dark/System and online-first PWA functionality unless separately revised in approved scope.

## Task workflow

Read AGENTS, this document and relevant sections of the [UI implementation reference](docs/UI_UX_IMPLEMENTATION_GUIDELINES.md) for an authorized UI task.
Inspect affected source and relevant installed Next.js guides before code changes. Select applicable accessibility/React guidance without reactivating Anti-Slop.
Security/authorization, owner-approved scope and verified functional contracts take precedence over historical visual preferences.
Design foundations and actual UI implementation remain separate upcoming authorized checkpoints.
Figma Make inspection remains cancelled; do not recreate the cancelled UI_UX_REFERENCE.md plan.
