# WP2-B3 — minimalist messaging UI

November 24, 2026. **PASS / ready for local closure review**; authenticated B4 acceptance is **NOT TESTED**. Branch `feature/development`, unchanged HEAD `d906dea8228cbc3267859d7864400463519dec7a`, 3 ahead / 0 behind. No staging, commit, publication, migrations or database operations. B1/B2 backend evidence is reused, including its 13 PostgreSQL scenarios; no persistent messages or accounts were created.

The reported 20-path baseline also contains owner-added external-skill integration work: `AGENTS.md`, `docs/EXTERNAL_SKILLS_INTEGRATION.md` and `.agents/` files. Expanded `git status --porcelain -uall` inventory at entry: **63 paths, seven modified and 56 untracked**. All incoming file hashes were captured before B3. These additions and all B1/B2 paths remain outside B3's edits; protected document hashes must match the entry receipt recorded below. No inference that the directory-collapsed Git inventory contains fewer files.

Final expanded inventory: **82 paths, 15 modified and 67 untracked**, empty index. B3 contributes eight previously clean modified files and 11 new files, including this handoff. All **63 incoming paths match their entry hashes**, including all three protected documents, B1/B2 files, `AGENTS.md` and external-skill integration. Nothing was staged or committed.

## Files and integration

Added:

- `app/dashboard/student/messages/page.tsx`
- `app/dashboard/adviser/messages/page.tsx`
- `components/dashboard/floating-panels.tsx`
- `components/dashboard/messaging/messaging-provider.tsx`
- `components/dashboard/messaging/messaging-workspace.tsx`
- `components/dashboard/messaging/messaging-shortcut.tsx`
- `components/dashboard/messaging/messaging.module.css`
- `lib/messaging/messaging-client.ts`
- `tests/wp2b3-messaging.unit.cjs`
- `tests/wp2b3-messaging.browser.cjs`
- This handoff.

Modified narrowly:

- `app/dashboard/layout.tsx`: account-keyed shared messaging host for Student/Adviser only.
- `components/dashboard/dashboard-shell.tsx` and `.module.css`: temporary route-specific compact navigation and viewport-sized Messages area.
- `lib/constants/dashboard-navigation.ts`, `components/dashboard/navigation-icon.tsx`: Student/Adviser Messages links and distinct overlapping-bubbles icon; no Admin/Panel entry.
- `components/dashboard/adviser-research-assistant.tsx`: floating panel coordination and focus handoff only; eligibility, service behavior and conversation state unchanged.
- `components/auth/logout-button.tsx`: purge messaging state before the existing logout operation; no authentication architecture change.
- `components/dashboard/group-permissions.tsx`: replace messaging Coming Soon text with current read/send descriptions; no permission mutations changed.

Both route pages verify the existing current dashboard account and exact route role before rendering. The parent authenticated layout, Student segment guard and B2 request authorization remain authoritative. The launcher also appears on shared authorized dashboard routes, including repository/settings; no public, Admin or Panel launcher.

## UI and navigation

Adviser desktop: existing compact app sidebar, 280px authorized conversation list and independently scrolling active conversation. Adviser mobile: list and chat are separate views; `?group=<id>` selects chat, Back returns to the list, and browser history follows the same query state. Student: direct conversation with no extra sidebar or selector when only one group exists; a compact selector appears for actual multiple-group results. Lists include no-message groups. Search filters the **currently loaded authorized groups**; More groups uses B2's bounded list continuation. No global message search, unread/presence/delivery indicators or management toolbar.

Messages route compaction derives effective mode from the pathname and temporary toggle state. The existing saved browser/Desktop preference is not written. Leaving restores it; re-entering starts Compact; manually expanding inside Messages is temporary. Narrow windows retain existing menu/bottom-navigation behavior. Opening the shortcut never changes navigation preferences.

The shared quick panel is mounted above route changes, is hidden on dedicated Messages routes, and opens the full page with the selected group. Desktop panel is 370px wide and at most 490px high; mobile uses a viewport-constrained bottom overlay. Existing Radix dialogs supply focus trapping/dismissal on mobile and focus restoration; desktop remains nonmodal. The messaging button is horizontally separated from the existing AI button. A small shared React context permits only one expanded panel; focus restoration is suppressed during panel handoff so the outgoing panel cannot dismiss the new panel. AI draft/exchange state is retained.

