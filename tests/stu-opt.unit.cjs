/* eslint-disable @typescript-eslint/no-require-imports */
// Offline changed-behavior checks: real TS modules, hooks/event doubles and generated SQL.
// No environment loading, live adapters, database, Storage or browser process.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const { drizzle } = require('drizzle-orm/pg-proxy');
const schema = require('../db/schema/index.ts');
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
function load(file, mocks = {}, globals = {}) {
    const exports = {};
    const output = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    vm.runInNewContext(output, { exports, Date, URL, Event, console, ...globals, require(id) {
        if (id === 'server-only') return {};
        if (id.endsWith('.css')) return { default: {} };
        if (Object.hasOwn(mocks, id)) return mocks[id];
        if (/lib\/db|postgres|dotenv/.test(id)) throw Error('Live adapter forbidden');
        if (id === '@/db/schema') return schema;
        if (id.startsWith('@/')) return require(path.resolve(id.slice(2)));
        return require(id);
    } }, { filename: file });
    return exports;
}
const access = load('lib/repositories/student-feedback-access.ts');
function feedbackFixture({ role = 3, active = true, member = true, archived = false, foreign = false, actorPresent = true } = {}) {
    const actor = actorPresent ? { userId: 7, roleId: role } : null;
    const queries = [];
    const db = drizzle(async (query, params) => {
        queries.push(query);
        // Validate actual generated membership/account SQL before interpreting synthetic rows.
        assert.match(query, /"research_papers"\."group_id" in \(select "group_members"\."group_id"/);
        assert.match(query, /"group_members"\."user_id" = \$/);
        assert.match(query, /"users"\."id" = "group_members"\."user_id"/);
        assert.match(query, /"research_groups"\."id" = "group_members"\."group_id"/);
        assert.match(query, /"research_groups"\."status" = 'active'/);
        assert.match(query, /"users"\."is_active" = true/);
        assert.match(query, /"users"\."role_id" = 3/);
        assert.doesNotMatch(query.split(' where ').at(-1), /submitted_by/);
        assert.match(query, /case when "submissions"\."submitted_by" = \$/); // evaluation remains private
        assert.doesNotMatch(query, /co_adviser|recommendations|internal_notes/);
        const authorized = role === 3 && active && member && !archived && !foreign;
        const requested = params.filter(value => Number.isInteger(value));
        if (!authorized) return { rows: [] };
        return { rows: [10, 11].filter(id => requested.includes(id)).map(id => [id, id + 100, 2, 'Official academic feedback', 'Revision Required', '2026-12-03 00:00:00', id === 10 ? 'available' : null]) };
    });
    const repository = load('lib/repositories/student-workspace.repository.ts', { '@/lib/db': { db }, './student-feedback-access': access }).createStudentWorkspaceRepository(db);
    const direct = load('lib/services/student-feedback.service.ts', { '@/lib/auth/current-account': { getCurrentAccount: async () => actor }, '@/lib/repositories/student-workspace.repository': { studentWorkspaceRepository: repository } });
    return { repository, direct, queries };
}
test('submitter and ordinary current member read academic narrative; evaluation flags remain narrow', async () => {
    const f = feedbackFixture();
    for (const id of [10, 11]) {
        const result = await f.direct.getStudentFeedbackBySubmission(id, 7);
        assert.equal(result.success, true); assert.equal(result.data[0].teacherId, 2);
        assert.equal(result.data[0].submissionId, id); assert.equal(result.data[0].comments, 'Official academic feedback');
        assert.deepEqual(Object.keys(result.data[0]).sort(), ['comments', 'createdAt', 'decision', 'id', 'submissionId', 'teacherId']);
    }
    const rows = await f.repository.feedback(7, [10, 11]);
    assert.equal(rows[0].evaluationState, 'available'); assert.equal(rows[1].evaluationState, null);
});
test('same generated predicate rejects foreign groups, former members, archived groups and inactive/wrong-role actors', async () => {
    for (const config of [{ foreign: true }, { member: false }, { archived: true }, { active: false }, { role: 1 }, { role: 2 }, { role: 4 }]) {
        const f = feedbackFixture(config);
        assert.equal((await f.direct.getStudentFeedbackBySubmission(11, 7)).success, false);
        assert.equal((await f.repository.feedback(7, [11])).length, 0);
    }
});
test('direct access binds actor identity, validates resource and fails closed without leaking errors', async () => {
    const f = feedbackFixture();
    for (const [resource, user] of [[11, 99], [0, 7], [2147483648, 7], ['11', 7], [999, 7]]) assert.equal((await f.direct.getStudentFeedbackBySubmission(resource, user)).success, false);
    assert.equal((await feedbackFixture({ actorPresent: false }).direct.getStudentFeedbackBySubmission(11, 7)).success, false);
    const broken = load('lib/services/student-feedback.service.ts', { '@/lib/auth/current-account': { getCurrentAccount: async () => ({ userId: 7, roleId: 3 }) }, '@/lib/repositories/student-workspace.repository': { studentWorkspaceRepository: { feedback() { throw Error('PRIVATE'); } } } });
    assert.doesNotMatch(JSON.stringify(await broken.getStudentFeedbackBySubmission(11, 7)), /PRIVATE/);
});
function navigationFixture({ pending = false, dirty = false, accept = false, modern = true } = {}) {
    let prompts = 0, alerts = 0;
    const win = new EventTarget(), doc = new EventTarget();
    doc.querySelector = selector => selector.includes('pending') ? pending || selector.includes('dirty') && dirty : dirty;
    win.confirm = () => { prompts++; return accept; }; win.alert = () => { alerts++; };
    win.location = { href: 'https://local.invalid/dashboard/student/workspace?project=1' };
    const pushes = [], moves = []; win.history = { state: { fixture: true }, pushState(...args) { pushes.push(args); }, replaceState(state) { this.state = state; }, go(delta) { moves.push(delta); } };
    if (modern) win.navigation = new EventTarget();
    const helper = load('lib/utils/research-navigation.ts', {}, { document: doc, window: win });
    let cleanup;
    const guard = load('components/dashboard/research-navigation-guard.tsx', { react: { useEffect: fn => { cleanup = fn(); } }, 'next/navigation': { usePathname: () => '/dashboard/student/workspace', useSearchParams: () => '' }, '@/lib/utils/research-navigation': helper, '@/lib/pwa/research-push-navigation': { PUSH_NAVIGATION_EVENT: 'push-fixture' } }, { window: win, document: doc });
    guard.default();
    return { win, doc, helper, pushes, moves, cleanup: () => cleanup(), counts: () => ({ prompts, alerts }) };
}
test('push navigation cancels dirty drafts, blocks pending requests without discard prompt and allows clean navigation', () => {
    for (const [options, canceled, prompts, alerts] of [[{ dirty: true }, true, 1, 0], [{ dirty: true, pending: true }, true, 0, 1], [{ dirty: true, accept: true }, false, 1, 0], [{}, false, 0, 0]]) {
        const f = navigationFixture(options), event = new Event('push-fixture', { cancelable: true });
        assert.equal(!f.win.dispatchEvent(event), canceled); assert.deepEqual(f.counts(), { prompts, alerts }); f.cleanup();
        assert.equal(f.win.dispatchEvent(new Event('push-fixture', { cancelable: true })), true);
    }
});
test('Task and Note history use one parent guard; modern cancellation never pushes history', () => {
    for (const accept of [false, true]) {
        const f = navigationFixture({ dirty: true, accept });
        const event = new Event('navigate', { cancelable: true }); event.navigationType = 'traverse';
        assert.equal(!f.win.navigation.dispatchEvent(event), !accept); assert.equal(f.pushes.length, 0); assert.equal(f.counts().prompts, 1); f.cleanup();
    }
    const layout = fs.readFileSync('app/dashboard/student/layout.tsx', 'utf8');
    assert.match(layout, /<ResearchNavigationGuard \/>/);
    assert.doesNotMatch(fs.readFileSync('components/dashboard/student-research-notes.tsx', 'utf8'), /addEventListener\("navigate"/);
    assert.match(fs.readFileSync('components/dashboard/research-dialog.tsx', 'utf8'), /data-research-pending=\{pending \|\| busy\}/);
});

test('location subscribers defer/coalesce history notifications and cancel work on unsubscribe', async () => {
    const win = new EventTarget(); let changes = 0, unsubscribe;
    const hook = load('lib/hooks/use-research-location.ts', {
        react: { useSyncExternalStore(subscribe) { unsubscribe = subscribe(() => changes++); } },
    }, { window: win, queueMicrotask });
    hook.useResearchLocation();
    win.dispatchEvent(new Event(hook.RESEARCH_LOCATION_EVENT));
    win.dispatchEvent(new Event(hook.RESEARCH_LOCATION_EVENT));
    assert.equal(changes, 0, 'Never schedule React updates inside the history writer call stack');
    await Promise.resolve(); assert.equal(changes, 1);
    win.dispatchEvent(new Event('popstate')); unsubscribe();
    await Promise.resolve(); assert.equal(changes, 1, 'Retired subscriptions cannot notify after cleanup');
});
test('fallback history restores rejected entries once, accepts without reload, and blocks pending operations', () => {
    for (const options of [{ dirty: true }, { dirty: true, accept: true }, { pending: true }]) {
        const f = navigationFixture({ ...options, modern: false });
        f.win.dispatchEvent(new Event('popstate')); assert.equal(f.pushes.length, 0); assert.equal(f.moves.length, options.accept ? 0 : 1);
        assert.equal(f.counts().prompts, options.pending ? 0 : 1); f.cleanup();
    }
});
test('logout cancellation retains research/message drafts and session; pending send never clears state', async () => {
    for (const [options, messages, expected] of [[{ dirty: true }, { dirty: true }, 0], [{ pending: true }, {}, 0], [{}, { pending: true, dirty: true }, 0], [{ dirty: true, accept: true }, { dirty: true }, 1], [{}, {}, 1]]) {
        const f = navigationFixture(options); let clears = 0, logouts = 0;
        const component = load('components/auth/logout-button.tsx', { react: { useTransition: () => [false, work => work()] }, 'next/navigation': { useRouter: () => ({ push() {}, refresh() {} }) }, '@/lib/actions/auth.action': { logoutAction: async () => { logouts++; } }, '@/lib/pwa/research-push-client': { logoutWithResearchPushCleanup: work => work() }, '@/lib/ai/research-demo-draft': { clearResearchDemoDrafts() {} }, '@/lib/messaging/messaging-client': { messagingNavigationState: () => messages, clearMessagingSession: () => { clears++; } }, '@/lib/utils/research-navigation': f.helper }, { document: f.doc, window: f.win });
        component.default({}).props.onClick(); await Promise.resolve(); await Promise.resolve();
        assert.equal(clears, expected); assert.equal(logouts, expected); assert(f.counts().prompts <= 1); f.cleanup();
    }
});
test('contextual links preserve selected project with existing URL contracts and omit current page', () => {
    const { workspaceHref } = require('../lib/workspace/workspace-view.ts');
    const c = load('components/dashboard/student-project-links.tsx', { 'next/link': { default: ({ children, ...props }) => React.createElement('a', props, children) }, './navigation-icon': { default: () => null }, '@/lib/workspace/workspace-view': { workspaceHref } }).default;
    for (const current of ['submissions', 'tracker', 'workspace']) {
        const html = renderToStaticMarkup(React.createElement(c, { paperId: 17, current }));
        assert.match(html, /aria-label="Selected research project"/);
        for (const key of ['submissions', 'tracker', 'workspace'].filter(key => key !== current)) assert(html.includes(key === 'tracker' ? 'tracker?paper=17' : `${key}?project=17`));
    }
    const archived = renderToStaticMarkup(React.createElement(c, { paperId: 17, current: 'submissions', archived: true }));
    assert(!archived.includes('tracker?')); assert(archived.includes('workspace?project=17'));
    const empty = renderToStaticMarkup(React.createElement(c, { current: 'submissions' }));
    assert(empty.includes('workspace?tab=projects')); assert(!empty.includes('project=undefined'));
    const { selectTaskProject } = require('../lib/workspace/task-board-view.ts');
    assert.equal(selectTaskProject([{ id: 17 }], '99').project, null);
    assert.equal(selectTaskProject([{ id: 17 }], '99').invalid, true);
});
test('review notification destinations are fixed and role-bound; announcements and Manila date boundary preserved', () => {
    const { notificationTarget, notificationTime, NOTIFICATION_TITLE } = load('lib/constants/notification.ts', { '@/lib/auth/roles': { ROLE_IDS: { STUDENT: 3, ADVISER: 2, ADMIN: 1 } } });
    for (const title of [NOTIFICATION_TITLE.SUBMISSION_APPROVED, NOTIFICATION_TITLE.SUBMISSION_REVISION_REQUIRED]) {
        assert.equal(notificationTarget({ title }, 3).href, '/dashboard/student/submissions');
        assert.equal(notificationTarget({ title }, 2), null);
    }
    assert.equal(notificationTarget({ title: 'paper=999; unsafe' }, 3), null);
    assert.equal(notificationTarget({ title: 'Update', announcementId: 9 }, 3).href, '/dashboard/announcements?id=9');
    assert.equal(notificationTarget({ title: 'Update', announcementId: -1 }, 3), null);
    const formatted = notificationTime('2026-12-02T16:30:00Z'); assert.match(formatted, /Dec 3, 2026/); assert.match(formatted, /12:30/);
});
test('private evaluation and historical individual-response visibility/freezing stay intact', () => {
    assert.match(fs.readFileSync('lib/repositories/student-evaluation.repository.ts', 'utf8'), /eq\(submissions.submittedBy, studentId\)/);
    const revisions = fs.readFileSync('lib/repositories/revision.repository.ts', 'utf8');
    assert.match(revisions, /studentId/); assert.match(revisions, /frozenBySubmissionId/);
    assert.doesNotMatch(fs.readFileSync('lib/repositories/student-workspace.repository.ts', 'utf8'), /recommendations/);
});

test('workspace service delivers ordinary-member narrative with original submitter/reviewer IDs', async () => {
    const f = feedbackFixture(), at = new Date('2026-12-03T00:00:00Z');
    const repository = { ...f.repository, groups: async () => [{ id: 1 }], members: async () => [],
        projects: async () => [{ id: 1, groupId: 1, createdAt: at, updatedAt: at }],
        submissions: async () => [10, 11].map(id => ({ id, paperId: 1, version: id === 10 ? 'v1' : 'v2', submittedBy: id === 10 ? 7 : 8, submittedAt: at, status: 'Revision Required' })) };
    const service = load('lib/services/student-workspace.service.ts', { '@/lib/auth/authorization': { requireRole: async () => ({ userId: 7 }) }, './dashboard-account.service': { getDashboardAccount: async () => ({ roleId: 3, email: 'synthetic@example.invalid' }) }, '@/lib/repositories/student-workspace.repository': { studentWorkspaceRepository: repository } });
    const result = await service.getStudentWorkspace();
    assert.equal(result.submissions[1].submittedBy, 8); assert.equal(result.submissions[1].feedback[0].teacherId, 2);
    assert.equal(result.submissions[1].feedback[0].comments, 'Official academic feedback');
    assert.equal(result.submissions[1].feedbackUnavailable, false); assert.equal(result.submissions[1].feedback[0].evaluationState, null);
});
