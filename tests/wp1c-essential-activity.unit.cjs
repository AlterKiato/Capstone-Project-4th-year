/* eslint-disable @typescript-eslint/no-require-imports */
// Actual services, workflow and Drizzle repositories; synthetic transactional driver/Storage only.
// No environment loading, database connection, credentials, migrations or external requests.
const assert = require('node:assert/strict');
const { test, beforeEach } = require('node:test');
const Module = require('node:module');
const { randomUUID } = require('node:crypto');
const { drizzle } = require('drizzle-orm/pg-proxy');
const schema = require('../db/schema/index.ts');
const activity = require('../lib/validations/admin-activity.ts');
let state, depth = 0, queue = Promise.resolve();
const now = '2026-11-23T01:00:00.000Z';
function matches(row, query, params) {
    const where = query.match(/ where ([\s\S]*?)(?: order by| limit| for | returning|$)/)?.[1] ?? '';
    for (const m of where.matchAll(/(?:"\w+"\.)?"(\w+)" (=|<>) \$(\d+)/g)) {
        const equal = row[m[1]] === params[Number(m[3]) - 1]; if (equal !== (m[2] === '=')) return false;
    }
    for (const m of where.matchAll(/(?:"\w+"\.)?"(\w+)" in \(([^)]+)\)/g)) {
        if (![...m[2].matchAll(/\$(\d+)/g)].some(p => row[m[1]] === params[Number(p[1]) - 1])) return false;
    }
    return true;
}
function projected(rows, query, method) {
    if (method === 'execute') return { rows };
    const fields = query.startsWith('select ') ? query.match(/^select ([\s\S]*?) from /)[1] : query.split(' returning ')[1];
    if (!fields) return { rows: [] };
    const columns = fields.split(',').map(field => field.match(/"(\w+)"\s*$/)?.[1]);
    assert.ok(columns.every(Boolean), 'Unexpected projection in focused driver double');
    return { rows: rows.map(row => columns.map(column => row[column] ?? null)) };
}
const db = drizzle(async (query, params, method) => {
    state.queries.push(query);
    if (/^set local |^select pg_advisory/.test(query)) return { rows: [] };
    if (query === 'select clock_timestamp() as now') return { rows: [{ now }] };
    if (query.startsWith('select ')) {
        const table = query.match(/ from "(\w+)"/)[1];
        return projected(state[table].filter(row => matches(row, query, params)), query, method);
    }
    if (query.startsWith('insert into ')) {
        const match = query.match(/^insert into "(\w+)"\s*\(([^)]+)\)\s*values \(([\s\S]*?)\)(?: returning| on conflict|$)/);
        assert.ok(match, 'Unexpected insert shape');
        const [, table, rawColumns, rawValues] = match;
        if (table === 'activity_logs' && state.failAudit) throw Error('Synthetic audit failure');
        const row = {}, columns = [...rawColumns.matchAll(/"(\w+)"/g)].map(m => m[1]), values = rawValues.split(',');
        columns.forEach((column, i) => { const parameter = values[i].trim().match(/^\$(\d+)/); if (parameter) row[column] = params[Number(parameter[1]) - 1]; });
        row.id ??= Math.max(0, ...state[table].map(r => r.id ?? 0)) + 1;
        row.created_at ??= now; row.updated_at ??= now; row.joined_at ??= now; row.submitted_at ??= now;
        if (table === 'users') { row.is_active ??= true; row.email_verification_required ??= false; }
        if (table === 'submissions') assert.ok(!state[table].some(r => r.paper_id === row.paper_id && r.version === row.version), 'Version uniqueness');
        if (table === 'users' && state[table].some(r => r.email === row.email)) throw Error('Synthetic unique email conflict');
        state[table].push(row); if (table === 'activity_logs') state.auditDepths.push(depth);
        return projected([row], query, method);
    }
    if (query.startsWith('update ')) {
        const table = query.match(/^update "(\w+)"/)[1], rows = state[table].filter(row => matches(row, query, params));
        const assignments = query.match(/ set ([\s\S]*?) where /)[1];
        if (table === 'submission_upload_intents' && state.failComplete && assignments.includes('"state"')) throw Error('Synthetic completion failure');
        for (const row of rows) for (const m of assignments.matchAll(/"(\w+)" = \$(\d+)/g)) row[m[1]] = params[Number(m[2]) - 1];
        return projected(rows, query, method);
    }
    if (query.startsWith('delete from ')) {
        const table = query.match(/^delete from "(\w+)"/)[1], rows = state[table].filter(row => matches(row, query, params));
        state[table] = state[table].filter(row => !rows.includes(row)); return projected(rows, query, method);
    }
    throw Error('Unexpected SQL in focused test');
}, { schema });
db.transaction = work => {
    const pending = queue.then(async () => {
        const before = structuredClone(state); depth++; let result;
        try { result = await work(db); } catch (error) { state = before; throw error; } finally { depth--; }
        if (state.loseCommit && state.activity_logs.length > before.activity_logs.length) {
            state.loseCommit = false; throw Error('Synthetic lost acknowledgement after commit');
        }
        return result;
    }); queue = pending.catch(() => {}); return pending;
};
const original = Module._load;
Module._load = function(id, ...args) {
    if (id === 'server-only') return {};
    if (id === '@/lib/db') return { db };
    if (id === '@/lib/auth/session') return { getSession: async () => state.actor ? { userId: state.actor, roleId: state.claimedRole, email: 'actor@example.invalid' } : null };
    if (id === '@/lib/auth/ai-authorization') return { getActiveAIAccount: async role => state.users.some(u => u.id === state.actor && u.role_id === role && u.is_active && state.claimedRole === role) ? state.actor : null };
    if (id === '@/lib/auth/main-adviser') return { getCurrentMainAdviser: async () => state.actor === 2 && state.claimedRole === 2 ? { userId: 2 } : null };
    if (id === '@/lib/auth/hash') return { hashPassword: async () => 'SYNTHETIC_HASH' };
    if (id === '@/lib/services/storage.service') return { createResearchDocumentSignedUrl: async () => { if (state.failSigning) throw Error('Synthetic Storage failure'); return 'https://storage.example.invalid/never-exposed'; } };
    if (id === '@/lib/repositories/revision.repository' || id === './revision.repository') return { freezeRevisionResponses: async () => {} };
    return original.call(this, id, ...args);
};
const uploads = require('../lib/repositories/submission-upload.repository.ts');
const { createSubmissionUploadWorkflow } = require('../lib/uploads/submission-upload-workflow.ts');
const publications = require('../lib/services/repository-publication.service.ts');
const members = require('../lib/services/group-member.services.ts');
const accounts = require('../lib/services/user.service.ts');
beforeEach(() => {
    state = { actor: 1, claimedRole: 1, failAudit: false, failSigning: false, failComplete: false, queries: [], auditDepths: [],
        users: [1, 2, 3, 4].map(id => ({ id, role_id: id === 4 ? 2 : id, is_active: true, first_name: 'Synthetic', last_name: 'Account',
            email: `synthetic${id}@example.invalid`, password: 'SYNTHETIC_HASH', email_verification_required: false, email_verified_at: null, created_at: now, updated_at: now })),
        main_adviser_designation: [{ id: 1, main_adviser_id: 2 }],
        research_groups: [{ id: 10, status: 'active', adviser_id: 2, group_name: 'Synthetic' }, { id: 11, status: 'active', adviser_id: 2 }],
        research_papers: [{ id: 20, group_id: 10, title: 'Synthetic', status: 'Approved' }],
        submissions: [], repositories: [], group_members: [], submission_upload_intents: [], activity_logs: [],
    };
});
function actor(id) { state.actor = id; state.claimedRole = state.users.find(u => u.id === id)?.role_id; }
function submission(id = 1, version = 'v1', status = 'Approved') { return { id, paper_id: 20, submitted_by: 3, version, status, file_url: `research/20/${version}/synthetic.pdf`, submitted_at: now }; }
function upload() {
    actor(3); state.group_members = [{ id: 1, group_id: 10, user_id: 3, joined_at: now }];
    const id = randomUUID();
    state.submission_upload_intents.push({ id, student_id: 3, paper_id: 20, request_key: randomUUID(), staging_path: `staging/submissions/${id}/upload.pdf`,
        file_name: 'Synthetic.pdf', declared_size: 15, remarks: null, created_at: now, expires_at: '2026-11-23T02:00:00.000Z',
        capability_expires_at: null, state: 'pending', submission_id: null, final_path: null, content_sha256: null });
    const workflow = createSubmissionUploadWorkflow({ repository: uploads.createSubmissionUploadRepository(db), actor: async () => state.actor,
        storage: { read: async () => { if (state.failSigning) throw Error('Synthetic failed PDF'); return new Uint8Array(Buffer.from('%PDF-1.7\nfixture')); }, writeOrReconcile: async () => {} },
        recipient: async () => null, notify: async () => { throw Error('No notification expected'); } });
    return { id, workflow };
}
function assertEvents(expected) {
    assert.deepEqual(state.activity_logs.map(r => [r.user_id, r.action, r.description]), expected);
    for (const row of state.activity_logs) {
        assert.equal(activity.safeActivityDescription(row.action, row.description), row.description);
        assert.notEqual(activity.activityCategory(row.action), 'other');
        assert.doesNotMatch(row.description, /Synthetic|@|password|token|https?:|research\//i);
    }
}

test('actual upload finalization logs one Student event per committed version, including concurrent/idempotent retry', async () => {
    const first = upload();
    const results = await Promise.all([first.workflow.finalize(first.id), first.workflow.finalize(first.id)]);
    assert.ok(results.every(r => r.success)); assert.equal(state.submissions.length, 1);
    assertEvents([[3, 'Research Submission Created', 'Paper 20; submission 1; version v1.']]);
    state.submissions[0].status = 'Revision Required'; const second = upload();
    assert.equal((await second.workflow.finalize(second.id)).success, true);
    assertEvents([[3, 'Research Submission Created', 'Paper 20; submission 1; version v1.'], [3, 'Research Submission Created', 'Paper 20; submission 2; version v2.']]);
    assert.ok(state.auditDepths.every(d => d === 1));
});
test('failed/expired/unauthorized uploads and late completion/audit failure leave no successful submission or event', async () => {
    for (const mode of ['unauthorized', 'expired', 'storage', 'audit', 'completion']) {
        const row = upload();
        if (mode === 'unauthorized') state.users.find(u => u.id === 3).is_active = false;
        if (mode === 'expired') state.submission_upload_intents.at(-1).expires_at = '2026-11-22T00:00:00.000Z';
        state.failSigning = mode === 'storage'; state.failAudit = mode === 'audit'; state.failComplete = mode === 'completion';
        assert.equal((await row.workflow.finalize(row.id)).success, false, mode);
        assert.equal(state.activity_logs.length, 0); assert.equal(state.submissions.length, 0);
        state.users.find(u => u.id === 3).is_active = true; state.failSigning = false; state.failAudit = false; state.failComplete = false;
    }
});
test('a lost upload commit acknowledgement reconciles its durable event without creating another one', async () => {
    const row = upload(); state.loseCommit = true;
    assert.equal((await row.workflow.finalize(row.id)).success, true);
    assert.equal((await row.workflow.finalize(row.id)).success, true);
    assert.equal(state.submissions.length, 1);
    assertEvents([[3, 'Research Submission Created', 'Paper 20; submission 1; version v1.']]);
});
test('publication publish/unpublish/republish events share the actual transaction and same-state retries do not log', async () => {
    state.submissions = [submission()];
    assert.equal((await publications.publishResearch(20, 1)).success, true);
    assert.equal((await publications.publishResearch(20, 1)).success, false);
    assert.equal((await publications.changeResearchPublication(1, false, 1)).success, true);
    assert.equal((await publications.changeResearchPublication(1, false, 1)).success, false);
    assert.equal((await publications.publishResearch(20, 1)).success, true);
    assertEvents([[1, 'Research Repository Published', 'Paper 20; repository 1.'], [1, 'Research Repository Unpublished', 'Paper 20; repository 1.'], [1, 'Research Repository Published', 'Paper 20; repository 1.']]);
    assert.ok(state.auditDepths.every(d => d === 1));
});
test('ineligible/unauthorized publication and audit rollback preserve repository state with no success record', async () => {
    state.submissions = [submission()];
    state.research_papers[0].status = 'Submitted'; assert.equal((await publications.publishResearch(20, 1)).success, false);
    state.research_papers[0].status = 'Approved'; assert.equal((await publications.publishResearch(20, 2)).success, false);
    state.failSigning = true; assert.equal((await publications.publishResearch(20, 1)).success, false); state.failSigning = false;
    state.failAudit = true; assert.equal((await publications.publishResearch(20, 1)).success, false);
    assert.equal(state.repositories.length, 0); assert.equal(state.activity_logs.length, 0);
    state.failAudit = false; await publications.publishResearch(20, 1); state.failAudit = true;
    assert.equal((await publications.changeResearchPublication(1, false, 1)).success, false);
    assert.equal(state.repositories[0].is_published, true); assert.equal(state.activity_logs.length, 1);
});
test('Main-only membership additions/removals audit actual rows once; Co/duplicates/active-group conflicts do not log', async () => {
    actor(4); assert.equal((await members.addGroupMember(10, 3)).success, false);
    actor(2); assert.equal((await members.addGroupMember(10, 3)).success, true);
    assert.equal((await members.addGroupMember(10, 3)).success, false);
    assert.equal((await members.addGroupMember(11, 3)).success, false);
    assert.equal((await members.removeGroupMember(10, 3)).success, true);
    assert.equal((await members.removeGroupMember(10, 3)).success, false);
    assertEvents([[2, 'Research Group Member Added', 'Group 10; member 1; user 3.'], [2, 'Research Group Member Removed', 'Group 10; member 1; user 3.']]);
    assert.ok(state.auditDepths.every(d => d === 1));
    state.main_adviser_designation[0].main_adviser_id = 4;
    assert.equal((await members.addGroupMember(10, 3)).success, false); assert.equal(state.activity_logs.length, 2);
});
test('membership audit failure rolls back addition and removal', async () => {
    actor(2); state.failAudit = true; await assert.rejects(members.addGroupMember(10, 3));
    assert.equal(state.group_members.length, 0); assert.equal(state.activity_logs.length, 0);
    state.failAudit = false; await members.addGroupMember(10, 3); state.failAudit = true;
    await assert.rejects(members.removeGroupMember(10, 3)); assert.equal(state.group_members.length, 1); assert.equal(state.activity_logs.length, 1);
});
test('Admin-managed creation logs numeric target/role atomically, with failed/duplicate/unauthorized creation excluded', async () => {
    const input = { firstName: 'Synthetic', lastName: 'New', email: 'new@example.invalid', password: 'Synthetic-pass-123!', confirmPassword: 'Synthetic-pass-123!', roleId: 2 };
    assert.equal((await accounts.createManagedAccount(input)).success, true);
    assertEvents([[1, 'User Account Created', 'User 5; role 2.']]); assert.equal(state.auditDepths[0], 1);
    assert.equal((await accounts.createManagedAccount(input)).success, false); assert.equal(state.activity_logs.length, 1);
    state.failAudit = true; assert.equal((await accounts.createManagedAccount({ ...input, email: 'rollback@example.invalid' })).success, false);
    assert.equal(state.users.length, 5); assert.equal(state.activity_logs.length, 1);
    actor(2); assert.equal((await accounts.createManagedAccount({ ...input, email: 'denied@example.invalid' })).success, false);
    assert.equal(state.users.length, 5);
});
test('status/role no-ops produce no write/event; genuine changes retain correct Admin actor and best-effort logging', async () => {
    assert.equal((await accounts.setUserStatus(3, true)).success, true);
    assert.equal((await accounts.changeUserRole(3, 3)).success, true);
    assert.ok(!state.queries.some(q => q.startsWith('update "users"'))); assert.equal(state.activity_logs.length, 0);
    assert.equal((await accounts.setUserStatus(3, false)).success, true);
    assert.equal((await accounts.setUserStatus(3, false)).success, true);
    assert.equal((await accounts.changeUserRole(3, 4)).success, true);
    assertEvents([[1, 'User Deactivated', 'User 3; active set to false.'], [1, 'User Role Changed', 'User 3; role set to 4.']]);
    assert.ok(state.auditDepths.every(d => d === 0));
    state.failAudit = true; const result = await accounts.setUserStatus(3, true);
    assert.equal(result.success, true); assert.match(result.message, /recording was unavailable/);
    assert.equal(state.users.find(u => u.id === 3).is_active, true); assert.equal(state.activity_logs.length, 2);
    assert.equal((await accounts.setUserStatus(2, false)).success, false); // Main designation protection retained
    actor(2); assert.equal((await accounts.changeUserRole(3, 2)).success, false);
});
test('WP1-B category/description compatibility remains strict, unknown events and pagination contract preserved', () => {
    assert.equal(activity.activityCategory('Legacy unknown event'), 'other');
    assert.equal(activity.ACTIVITY_PAGE_SIZE, 20); assert.equal(activity.ACTIVITY_MAX_PAGE, 1000);
    for (const category of ['submissions', 'repository', 'groups', 'users']) assert.ok(activity.adminActivityQuerySchema.safeParse({ category }).success);
    assert.equal(activity.safeActivityDescription('User Account Created', 'User 5; role 2. password=private'), null);
    assert.equal(activity.safeActivityDescription('Research Submission Created', 'Paper 20; submission 1; version v1.\nprivate'), null);
    assert.equal(activity.safeActivityDescription('Legacy unknown event', 'Paper 20; submission 1; version v1.'), null);
    const examples = [
        ['Research Submission Created', 'Paper 20; submission 1; version v1.', 'submissions', 'Version 1 of research paper #20 was submitted (submission #1).'],
        ['Research Repository Published', 'Paper 20; repository 1.', 'repository', 'Research paper #20 was published in the repository (entry #1).'],
        ['Research Repository Unpublished', 'Paper 20; repository 1.', 'repository', 'Research paper #20 was unpublished from the repository (entry #1).'],
        ['Research Group Member Added', 'Group 10; member 1; user 3.', 'groups', 'User #3 was added to research group #10 (membership #1).'],
        ['Research Group Member Removed', 'Group 10; member 1; user 3.', 'groups', 'User #3 was removed from research group #10 (membership #1).'],
        ['User Account Created', 'User 5; role 2.', 'users', 'User account #5 was created with the Adviser role (role ID 2).'],
        ['User Activated', 'User 3; active set to true.', 'users', 'User account #3 was activated.'],
        ['User Deactivated', 'User 3; active set to false.', 'users', 'User account #3 was deactivated.'],
        ['User Role Changed', 'User 3; role set to 4.', 'users', 'User account #3 was assigned the Panel role (role ID 4).'],
    ];
    for (const [action, description, , expected] of examples) assert.equal(activity.formatActivityDescription(action, description), expected);
    for (const [roleId, role] of [[1, 'Admin'], [2, 'Adviser'], [3, 'Student'], [4, 'Panel']]) {
        assert.equal(activity.formatActivityDescription('User Account Created', `User 5; role ${roleId}.`), `User account #5 was created with the ${role} role (role ID ${roleId}).`);
    }
    for (const [action, description] of [
        ['Legacy unknown event', 'User 5; role 2.'],
        ['User Account Created', 'User 5; role 2. password=private'],
        ['User Account Created', 'User 5; role 9.'],
        ['User Activated', 'User 5; active set to false.'],
        ['Research Submission Created', 'Paper 20; submission 1; version v1.\nprivate'],
        ['Research Group Member Added', 'Group 10; member 1; user private@example.invalid.'],
        ['User Account Created', null], ['User Account Created', 5], ['User Account Created', '9'.repeat(401)],
    ]) assert.equal(activity.formatActivityDescription(action, description), null);
    const historical = 'Submission v1 for research paper 20 was approved.';
    assert.equal(activity.formatActivityDescription('Research Submission Approved', historical), historical);
    assert.equal(activity.activityHistoryHref({ page: 2, q: 'Synthetic', category: 'groups' }, 3), '/dashboard/admin/activity-logs?page=3&q=Synthetic&category=groups');
    const previousCss = require.extensions['.css']; require.extensions['.css'] = module => { module.exports = {}; };
    try {
        const React = require('react'), { renderToStaticMarkup } = require('react-dom/server');
        const View = require('../components/dashboard/admin-activity-logs.tsx').default;
        const records = examples.map(([action, description, category], index) => {
            assert.equal(activity.activityCategory(action), category); assert.equal(activity.safeActivityDescription(action, description), description);
            return { id: index + 1, actorId: 1, actorName: 'Synthetic', action, description, category, recordedAt: now };
        });
        const html = renderToStaticMarkup(React.createElement(View, { result: { success: true, query: activity.DEFAULT_ACTIVITY_QUERY,
            records, total: records.length, hasPrevious: false, hasNext: false } }));
        for (const [action, description, , expected] of examples) {
            assert.ok(html.includes(action)); assert.ok(html.includes(expected)); assert.ok(!html.includes(description));
        }
        assert.ok(html.includes('Synthetic')); assert.ok(html.includes('User ID 1'));
        const unsafe = renderToStaticMarkup(React.createElement(View, { result: { success: true, query: activity.DEFAULT_ACTIVITY_QUERY,
            records: [{ ...records[0], description: 'private@example.invalid password=private' }], total: 1, hasPrevious: false, hasNext: false } }));
        assert.ok(unsafe.includes('Description unavailable.')); assert.ok(!unsafe.includes('private@example.invalid'));
    } finally { if (previousCss) require.extensions['.css'] = previousCss; else delete require.extensions['.css']; }
});