Light/dark/System tokens are reused. Plain React text preserves Unicode, line breaks and spaces; long strings wrap. Messages have bounded bubbles, sender grouping and date separators, without unsupported historical role claims. Time labels use Asia/Manila; cursor comparison retains the full server UTC string. Header/composer stay outside the history scroller. Earlier-page loading preserves an approximate scroll anchor; incoming updates follow only when already near the bottom, with Jump to latest otherwise. VisualViewport sizing supports the mobile keyboard; physical keyboard/device behavior still requires owner acceptance.

## Shared client and safety

One account/role/expiry-keyed `MessagingClient` owns the selected conversation, in-memory drafts, full messages, history cursor and separate updates cursor. No message/draft persistence in localStorage, IndexedDB or service-worker caches. Existing `public/sw.js` has no fetch/offline-cache handler and is unchanged. Only existing presentation preferences retain their usual browser persistence.

The client uses `listMessageConversationsAction`, `getRecentGroupMessagesAction`, `getOlderGroupMessagesAction`, `getGroupMessageUpdatesAction`, and `sendGroupMessageAction`. The sixth details action is wired into the shared adapter but no redundant details round trip is needed: successful history/update responses already supply current capabilities. Both full and quick interfaces consume the same client and DTOs.

- Immediate activation/open/resume refresh; one approximately five-second timer; one in-flight retrieval; no duplicate page/shortcut polling. Closed launcher does no message queries. Hidden tabs pause; inactive routes stop. A mobile Adviser list without an open chat refreshes only bounded summaries. Summaries refresh at most every 30 seconds while active, plus activation/resume and explicit list continuation.
- Initial history captures B2's updates watermark. Updates drain every continuation page, merge by persistent ID and sort by full-precision UTC timestamp plus ID. Neither sends nor older pages advance the updates cursor. Failed reads retain the last successful cursor; cached history stays hidden until authority is freshly confirmed. No complete-history fetch per poll or per-group polling matrix.
- Epoch guards ignore late responses after switching, closing or account teardown. A read denial clears all message previews and private draft/history state because the safe response intentionally does not distinguish group revocation from session/account denial. Any other conversation must come from a fresh authorized list. Logout and expiry dispose the client and prevent stale callbacks restoring it. Capability loss preserves authorized reading and hides the composer.
- Content uses B2 validation, maximum 2,000 Unicode code points without truncation. Desktop Enter sends, Shift+Enter inserts a line break, IME composition does not send. Mobile Enter remains multiline with explicit Send. Repeat sends are disabled while pending. The textarea may continue receiving a new draft; confirmation clears only the submitted draft if it is still unchanged.
- Confirmed success merges the persisted message. Rejections preserve the draft. Ambiguous transport/duplicate/unconfirmed results never auto-resend: keep the draft, reconcile history, and require an explicit user acknowledgement before another deliberate attempt. Group switches cannot clear another group's draft. This UI does not add durable idempotency or claim exactly-once delivery. Pending/unsaved drafts warn on full-page unload; ordinary SPA navigation preserves them in account-scoped memory.
- B2 authorization, transactional send locks, immutable persistence, rate limit, sender cap and retention restrictions are unchanged. No text is logged to analytics or Admin Activity Logs. Revocation cannot erase content already legitimately received.

## Verification and visual evidence

- `node --import tsx --test tests/wp2b3-messaging.unit.cjs`: **7/7 PASS**. Actual client logic with synthetic action/timer boundaries: idle/hidden/closed lifecycle, one timer, resume cursor, logout/expiry purge, continuation bursts, microsecond ordering, older/send cursor separation, read-only/denial, transient recovery, pending group switches and uncertain delivery.
- `node tests/wp2b3-messaging.browser.cjs`: **PASS, synthetic Chromium**, actual shell, messaging provider/components and AI launcher with mocked actions/navigation/session boundaries. Checks temporary compaction/preference restoration, full/quick selection, AI coexistence, history pagination, literal HTML-looking text, confirmed/unconfirmed sends, active/hidden/closed polling, revocation, mobile Back/Forward, one/multiple-group Student presentation, light/dark layouts, focus restoration and no detected mobile page overflow. No application login, database, provider or hosted workflow.
- The browser test found and corrected a native timer-binding failure not reproduced in Node, and a floating-panel focus-restoration race. Its initial insecure fixture origin was changed to intercepted HTTPS to match localhost/Preview UUID availability. These synthetic-fixture results do not establish installed-PWA or real application acceptance.
- Current-source TypeScript: **478 files, zero diagnostics**; ignored copied build/test-result sources excluded. Targeted ESLint and tracked/new-file whitespace PASS. An isolated production build with webpack on Next.js 16.4.6 **PASS**, 37/37 generation steps, both Messages routes included as dynamic routes. The copy used no `.env` files, synthetic non-routable database targets, external egress blocking and local Arial font fallback; it neither accessed a real database nor tested deployed configuration. The initial copy compiled but omitted `scripts/`, causing a seed import type error; the copy was corrected, with no application repair required. A subsequent client denial-cleanup refinement was checked with current-source TypeScript and focused client/browser checks; the unchanged route/layout build evidence was reused. Build log: `test-results/wp2b3/build-08c86753-98a4-4670-9acf-31d5569b565b/build-final.log`. The copied workspace produced only a workspace-root inference warning; no deployment configuration was changed to suppress it.
- Scoped React and local Web Interface Guidelines review applied under `DESIGN.md` and Anti-Slop During mode. No new library, theme, navigation framework or polling subsystem dependency. No virtualization introduced without a demonstrated need.

