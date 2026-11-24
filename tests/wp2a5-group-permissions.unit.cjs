/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

test('A5.1 Adviser overview retains group information without an inline permission matrix', () => {
    const View = component('components/dashboard/adviser-groups.tsx');
    const html = renderToStaticMarkup(React.createElement(View, { groups: [{ id: 10, groupName: 'Synthetic group', strand: 'STEM', section: 'A', schoolYear: '2026', status: 'active', permissionMode: 'legacy', leaderName: null, members: [], projects: [] }] }));
    assert.ok(html.includes('Leader: Not appointed')); assert.ok(html.includes('Legacy'));
    assert.ok(html.includes('Members &amp; Permissions: Synthetic group')); assert.ok(!html.includes('<table'));
    assert.ok(html.includes('New Group')); assert.ok(html.includes('Search groups'));
});

test('A5.1 overview projection resolves only an eligible same-group leader without additional reads', async () => {
    const { getTableName } = require('drizzle-orm');
    const { PgDialect } = require('drizzle-orm/pg-core');
    const data = { research_groups: [{ id: 10, leaderMemberId: 2, permissionMode: 'legacy' }, { id: 11, leaderMemberId: 2, permissionMode: 'leader_managed' }],
        group_members: [{ id: 2, userId: 5, groupId: 10, firstName: 'Synthetic', lastName: 'Leader', eligible: true }], research_papers: [] };
    const projections = [];
    const db = { select(selection) {
        projections.push(selection); let table;
        const chain = { from(value) { table = getTableName(value); return chain; }, innerJoin() { return chain; }, where() { return chain; }, orderBy() { return chain; }, then(resolve) { return Promise.resolve(data[table]).then(resolve); } };
        return chain;
    } };
    const exports = {};
    const source = ts.transpileModule(fs.readFileSync('lib/repositories/adviser-groups.repository.ts','utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
    vm.runInNewContext(source, { exports, require(id) {
        if (id === 'server-only') return {};
        if (id === '@/lib/db') return { db };
        if (id === './research-supervision.repository') return { currentMainAdviserPredicate: () => require('drizzle-orm').sql`true` };
        if (id === '@/db/schema') return require('../db/schema/index.ts');
        if (id === '@/lib/auth/roles') return require('../lib/auth/roles.ts');
        return require(id);
    } });
    let groups = await exports.readAdviserGroups(20);
    assert.equal(projections.length, 3); assert.equal(groups[0].leaderName, 'Synthetic Leader'); assert.equal(groups[1].leaderName, null);
    assert.equal('eligible' in groups[0].members[0], false);
    const eligibility = new PgDialect().sqlToQuery(projections[1].eligible).sql;
    for (const field of ['is_active','role_id','email_verification_required','email_verified_at']) assert.ok(eligibility.includes(field));
    data.group_members[0].eligible = false; groups = await exports.readAdviserGroups(20); assert.equal(groups[0].leaderName, null);
});

function component(path, overrides = {}) {
    const source = ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    const exports = {};
    vm.runInNewContext(source, { exports, require(id) {
        if (id in overrides) return overrides[id];
        if (id === 'react' || id === 'react/jsx-runtime') return require(id);
        if (id === 'next/navigation') return { useRouter: () => ({ refresh() {}, replace() {} }) };
        if (id === 'next/link') return { default: ({ children, href }) => React.createElement('a', { href }, children) };
        if (id.endsWith('.css')) return { default: {} };
        if (id === '@/lib/student-research-view') return require('../lib/student-research-view.ts');
        if (id === '@/lib/workspace/task-board-view') return require('../lib/workspace/task-board-view.ts');
        if (id.includes('/actions/')) return {};
        return { default: () => null };
    } });
    return exports.default;
}

test('A5 submission UI distinguishes denied, vacancy, unavailable, lifecycle and permitted Legacy/delegate states', () => {
    const View = component('components/dashboard/student-research.tsx');
    const workspace = { groups: [{ id: 10 }], projects: [{ id: 100, groupId: 10, title: 'Synthetic project', status: 'Draft', abstract: 'Synthetic' }], submissions: [] };
    const render = capability => renderToStaticMarkup(React.createElement(View, { workspace, target: {}, capabilities: { 10: capability } }));
    assert.ok(render({ legacy: true, leaderPresent: false, canSubmit: false }).includes('>Submit PDF</button>'));
    assert.ok(render({ legacy: false, leaderPresent: true, canSubmit: true }).includes('>Submit PDF</button>'));
    const denied = render({ legacy: false, leaderPresent: true, canSubmit: false });
    assert.ok(!denied.includes('>Submit PDF</button>')); assert.ok(denied.includes('Submit PDFs permission is required'));
    assert.ok(render({ legacy: false, leaderPresent: false, canSubmit: false }).includes('Awaiting Group Leader'));
    assert.ok(render(null).includes('Submission permission could not be verified'));
    workspace.submissions.push({ id: 1, paperId: 100, version: 'v1', status: 'Submitted', submittedAt: '2026-11-24T00:00:00Z', feedback: [] });
    assert.ok(render({ legacy: true }).includes('latest version is marked Revision Required'));
    workspace.submissions[0].status = 'Revision Required';
    assert.ok(render({ legacy: true }).includes('>Submit PDF</button>'));
});

test('A5 task UI hides creation for ordinary assignees while retaining their status control', () => {
    const View = component('components/dashboard/student-task-board.tsx');
    const project = { id: 100, title: 'Synthetic project' };
    const board = { success: true, data: { canCreate: false, members: [], tasks: [{ id: 1, title: 'Synthetic task', status: 'To Do', dueDate: null,
        creator: { name: 'Synthetic creator', eligible: true }, assignee: { name: 'Synthetic assignee', eligible: true }, permissions: { edit: false, assign: false, status: true, delete: false, recovery: false } }] } };
    const render = () => renderToStaticMarkup(React.createElement(View, { project, projects: [project], invalidProject: false, board }));
    let html = render(); assert.ok(!html.includes('>New Task</button>')); assert.ok(html.includes('>Change status</button>')); assert.ok(!html.includes('>Edit</button>'));
    board.data.canCreate = true; board.data.tasks[0].permissions.edit = true;
    html = render(); assert.ok(html.includes('>New Task</button>')); assert.ok(html.includes('>Edit</button>'));
});

test('A5 actions forward untrusted inputs unchanged to authorized services and refresh affected surfaces', async () => {
    const calls = [], paths = [], exports = {};
    const service = new Proxy({}, { get: (_, operation) => async input => { calls.push({ operation, input }); return { success: false, kind: 'denied', message: 'Denied' }; } });
    const source = ts.transpileModule(fs.readFileSync('lib/actions/group-leadership.action.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
    vm.runInNewContext(source, { exports, require(id) {
        if (id === 'next/cache') return { revalidatePath: path => paths.push(path) };
        if (id === '@/lib/services/group-leadership.service') return service;
        throw new Error('Unexpected import');
    } });
    const input = { groupId: 10, memberId: 2, actorId: 99, permission: 'can_submit_pdfs', granted: true };
    for (const [action, operation] of [['appointGroupLeaderAction','appointGroupLeader'],['revokeGroupLeaderAction','revokeGroupLeader'],['delegateGroupPermissionAction','delegateGroupPermission'],['convertGroupPermissionsAction','convertGroupToLeaderManaged']]) {
        assert.equal((await exports[action](input)).success, false);
        assert.equal(calls.at(-1).operation, operation); assert.equal(calls.at(-1).input, input);
    }
    assert.equal(paths.length, 16); assert.ok(paths.every(path => path.startsWith('/dashboard/')));
    await exports.readGroupPermissionsAction(input); assert.equal(paths.length, 16);
});
