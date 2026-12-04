/* eslint-disable @typescript-eslint/no-require-imports */
// Preference/authority and navigation contract checks. No live adapters or database.
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const policy = require('../lib/student-active-project.ts');
function load(file, mocks, globals = {}) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText,
        { exports, process: { env: { NODE_ENV: 'development' } }, ...globals, require(id) { if (id === 'server-only') return {}; if (id in mocks) return mocks[id]; if (id === 'zod') return require(id); throw Error('Unexpected live dependency: ' + id); } });
    return exports;
}
const projects = [{ id: 1 }, { id: 2 }];

test('project management uses the complete authorized directory and current server leader projection without an active selection', async () => {
    const React = require('react'), scopedGroups = [];
    const directory = [
        { id: 1, groupId: 10, title: 'History A', status: 'Approved', archivedAt: new Date('2026-12-01'), createdAt: new Date('2026-11-01') },
        { id: 2, groupId: 10, title: 'History B', status: 'Draft', archivedAt: new Date('2026-12-01'), createdAt: new Date('2026-11-02') },
        { id: 3, groupId: 20, title: 'Other history', status: 'Draft', archivedAt: new Date('2026-12-01'), createdAt: new Date('2026-11-03') },
    ];
    const Workspace = () => null;
    const page = load('app/dashboard/student/workspace/page.tsx', {
        'react/jsx-runtime': require('react/jsx-runtime'),
        '@/lib/auth/authorization': { requireRole: async () => {} }, '@/lib/auth/roles': { ROLE_IDS: { STUDENT: 3 } },
        '@/lib/services/dashboard-account.service': { getDashboardAccount: async () => ({ id: 7, roleId: 3 }) },
        '@/lib/services/student-research.service': { getStudentResearchProjects: async (id, history) => { assert.equal(id, 7); assert.equal(history, true); return { success: true, data: directory }; } },
        '@/lib/services/collaborative-workspace.runtime': { collaborativeWorkspace: { taskBoard() { throw Error('Management must not load tasks'); }, notesBoard() { throw Error('Management must not load notes'); } } },
        '@/lib/workspace/task-board-view': require('../lib/workspace/task-board-view.ts'),
        '@/lib/workspace/workspace-view': require('../lib/workspace/workspace-view.ts'),
        '@/lib/services/student-active-project.service': { studentActiveProject: async () => ({ studentId: 7, target: undefined }) },
        '@/lib/services/group-leadership.service': { getGroupPermissionsView: async ({ groupId }) => { scopedGroups.push(groupId); return groupId === 10 ? { success: true, data: { own: { isLeader: true } } } : { success: false }; } },
        '@/components/dashboard/dashboard-header': { default: () => null }, '@/components/dashboard/student-group-workspace': { default: Workspace },
    }).default;
    const tree = await page({ searchParams: Promise.resolve({ tab: 'projects' }) });
    const workspace = React.Children.toArray(tree.props.children).find(child => child.type === Workspace);
    assert.equal(workspace.props.project, null);
    assert.equal(workspace.props.tab, 'projects');
    assert.deepEqual(Array.from(workspace.props.leaderGroups), [10]);
    assert.deepEqual(scopedGroups.sort(), [10, 20]);
    assert.equal(workspace.props.projects.length, 3);
    assert.equal(workspace.props.projects[0].status, 'Draft');
    assert.equal(workspace.props.projects[0].archivedAt, '2026-12-01T00:00:00.000Z');
});
test('all four page entries share account-scoped selection; reload, stale/unauthorized cookie and explicit links', () => {
    for (const page of ['page', 'tracker/page', 'submissions/page', 'workspace/page']) {
        const source = fs.readFileSync(`app/dashboard/student/${page}.tsx`, 'utf8');
        assert.match(source, /await studentActiveProject\(/);
        assert.equal(policy.activeProjectTarget(7, projects, undefined, '7:2'), '2');
    }
    assert.equal(policy.activeProjectTarget(7, projects, undefined, '7:2'), '2', 'Reload reads the same browser preference');
    for (const invalid of ['7:999', '8:2', 'broken', '7:0', '7:2:extra']) assert.equal(policy.activeProjectTarget(7, projects, undefined, invalid), '1');
    assert.equal(policy.activeProjectTarget(7, [], undefined, '7:2'), undefined);
    assert.equal(policy.activeProjectTarget(7, projects, '1', '7:2'), '1');
    assert.equal(policy.activeProjectTarget(7, projects, '999', '7:2'), '999', 'Unavailable explicit deep links retain normal unavailable-target handling');
    for (const [path, parameter] of [['', 'project'], ['/tracker', 'paper'], ['/submissions', 'project'], ['/workspace', 'project']]) {
        const url = policy.activeProjectUrl(new URL(`https://local.invalid/dashboard/student${path}?tab=notes#retained`), 2);
        assert.equal(url.searchParams.get(parameter), '2'); assert.equal(url.hash, '#retained');
        url.searchParams.set(parameter, '1'); assert.equal(policy.activeProjectUrl(url, 2).searchParams.get(parameter), '1');
    }
});
function serverFixture() {
    let actor = { id: 7, roleId: 3 }, saved = '7:1', allowed = projects, sets = [];
    const service = load('lib/services/student-active-project.service.ts', {
        'next/headers': { cookies: async () => ({ get: () => ({ value: saved }), delete() { saved = undefined; }, set(name, value, options) { saved = value; sets.push({ name, value, options }); } }) },
        './dashboard-account.service': { getDashboardAccount: async () => actor },
        './student-research.service': { getStudentResearchProjects: async () => ({ success: true, data: allowed }) },
        '@/lib/student-active-project': policy,
    });
    return { service, sets, saved: () => saved, account(value) { actor = value; }, allowed(value) { allowed = value; } };
}
test('server saves only a current Student authorized project and revalidates changed account/membership', async () => {
    const f = serverFixture();
    assert.equal((await f.service.rememberStudentProject({ studentId: 7, projectId: 2 })).success, true);
    assert.equal(f.saved(), '7:2'); assert.equal(f.sets[0].options.httpOnly, true); assert.equal(f.sets[0].options.sameSite, 'lax');
    assert.equal((await f.service.studentActiveProject(projects, undefined)).target, '2');
    await f.service.rememberStudentProject({ studentId: 7, projectId: 2 }); assert.equal(f.sets.length, 1, 'Already remembered selection does not rewrite cookie/re-render indefinitely');
    assert.equal((await f.service.rememberStudentProject({ studentId: 7, projectId: 999 })).success, false);
    f.allowed([{ id: 1 }]); assert.equal((await f.service.rememberStudentProject({ studentId: 7, projectId: 2 })).success, false);
    assert.equal((await f.service.studentActiveProject([{ id: 1 }], undefined)).target, '1');
    f.account({ id: 8, roleId: 3 }); assert.equal((await f.service.studentActiveProject(projects, undefined)).target, '1');
    assert.equal((await f.service.rememberStudentProject({ studentId: 7, projectId: 1 })).success, false, 'Stale old-account tabs cannot overwrite the new account preference');
    f.account({ id: 7, roleId: 2 }); assert.equal((await f.service.rememberStudentProject({ studentId: 7, projectId: 1 })).success, false);
    f.account(null); assert.equal((await f.service.rememberStudentProject({ studentId: 7, projectId: 1 })).success, false);
    assert.equal(f.sets.length, 1);
});
test('archived project fallback retains valid preferences and clears the cookie only when no eligible project remains', async () => {
    const f = serverFixture();
    const directory = [{ id: 1, archivedAt: '2026-12-04' }, { id: 2, archivedAt: null }];
    assert.equal((await f.service.studentActiveProject(directory, undefined)).target, '2');
    f.allowed(directory); assert.equal((await f.service.rememberStudentProject({ studentId: 7, projectId: 1 })).success, false);
    f.allowed([{ id: 2 }]); await f.service.rememberStudentProject({ studentId: 7, projectId: 2 });
    await f.service.rememberStudentProject({ studentId: 7, projectId: null }); assert.equal(f.saved(), '7:2');
    f.allowed([]); await f.service.rememberStudentProject({ studentId: 7, projectId: null }); assert.equal(f.saved(), undefined);
    assert.equal((await f.service.studentActiveProject([], undefined)).target, undefined);
});

test('switch cancellation retains draft/selection; accepted switch saves before navigation and errors do not navigate', async () => {
    const f = serverFixture(); let accept = false, confirms = 0, discarded = false, navigated = '', fail = false;
    const hook = load('lib/hooks/use-student-active-project.ts', {
        react: { useState: () => [false, () => {}], useRef: value => ({ current: value }), useEffect() {} },
        '@/lib/actions/student-active-project.action': { rememberStudentProjectAction: input => fail ? Promise.resolve({ success: false }) : f.service.rememberStudentProject(input) },
        '@/lib/utils/research-navigation': { confirmResearchNavigation: () => { confirms++; if (accept) discarded = true; return accept; } },
    }, { window: { alert() {}, location: { href: 'https://local.invalid/dashboard/student?project=167' } } });
    const { switchProject } = hook.useStudentActiveProject(7);
    await switchProject(2, () => { navigated = f.saved(); });
    assert.equal(f.saved(), '7:1'); assert.equal(navigated, ''); assert.equal(discarded, false);
    accept = true; await switchProject(2, () => { navigated = f.saved(); });
    assert.equal(navigated, '7:2'); assert.equal(discarded, true); assert.equal(confirms, 3);
    await switchProject(1, () => { navigated = f.saved(); }); assert.equal(navigated, '7:1');
    fail = true; await switchProject(2, () => { navigated = 'wrong'; }); assert.equal(navigated, '7:1');
});

test('preference work stays local, releases switching after success/failure, and cannot redirect after leaving', async () => {
    let finish, fail, cleanup, pending = false, navigations = 0, alerts = 0, canLeave = true;
    const win = { location: { href: 'https://local.invalid/dashboard/student?project=167' }, alert() { alerts++; } };
    const hook = load('lib/hooks/use-student-active-project.ts', {
        react: { useState: () => [false, value => { pending = value; }], useRef: value => ({ current: value }), useEffect(effect) { cleanup = effect(); } },
        '@/lib/actions/student-active-project.action': { rememberStudentProjectAction: () => new Promise((resolve, reject) => { finish = resolve; fail = reject; }) },
        '@/lib/utils/research-navigation': { confirmResearchNavigation: () => canLeave },
    }, { window: win });
    const { switchProject } = hook.useStudentActiveProject(7);
    let operation = switchProject(168, () => navigations++); await Promise.resolve(); assert.equal(pending, true);
    finish({ success: true }); await operation; assert.equal(pending, false); assert.equal(navigations, 1);
    operation = switchProject(169, () => navigations++); await Promise.resolve(); fail(Error('synthetic failure'));
    await operation; assert.equal(pending, false); assert.equal(alerts, 1);
    operation = switchProject(169, () => navigations++); await Promise.resolve(); canLeave = false;
    finish({ success: true }); await operation; assert.equal(pending, false); assert.equal(navigations, 1, 'New draft or consequential work must still protect the page'); canLeave = true;
    operation = switchProject(170, () => navigations++); await Promise.resolve(); win.location.href += '&tab=other';
    finish({ success: true }); await operation; assert.equal(pending, false); assert.equal(navigations, 1);
    operation = switchProject(171, () => navigations++); await Promise.resolve(); cleanup(); finish({ success: true }); await operation;
    assert.equal(navigations, 1); assert.equal(alerts, 1);
    assert.doesNotMatch(fs.readFileSync('components/dashboard/student-active-project-memory.tsx', 'utf8'), /data-research-pending/);
    for (const file of ['student-progress-widgets', 'student-research-tracker', 'student-research', 'student-group-workspace']) {
        const source = fs.readFileSync(`components/dashboard/${file}.tsx`, 'utf8');
        assert.doesNotMatch(source, /data-research-pending=\{switching\}/); assert.match(source, /aria-busy=\{switching\}/);
    }
});
