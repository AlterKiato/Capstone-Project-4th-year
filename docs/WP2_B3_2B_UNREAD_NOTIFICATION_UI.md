# WP2-B3.2B — Persistent unread notification UI

Local implementation: PASS (2026-11-26). **B3.1 and B3.2 authenticated owner acceptance remains PENDING.** Synthetic browser checks are not authenticated Next.js or installed-PWA acceptance. Earlier mistakenly submitted acceptance results remain requirements, not evidence.

## Baseline and preservation

- Branch `feature/development`, HEAD `d906dea8228cbc3267859d7864400463519dec7a`; tracking 3 ahead / 0 behind, index empty.
- Entry: 100 expanded pending paths (22 modified, 78 untracked). Final: 104 (23 modified, 81 untracked), all unstaged. Eight incoming paths were extended; the other 92 incoming paths remain byte-for-byte unchanged.
- Backend actions, repositories, schema, migrations, operator tooling, external-skill work and B3.1 floating-panel implementation were preserved. No database operations, fixtures, dependencies, build/deployment configuration changes, commits, pushes or hosted operations.
- Protected document SHA-256 values match entry:
  - `MASTER_CONTEXT_UPDATED.md`: `4c01a6226ced44037dae6e3712fe4c180f950d7e0381d9a450c946c2ef0be44a`
  - `SOURCE_OF_TRUTH_UPDATED.md`: `ad10b5e6cf125a81e58751af0fe0aad7dd436829ed817b41b5cbf5657eb4105e`
  - `THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md`: `d830d51890ed8bec6be8170792e08d9813d6c2c0370e1abf04bcf5d289a2eac8`

## Integration

The existing account-scoped `MessagingClient` owns unread state for the provider, launcher, navigation, conversation list and native group selector. It consumes the existing `getGroupMessageUnreadSummaryAction({})` returning `MessagingResult<MessageUnreadSummary>` and `acknowledgeGroupMessageReadAction({ groupId, messageId })` returning `MessagingResult<MessageReadAcknowledgment>`. Summary fields are `groups: { groupId, unreadCount }[]` and `totalUnread`; acknowledgment fields are `groupId` and `lastReadMessageId`. No backend contract was changed.

All counts come from server responses. There is no local unread arithmetic, optimistic clearing or persistent browser read-state store. Numerical badges hide at zero and show `9+` above nine, with the full count in accessible labels. Expanded/mobile navigation, the launcher and per-group surfaces share this state; compact desktop navigation uses a dot. The institutional notification bell and AI launcher have no messaging badge. A single polite announcement reports summary changes.

One coordinated timer uses approximately 15 seconds for count-only refresh while Messages is inactive, and the existing five-second history synchronization plus summary reconciliation while active. Hidden documents suspend requests; visibility restoration refreshes promptly. Narrow-screen AI foreground and minimized Messages pause history while retaining visible-dashboard count refresh. Logout, expiry, disposal and account replacement discard private state and invalidate stale responses. No background service-worker polling or offline payload caching was added.

Acknowledgment requires a ready authorized selected conversation, a fully drained retrieval boundary, visible document and conversation, and the latest-history sentinel displayed inside the conversation viewport. Hidden/inert/modal-obscured content is excluded. Reading older history suspends acknowledgment until returning to latest. Selecting, opening, sending, receiving a summary or a failed retrieval does not itself acknowledge. Send receipts and older-page retrieval never advance the incremental cursor or acknowledgment boundary. Repeated positions are coalesced in memory; the existing backend retains monotonic persistence.

Summary generation checks prevent an older response restoring pre-acknowledgment counts. Epoch checks reject stale history after group switches or revocation. Access revisions prevent an older conversation-list request restoring removed groups, while a fresh authorized list can discover newly available groups. A successful acknowledgment finishing after navigation reconciles counts without changing the selected group. Newer incoming messages remain represented by the subsequent server summary. Transient failures retain the last valid counts and retry through the bounded lifecycle; explicit denial/expiry clears private state. Losing sending permission alone preserves authorized read state.

## UI and B3.1 compatibility

The launcher badge is a noninteractive absolute overlay on a fixed-size wrapper. Dock geometry and floating-panel source files remain unchanged. The obsolete mobile button offset was removed so the shared dock remains the sole positioning owner. Desktop coexisting panels retain their gap; mobile foreground switching retains AI results, pending work and message drafts. The existing Jump to latest control now occupies normal flow so it cannot cover uncertain-send recovery controls.

## Exact files changed in this checkpoint