Representative **ignored local** screenshots under `test-results/wp2b3/` (not commit candidates): `adviser-desktop.png`, `adviser-mobile-list.png`, `adviser-mobile-chat.png`, `student-desktop-dark.png`, `student-mobile-dark.png`, `quick-desktop.png`, `quick-mobile-dark.png`. Reviewed component layouts at 1280px and 390px. These use synthetic accounts/text, intercepted navigation and fallback fonts; no authenticated real-data screenshot claim.

Verified inspiration sources, with no copied application code/assets or installed dependencies: [shadcn/ui](https://github.com/shadcn-ui/ui), [chat-ui](https://github.com/Serkanbyx/chat-ui), [chatcn](https://github.com/leonickson1/chatcn), [Chatwoot](https://github.com/chatwoot/chatwoot), and [widget customization](https://www.chatwoot.com/features/widget-customization). Applied only compact rows, restrained bubbles, responsive list-to-chat and a theme-matched floating panel. Project conventions take precedence.

## Protected documents and B4 owner handoff

SHA-256 baseline values, verified again at completion:

| Document | SHA-256 |
| --- | --- |
| `docs/MASTER_CONTEXT_UPDATED.md` | `4C01A6226CED44037DAE6E3712FE4C180F950D7E0381D9A450C946C2EF0BE44A` |
| `docs/SOURCE_OF_TRUTH_UPDATED.md` | `AD10B5E6CF125A81E58751AF0FE0AAD7DD436829ED817B41B5CBF5657EB4105E` |
| `docs/THESISHS_PROPOSED_DEVELOPMENT_SEQUENCE.md` | `D830D51890ED8BEC6BE8170792E08D9813D6C2C0370E1ABF04BCF5D289A2EAC8` |

Use existing accounts/groups from WP2-A acceptance where still available: current Main Adviser, current eligible Group Leader/messaging delegate, ordinary member and an existing assigned Co-Adviser. The earlier owner screenshots show TEST GROUP; its current membership/leadership was **not independently queried in B3**. No new fixture/account/assignment is implied or authorized. Test unavailable roles as BLOCKED rather than inventing coverage.

Minimal B4 checklist, owner-operated and recorded separately:

1. Existing Main/assigned Co: open Messages, switch groups, load earlier history and verify current access. Confirm Expanded preference returns after leaving, including refresh and Back/Forward.
2. Existing authorized Student: direct group conversation, one deliberate plain-text send to verify real persistence and receipt; test pending draft/Enter/IME only with intended messages. Actual workflow writes need the owner's B4 scope.
3. Existing ordinary/Legacy/vacancy Student: read-only state; existing unrelated/Admin/Panel sessions: direct-route denial. Verify an approved revocation only if separately authorized; do not change designations or memberships merely to finish this checklist.
4. Open/close quick Messages on an ordinary dashboard and eligible review page; switch AI/Messages panels and open the full selected conversation. Verify mobile installed-PWA focus, safe areas, physical keyboard/composer behavior and light/dark layouts.

Retained limits: process-local duplicate protection; live list pagination/search only across loaded groups; loaded-history rendering is not a performance/load claim; Preview migration-source reconciliation; historical blocked `s32-main-adviser` import; installed-PWA and hosted authenticated acceptance; DELETE RESTRICT hard-deletion implications; already-issued Storage capabilities until provider expiry. No unrelated fixes or Production readiness assertion. **B4 closure, hosted publication and WP3 have not started.**