- `components/dashboard/dashboard-navigation.tsx`
- `components/dashboard/dashboard-shell.module.css`
- `components/dashboard/messaging/messaging-provider.tsx`
- `components/dashboard/messaging/messaging-shortcut.tsx`
- `components/dashboard/messaging/messaging-workspace.tsx`
- `components/dashboard/messaging/messaging.module.css`
- `components/dashboard/messaging/unread-indicators.tsx` (new)
- `components/dashboard/messaging/unread-indicators.module.css` (new)
- `lib/messaging/messaging-client.ts`
- `tests/wp2b3-messaging.unit.cjs`
- `tests/wp2b3-messaging.browser.cjs`
- `docs/WP2_B3_2B_UNREAD_NOTIFICATION_UI.md` (new)

## Focused verification

- `node --import tsx --test tests/wp2b3-messaging.unit.cjs`: **17/17 PASS**, including lifecycle, continuation boundaries, delayed summaries/acks, new arrivals, independent group counts, transient errors, denial/expiry, stale-list revocation and newly granted access.
- `node tests/wp2b3-messaging.browser.cjs`: **PASS**, one bounded Chromium scenario using real client components with synthetic action/navigation/auth fixtures. Covers shared indicators, zero/9+ counts, older-history acknowledgment, compact navigation, full/quick surfaces, visibility, drafts/send recovery, AI coordination, desktop/mobile light/dark and simulated standalone/keyboard behavior. Final scenario has no page errors.
- Current-source TypeScript validation (excluding ignored generated test copies): **482 files, zero diagnostics**. Targeted ESLint: **PASS**, no warnings/errors. Tracked and checkpoint-file whitespace checks: **PASS**.
- Reused B3.2A evidence: 12 focused checks, 14/14 unread PostgreSQL scenarios and 13/13 affected B2 regression scenarios. No database suite or migration was rerun. Preserve the earlier optional PostgreSQL skip and redundant post-shutdown connection refusal distinction.
- No production build rerun: this checkpoint adds no route, dependency or backend change; client bundling and TypeScript are the focused integration checks. Actual authenticated Next.js, cross-session persistence and installed-device behavior remain owner acceptance.

Verified local screenshots (ignored, not commit candidates), under `test-results/wp2b32b/`:

- `student-dashboard-badge.png`: expanded navigation and launcher numerical badges.
- `adviser-launchers-badge.png`: both eligible launchers and Messages badge.
- `adviser-desktop.png`: multiple unread groups.
- `adviser-mobile-list.png`: mobile list without horizontal overflow.
- `compact-unread.png`: compact navigation dot.
- `desktop-both-panels.png`: independent desktop panels, retained drafts/results.
- `student-dark-unread.png`: dark mobile launcher `9+`, unclipped above navigation.

Screenshots and measured synthetic layout checks show no launcher displacement, badge clipping or panel overlap. Simulated standalone and keyboard results do not establish physical installed-PWA behavior.

## Consolidated B3.1/B3.2 owner acceptance — pending

Use existing Student and assigned Main/Co-Adviser accounts/groups only where available. Do not create accounts, groups or fixtures. Any synthetic message exchange is an owner-performed workflow; this implementation checkpoint did not write messages. Record unavailable role/device/scenario coverage as NOT TESTED. Do not spam messages to reach 9+: reuse synthetic cap evidence.

1. Check eligible Student/Main/Co-Adviser dashboard launchers, light/dark themes and desktop/mobile navigation. Verify the Messages shortcut is hidden on its dedicated route and the AI launcher remains eligibility-dependent with no reserved empty space.
2. With existing authorized participants, exchange an owner-approved synthetic message. Confirm the sender's own message does not add unread count and the recipient sees launcher/navigation/group counts within about 15 seconds while closed. An authorized read-only Student should still receive counts.
3. Where two authorized groups exist, confirm opening and displaying one group's latest history clears only its server-confirmed count. While reading older history, a new incoming message remains unread until Jump to latest displays it. Check quick selector and dedicated list agree.
4. On wide desktop, keep AI and Messages open: verify no overlap and preserved AI pending work/results and messaging drafts. On mobile, switch foreground panels and exercise the keyboard; verify hidden history pauses without losing drafts.
5. Refresh/reopen/relogin and, if available, use a second authorized session to confirm persistent server read state. Confirm logout clears private counts/history. Do not claim this from synthetic tests alone.
6. Check visible closed-panel count refresh, active five-second synchronization and hidden-tab suspension/resume using bounded Network observation. Closed Messages must not fetch history.
7. In actual installed Windows and available mobile PWAs, verify launcher safe areas, navigation, panel switching, keyboard and reopen behavior. Browser display-mode simulation is separate evidence.
8. Test reading-access revocation only through a separately authorized existing scenario. Confirm removed group state disappears and stale responses cannot restore it; sending-only revocation must retain reading/counts. Otherwise leave this owner scenario NOT TESTED rather than changing assignments solely for acceptance.

Ready for consolidated owner acceptance. Do not start B4 closure or WP3 automatically.
