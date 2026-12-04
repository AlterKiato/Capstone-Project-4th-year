/* eslint-disable @typescript-eslint/no-require-imports */
// REV-A offline evidence: real services and generated Drizzle SQL over bounded transactional doubles.
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), ts = require('typescript');
const { drizzle } = require('drizzle-orm/pg-proxy');
const schema = require('../db/schema/index.ts');
const policy = require('../lib/revision-workflow.ts');
function load(file, mocks = {}, globals = {}) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { fileName: file, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText,
        { exports, Date, JSON, console, Event, ...globals, require(id) { if (id === 'server-only') return {}; if (Object.hasOwn(mocks, id)) return mocks[id];
            if (/lib\/db|dotenv|^postgres$/.test(id)) throw Error('Live adapter forbidden');
            if (id.startsWith('.')) return load(path.resolve(path.dirname(file), id) + '.ts');
            return require(id.startsWith('@/') ? path.resolve(id.slice(2)) : id); } });
    return exports;
}
const clock = '2026-12-03T04:00:00.000Z';
function fixture() {
    const state = { actor: { userId: 3, roleId: 3 }, failAudit: false, queries: [],
        users: [1, 3, 4].map(id => ({ id, role_id: id === 1 ? 2 : 3, is_active: true, email_verification_required: false, email_verified_at: null, first_name: `Person${id}`, last_name: 'Synthetic' })),
        research_groups: [{ id: 10, status: 'active', permission_mode: 'legacy', leader_member_id: null }],
        research_papers: [{ id: 1, group_id: 10, title: 'Synthetic paper' }],
        group_members: [3, 4].map(id => ({ id: id + 10, user_id: id, group_id: 10, can_submit_pdfs: false })),
        submissions: [{ id: 7, paper_id: 1, version: 'v1', status: 'Revision Required', submitted_by: 3, file_url: 'old.pdf' }],
        feedbacks: [{ id: 20, submission_id: 7, decision: 'Revision Required', created_at: '2026-12-03 04:00:00' }],
        revision_items: [{ id: 11, feedback_id: 20, correction: 'Clarify methodology', reference: 'Page 3', position: 0, created_at: clock }],
        revision_responses: [3, 4].map((id, index) => ({ id: index + 1, item_id: 11, student_id: id, action_taken: `Legacy ${id}`, revision: 2, frozen_by_submission_id: null, updated_at: clock })),
        revision_group_responses: [], submission_upload_intents: [], activity_logs: [], task_notes: [{ id: 1, paper_id: 1, task_id: null, title: 'Synthetic note', content: 'Internal note', created_by: 3,
            created_at: clock, updated_at: clock, version: 1, deleted_at: null, revision_submission_id: null, revision_item_id: null }], group_tasks: [] };
    const tableNames = Object.keys(state).filter(key => Array.isArray(state[key]) && key !== 'queries');
    function project(query, rows) {
        const selection = query.startsWith('select') ? query.slice(0, query.indexOf(' from ')) : query.slice(query.indexOf(' returning ') + 11);
        return [...selection.matchAll(/"([a-z_]+)"(?:\."([a-z_]+)")?/g)].map(([, table, column]) => column ? rows[table]?.[column] ?? null : rows.default?.[table] ?? null);
    }
    function inserted(query, params, table) {
        const columns = [...query.slice(query.indexOf('(') + 1, query.indexOf(')')).matchAll(/"([a-z_]+)"/g)].map(m => m[1]);
        const values = query.slice(query.indexOf(' values (') + 9).split(')')[0].split(',').map(v => v.trim());
        const row = { id: Math.max(0, ...state[table].map(row => row.id)) + 1, revision: 1, created_at: clock, updated_at: clock, frozen_by_submission_id: null };
        columns.forEach((column, index) => { const match = /^\$(\d+)/.exec(values[index]); if (match) row[column] = params[Number(match[1]) - 1]; });
        state[table].push(row); return row;
    }
    const db = drizzle(async (query, params) => {
        state.queries.push({ query, params });
        if (query.startsWith('insert')) {
            const table = /insert into "([a-z_]+)"/.exec(query)[1];
            if (table === 'activity_logs' && state.failAudit) throw Error('SYNTHETIC_AUDIT_FAILURE');
            const row = inserted(query, params, table); return { rows: query.includes(' returning ') ? [project(query, { default: row })] : [] };
        }
        if (query.startsWith('update')) {
            const table = /update "([a-z_]+)"/.exec(query)[1], body = query.slice(query.indexOf(' set ') + 5, query.indexOf(' where '));
            const rows = state[table].filter(row => table === 'research_papers' ? row.id === params.at(-1) : table !== 'task_notes' || row.created_by === params[params.length - 2] && row.version === params[params.length - 1]);
            for (const row of rows) {
                for (const [, column, parameter] of body.matchAll(/"([a-z_]+)" = \$(\d+)/g)) row[column] = params[Number(parameter) - 1];
                if (body.includes('"updated_at"') && body.includes('clock_timestamp')) row.updated_at = clock;
                if (body.includes('"archived_at" = clock_timestamp()')) row.archived_at = clock;
                if (body.includes('"archived_at" = null')) row.archived_at = null;
                if (table === 'task_notes') row.version++;
            }
            return { rows: query.includes(' returning ') ? rows.map(row => project(query, { default: row })) : [] };
        }
        const table = / from "([a-z_]+)"/.exec(query)?.[1];
        if (!table) return { rows: [] };
        let rows = state[table] ?? [];
        if (table === 'users') rows = rows.filter(row => params.includes(row.id));
        if (table === 'research_papers') rows = rows.filter(row => row.id === params[0]);
        if (table === 'research_groups') rows = rows.filter(row => row.id === params[0]);
        if (table === 'group_members') rows = query.includes('"group_members"."id" =') || /where "id" =/.test(query)
            ? rows.filter(row => row.id === params[0] && row.group_id === params[1]) : rows.filter(row => row.group_id === params[0] && params.slice(1).includes(row.user_id));
        if (table === 'submissions') rows = rows.filter(row => row.paper_id === params[0]);
        if (table === 'feedbacks') rows = rows.filter(row => row.submission_id === params[0]);
        if (table === 'revision_items' && !query.includes('inner join')) rows = rows.filter(row => row.feedback_id === params[0]);
        if (table === 'revision_group_responses') rows = rows.filter(row => params.includes(row.item_id));
        if (table === 'revision_responses') rows = rows.filter(row => params.includes(row.item_id) && (!query.includes('"student_id" =') || row.student_id === params.at(-1)));
        if (table === 'task_notes') rows = rows.filter(row => /"id" =/.test(query) || /"task_notes"\."id" =/.test(query) ? row.id === params[0] : row.paper_id === params[0]);
        return { rows: rows.map(row => {
            const joined = { default: row, [table]: row };
            if (table === 'revision_items') { const feedback = state.feedbacks.find(f => f.id === row.feedback_id); joined.feedbacks = feedback; joined.submissions = state.submissions.find(s => s.id === feedback.submission_id); }
            if (table === 'revision_responses') joined.users = state.users.find(user => user.id === row.student_id);
            return project(query, joined);
        }) };
    }, { schema });
    db.transaction = async work => {
        const snapshot = Object.fromEntries(tableNames.map(table => [table, structuredClone(state[table])]));
        try { return await work(Object.create(db)); } catch (error) { Object.assign(state, snapshot); throw error; }
    };
    const revisions = load('lib/repositories/revision.repository.ts', { './research-supervision.repository': { lockCurrentMainAdviser: async (_tx, id) => id === 1 && state.users[0].is_active } });
    const repository = revisions.createRevisionRepository(db);
    const service = load('lib/services/revision.service.ts', { '@/lib/db': { db }, '@/lib/auth/current-account': { getCurrentAccount: async () => state.actor },
        '@/lib/repositories/revision.repository': { createRevisionRepository: () => repository } }).createRevisionService(repository, async () => state.actor);
    const upload = load('lib/repositories/submission-upload.repository.ts', { './revision.repository': revisions }).createSubmissionUploadRepository(db);
    const legacy = load('lib/repositories/submission.repository.ts', { '@/lib/db': { db }, './revision.repository': revisions, './research-supervision.repository': {} });
    const notesRepository = load('lib/repositories/collaborative-workspace.repository.ts').createCollaborativeWorkspaceRepository(db);
    const notes = load('lib/services/collaborative-workspace.service.ts').createCollaborativeWorkspaceService({ repository: notesRepository, session: async () => state.actor });
    const save = (text, revision = 0) => service.respond({ paperId: 1, itemId: 11, expectedRevision: revision, actionTaken: text });
    const expected = async () => policy.revisionPrecondition((await service.read({ paperId: 1 })).data.gate);
    const submit = (revision, old = false) => { const latest = policy.latestRevisionSubmission(state.submissions); const version = latest ? `v${Number(latest.version.slice(1)) + 1}` : 'v1'; return old ? legacy.createSubmission({ paperId: 1, submittedBy: 3, version, fileUrl: 'new.pdf', status: 'Submitted' }, db, revision)
        : upload.locked(3, 1, tx => tx.submit({ paperId: 1, studentId: 3, finalPath: 'new.pdf', remarks: null }, version, revision)); };
    return { state, db, repository, service, notes, save, expected, submit };
}

test('REV-C Student saved response freezes into the exact Main Adviser review with history and authority preserved', async () => {
    const { adviserRevisionRows } = require('../lib/adviser-revision-view.ts');
    const f = fixture(), corrections = JSON.stringify(f.state.revision_items);
    await f.save('Explain the revised sampling method');
    const manuscript = await f.submit(await f.expected());
    f.state.actor = { userId: 1, roleId: 2 };
    const result = await f.service.read({ paperId: 1 });
    const rows = adviserRevisionRows(result.data, manuscript.id, 'submitted');
    assert.equal(rows.length, 1); assert.equal(rows[0].cycle.version, 'v1');
    assert.equal(rows[0].item.officialResponse.actionTaken, 'Explain the revised sampling method');
    assert.equal(rows[0].item.officialResponse.frozenBySubmissionId, manuscript.id);
    assert.equal(rows[0].item.officialResponse.creatorName, 'Person3 Synthetic');
    assert.equal(rows[0].item.responses.length, 2);
    assert(rows[0].item.responses.every(row => row.frozenBySubmissionId === manuscript.id));
    assert.equal(adviserRevisionRows(result.data, manuscript.id + 1, 'submitted').length, 0);
    assert.equal(JSON.stringify(f.state.revision_items), corrections);
    assert.equal((await f.service.respond({ paperId: 1, itemId: 11, expectedRevision: 1, actionTaken: 'Main overwrite' })).success, false);
    assert.equal((await f.service.read({ paperId: 999 })).success, false);
    for (const actor of [{ userId: 4, roleId: 2 }, { userId: 1, roleId: 1 }, { userId: 1, roleId: 4 }]) {
        f.state.actor = actor; assert.equal((await f.service.read({ paperId: 1 })).success, false);
    }
    f.state.actor = { userId: 1, roleId: 2 }; f.state.users[0].is_active = false;
    assert.equal((await f.service.read({ paperId: 1 })).success, false);
});

function archiveFixture() {
    const f = fixture();
    f.state.research_groups[0].permission_mode = 'leader_managed'; f.state.research_groups[0].leader_member_id = 13;
    f.state.research_papers[0].status = 'Draft'; f.state.research_papers[0].archived_at = null;
    f.state.research_papers.push({ id: 2, group_id: 10, title: 'Second group project', status: 'Approved', archived_at: null });
    const main = { lockCurrentMainAdviser: async (_tx, id) => id === 1 && f.state.users[0].is_active };
    const repository = load('lib/repositories/project-archive.repository.ts', { './research-supervision.repository': main }).createProjectArchiveRepository(f.db);
    f.notifications = [];
    const service = load('lib/services/project-archive.service.ts', { '@/lib/db': { db: f.db }, '@/lib/auth/current-account': { getCurrentAccount: async () => f.state.actor },
        '@/lib/services/notification.service': { sendNotification() { throw Error('Use test delivery'); } }, '@/lib/auth/main-adviser': {},
        '@/lib/repositories/project-archive.repository': { createProjectArchiveRepository: () => repository } }).createProjectArchiveService(repository, async () => f.state.actor, async paperId => { f.notifications.push(paperId); return true; });
    f.archiveService = service;
    f.changeArchive = (archive, paperId = 1) => service({ paperId, archive, expectedArchived: Boolean(f.state.research_papers.find(p => p.id === paperId)?.archived_at),
        expectedStatus: f.state.research_papers.find(p => p.id === paperId)?.status ?? 'Draft', ...(archive ? { confirmation: 'ARCHIVE', reason: 'Completed capstone project' } : {}) });
    return f;
}

test('protected archive validates exact confirmation and bounded trimmed reason before any write', async () => {
    const f = archiveFixture(), base = { paperId: 1, archive: true, expectedArchived: false, expectedStatus: 'Draft' };
    for (const extra of [{}, { confirmation: 'archive', reason: 'Reason' }, { confirmation: 'ARCHIVE', reason: '  \n ' },
        { confirmation: 'ARCHIVE', reason: 'x'.repeat(501) }, { confirmation: ' ARCHIVE ', reason: 'Reason' }]) {
        assert.equal((await f.archiveService({ ...base, ...extra })).success, false);
    }
    assert.equal(f.state.activity_logs.length, 0); assert.equal(f.state.research_papers[0].archived_at, null); assert.deepEqual(f.notifications, []);
    assert.equal((await f.archiveService({ ...base, confirmation: 'ARCHIVE', reason: '  Reason with "quotes"\nand a second line  ' })).success, true);
    assert(f.state.activity_logs[0].description.endsWith('Archive reason: ' + JSON.stringify('Reason with "quotes"\nand a second line')));
    assert.equal((await f.changeArchive(false)).success, true, 'Restore needs neither ARCHIVE nor an archive reason');
});

test('protected archive delivers only after commit, deduplicates current audience, and isolates delivery failures', async () => {
    const events = [], sent = []; let outcome = 'saved', fail = false;
    const repository = { async change() { events.push('commit'); return outcome; }, async archiveAudience(id) { events.push('audience'); assert.equal(id, 1); return { title: 'Synthetic paper', studentIds: [3, 4, 3] }; } };
    const service = load('lib/services/project-archive.service.ts', {
        '@/lib/db': {}, '@/lib/auth/current-account': { getCurrentAccount: async () => ({ userId: 3, roleId: 3 }) },
        '@/lib/repositories/project-archive.repository': { createProjectArchiveRepository: () => repository },
        '@/lib/auth/main-adviser': { getMainAdviserNotificationRecipient: async () => 1 },
        '@/lib/services/notification.service': { sendNotification: async (id, title, message) => { assert.equal(events[0], 'commit'); sent.push({ id, title, message }); if (fail && id === 3) throw Error('Delivery error'); return { success: !(fail && id === 4) }; } },
    }).createProjectArchiveService(repository);
    const input = { paperId: 1, archive: true, expectedArchived: false, expectedStatus: 'Draft', confirmation: 'ARCHIVE', reason: 'Private audit reason' };
    assert.equal((await service(input)).success, true); assert.deepEqual(sent.map(row => row.id).sort(), [1, 3, 4]);
    assert(sent.every(row => row.title === 'Research Project Archived' && !row.message.includes('Private audit reason')));
    sent.length = 0; fail = true; const result = await service(input); assert.equal(result.success, true); assert.equal(result.notificationWarning, true); assert.equal(result.uncertain, undefined); assert.equal(sent.length, 3);
    for (const state of ['denied', 'stale', 'unchanged']) { outcome = state; sent.length = 0; await service(input); assert.equal(sent.length, 0); }
    outcome = 'saved'; sent.length = 0; assert.equal((await service({ paperId: 1, archive: false, expectedArchived: true, expectedStatus: 'Draft' })).success, true); assert.equal(sent.length, 0);
    const { notificationTarget } = require('../lib/constants/notification.ts');
    assert.equal(notificationTarget({ title: 'Research Project Archived' }, 3).href, '/dashboard/student/workspace?tab=projects');
    assert.equal(notificationTarget({ title: 'Research Project Archived' }, 1), null);
});

test('protected archive audience SQL restricts current active Student membership to the archived project group', async () => {
    const queries = [];
    const database = drizzle(async (query, params) => { queries.push({ query, params }); return { rows: query.includes('from "research_papers"') ? [[10, 'Synthetic paper']] : [[3], [3], [4]] }; }, { schema });
    const repository = load('lib/repositories/project-archive.repository.ts', { './research-supervision.repository': {} }).createProjectArchiveRepository(database);
    const audience = await repository.archiveAudience(1);
    assert.deepEqual(Array.from(audience.studentIds), [3, 4]);
    assert.match(queries[0].query, /"research_papers"\."archived_at" is not null/); assert.match(queries[0].query, /"research_groups"\."status" =/); assert(queries[0].params.includes('active'));
    assert.match(queries[1].query, /"group_members"\."group_id" =/); assert.match(queries[1].query, /"users"\."is_active" =/); assert.match(queries[1].query, /"users"\."role_id" =/); assert(queries[1].params.includes(10)); assert(queries[1].params.includes(3));
});

test('project archive is group-shared, leader-only, preserves history and keeps account selections independent', async () => {
    const f = archiveFixture(), before = JSON.stringify([f.state.submissions, f.state.feedbacks, f.state.revision_items, f.state.revision_responses, f.state.task_notes]);
    f.state.actor.userId = 4; f.state.group_members[1].can_submit_pdfs = true; f.state.group_members[1].can_manage_tasks = true;
    assert.equal((await f.changeArchive(true)).success, false, 'Ordinary delegates cannot archive');
    f.state.actor.userId = 3; assert.equal((await f.changeArchive(true, 999)).success, false);
    f.state.research_papers.push({ id: 99, group_id: 99, title: 'Foreign project', status: 'Draft', archived_at: null });
    f.state.research_groups.push({ id: 99, status: 'active', permission_mode: 'leader_managed', leader_member_id: 99 });
    f.state.group_members.push({ id: 99, group_id: 99, user_id: 4 });
    assert.equal((await f.changeArchive(true, 99)).success, false, 'An existing foreign-group project cannot be archived');
    f.state.research_papers.pop();
    assert.equal((await f.changeArchive(true)).success, true);
    assert.equal(f.state.research_papers[0].status, 'Draft'); assert.equal(f.state.research_papers[1].archived_at, null);
    const directory = f.state.research_papers.map(p => ({ id: p.id, archivedAt: p.archived_at }));
    const { activeProjects } = require('../lib/project-archive.ts'), { activeProjectTarget } = require('../lib/student-active-project.ts');
    assert.deepEqual(activeProjects(directory).map(p => p.id), [2]);
    assert.equal(activeProjectTarget(3, directory, undefined, '3:1'), '2');
    assert.equal(activeProjectTarget(4, directory, undefined, '4:2'), '2');
    assert.equal(activeProjectTarget(4, directory, '1', '4:2'), '1', 'Authorized history links retain explicit context');
    assert.equal(JSON.stringify([f.state.submissions, f.state.feedbacks, f.state.revision_items, f.state.revision_responses, f.state.task_notes]), before);
    assert.equal(f.state.activity_logs.at(-1).action, 'Research Project Archived');
    assert.equal(f.state.activity_logs.at(-1).user_id, 3);
    assert.match(f.state.activity_logs.at(-1).description, /Paper 1; group 10;.*Archive reason: "Completed capstone project"/);
    assert.deepEqual(f.notifications, [1]);
    f.state.actor = { userId: 1, roleId: 2 }; assert.equal((await f.changeArchive(false)).success, true);
    assert.equal(f.state.research_papers[0].archived_at, null);
    assert.equal((await f.changeArchive(true)).success, false, 'Main restoration does not grant new archive authority');
});

test('project archive eligibility, current leadership, stale state and audit rollback fail safely', async () => {
    const f = archiveFixture();
    const guarded = load('lib/repositories/project-archive.repository.ts', { './research-supervision.repository': { lockCurrentMainAdviser: async () => false } }).createProjectArchiveRepository(f.db);
    assert.equal(await guarded.change(3, 3, { paperId: 1, archive: true, expectedArchived: true, expectedStatus: 'Draft' }), 'stale');
    f.state.submission_upload_intents.push({ id: 'pending', paper_id: 1, state: 'pending', expires_at: '2099-01-01' });
    assert.equal((await f.changeArchive(true)).success, false); f.state.submission_upload_intents = [];
    for (const status of ['In Review', 'Revision Required']) { f.state.research_papers[0].status = status; assert.equal((await f.changeArchive(true)).success, false); }
    f.state.research_papers[0].status = 'Approved'; assert.equal((await f.changeArchive(true)).success, true);
    f.state.research_groups[0].leader_member_id = 14; assert.equal((await f.changeArchive(false)).success, false, 'Old leader loses authority');
    f.state.actor.userId = 4; assert.equal((await f.changeArchive(false)).success, true, 'New leader can restore shared project');
    f.state.group_members = f.state.group_members.filter(m => m.user_id !== 4);
    assert.equal((await f.changeArchive(true)).success, false, 'Removed member loses exact group authority');
    f.state.group_members.push({ id: 14, user_id: 4, group_id: 10 });
    f.state.users.find(u => u.id === 4).is_active = false; assert.equal((await f.changeArchive(true)).success, false);
    f.state.users.find(u => u.id === 4).is_active = true; f.state.failAudit = true;
    assert.equal((await f.changeArchive(true)).uncertain, true); assert.equal(f.state.research_papers[0].archived_at, null);
});

test('project archive makes Tasks Notes revisions and PDF writers read-only; archived Tracker stays Main-only', async () => {
    const f = archiveFixture(); assert.equal((await f.changeArchive(true)).success, true);
    assert.equal((await f.notes.notesBoard({ paperId: 1 })).data.canCreate, false);
    assert.equal((await f.notes.notesBoard({ paperId: 1 })).data.notes[0].permissions.edit, false);
    assert.equal((await f.notes.createNote({ paperId: 1, title: 'Denied', content: 'Denied', taskId: null })).success, false);
    assert.equal((await f.notes.createTask({ paperId: 1, title: 'Denied', description: '', dueDate: null, assignedStudentId: null })).success, false);
    assert.equal((await f.service.read({ paperId: 1 })).data.cycles[0].editable, false);
    assert.equal((await f.save('Archived edit')).success, false);
    await assert.rejects(f.submit(undefined)); await assert.rejects(f.submit(undefined, true));
    const progress = load('lib/repositories/research-progress.repository.ts', { './research-supervision.repository': { lockCurrentMainAdviser: async (_tx, id) => id === 1 } }).createResearchProgressRepository(f.db);
    assert.equal(await progress.withPaper(3, 3, 1, () => true, true), null);
    assert.equal(await progress.withPaper(1, 2, 1, scope => scope.readOnly, true), true);
    await assert.rejects(progress.withPaper(1, 2, 1, scope => scope.create('Denied', '2026-12-04'), true), /read-only/);
    f.state.research_papers[1].archived_at = clock;
    assert.equal(require('../lib/student-active-project.ts').activeProjectTarget(3, f.state.research_papers.map(p => ({ id: p.id, archivedAt: p.archived_at })), undefined, '3:1'), undefined);
});

test('0033 project archive migration adds only nullable lifecycle metadata without replacing academic status', () => {
    const before = JSON.parse(fs.readFileSync('db/migrations/meta/0032_snapshot.json')), after = JSON.parse(fs.readFileSync('db/migrations/meta/0033_snapshot.json'));
    assert.equal(after.prevId, before.id); const table = structuredClone(after.tables['public.research_papers']);
    assert.equal(table.columns.archived_at.notNull, false); delete table.columns.archived_at;
    assert.deepEqual(table, before.tables['public.research_papers']);
    for (const key of Object.keys(before.tables).filter(key => key !== 'public.research_papers')) assert.deepEqual(after.tables[key], before.tables[key]);
    assert.equal(fs.readFileSync('db/migrations/0033_group_project_archive.sql', 'utf8').trim(), 'ALTER TABLE "research_papers" ADD COLUMN "archived_at" timestamp with time zone;');
});

test('project archive is excluded by actual Student Tracker directory and aggregate SQL', async () => {
    const f = archiveFixture();
    const tracker = load('lib/repositories/research-tracker.repository.ts', { './research-supervision.repository': { currentMainAdviserPredicate: () => require('drizzle-orm').sql`true` } }).createResearchTrackerRepository(f.db);
    const query = { page: 1, archived: false, view: 'overview' };
    await tracker.read(3, 3, query);
    const queries = f.state.queries.filter(row => row.query.includes('from "research_papers"'));
    assert(queries.length >= 2); assert(queries.every(row => row.query.includes('"research_papers"."archived_at" is null')));
    assert.equal(await tracker.read(3, 3, { ...query, archived: true }), null);
});

test('0032 is additive, snapshot-linked, unique, restrictive and preserves unrelated tables/history', () => {
    const before = JSON.parse(fs.readFileSync('db/migrations/meta/0031_snapshot.json')), after = JSON.parse(fs.readFileSync('db/migrations/meta/0032_snapshot.json'));
    assert.equal(after.prevId, before.id); assert.equal(Object.keys(after.tables).length, Object.keys(before.tables).length + 1);
    for (const [name, table] of Object.entries(before.tables)) if (name !== 'public.task_notes') assert.deepEqual(after.tables[name], table);
    const notes = structuredClone(after.tables['public.task_notes']);
    for (const key of ['revision_submission_id', 'revision_item_id']) delete notes.columns[key];
    for (const key of ['task_notes_revision_submission_idx', 'task_notes_revision_item_idx']) delete notes.indexes[key];
    for (const key of ['task_notes_revision_item_id_revision_items_id_fk', 'task_notes_revision_submission_paper_fk']) delete notes.foreignKeys[key];
    delete notes.checkConstraints.task_notes_revision_scope_check; assert.deepEqual(notes, before.tables['public.task_notes']);
    const originalJournal = JSON.parse(require('node:child_process').execFileSync('git', ['show', 'HEAD:db/migrations/meta/_journal.json'], {encoding:'utf8'}));
    assert.deepEqual(JSON.parse(fs.readFileSync('db/migrations/meta/_journal.json')).entries.slice(0,32), originalJournal.entries);
    const official = after.tables['public.revision_group_responses']; assert.equal(Object.keys(official.foreignKeys).length, 4);
    assert.equal(official.uniqueConstraints.revision_group_responses_item_unique.columns[0], 'item_id');
    for (const fk of Object.values(official.foreignKeys)) assert.equal(fk.onDelete, 'restrict');
    const sql = fs.readFileSync('db/migrations/0032_official_revision_foundation.sql', 'utf8');
    assert.doesNotMatch(sql, /(?:^|;|\n)\s*(DROP|DELETE|TRUNCATE|UPDATE|INSERT|GRANT)\b/i);
    assert.match(sql, /FOREIGN KEY \("revision_submission_id","paper_id"\)/);
    const journal = JSON.parse(fs.readFileSync('db/migrations/meta/_journal.json')); assert.equal(journal.entries[32].idx, 32); assert.equal(journal.entries[32].tag, '0032_official_revision_foundation');
});
test('official save is shared, attributed, optimistic and never promotes or changes individual records', async () => {
    const f = fixture(), old = JSON.stringify(f.state.revision_responses);
    await f.repository.withPaper(3, 3, 1, scope => scope.read());
    let result = await f.save('  Updated method  '); assert.equal(result.success, true); assert.equal(result.data.gate.complete, true);
    assert.equal(f.state.revision_group_responses.length, 1); assert.equal(f.state.revision_group_responses[0].created_by, 3);
    f.state.actor.userId = 4; result = await f.save('Second authorized editor', 1); assert.equal(result.success, true);
    assert.equal(f.state.revision_group_responses.length, 1); assert.equal(f.state.revision_group_responses[0].created_by, 3); assert.equal(f.state.revision_group_responses[0].updated_by, 4);
    assert.equal((await f.save('stale', 1)).kind, 'stale'); assert.equal(JSON.stringify(f.state.revision_responses), old);
    assert.equal((await f.save('x'.repeat(2001), 2)).kind, 'validation');
});
test('current PDF authority, leader eligibility, account state and membership govern official edits; readers retain visibility', async () => {
    const f = fixture(); f.state.research_groups[0].permission_mode = 'leader_managed'; f.state.research_groups[0].leader_member_id = 14;
    assert.equal((await f.save('Denied')).kind, 'unavailable');
    f.state.group_members[0].can_submit_pdfs = true; assert.equal((await f.save('Delegated editor')).success, true);
    f.state.group_members[0].can_submit_pdfs = false; assert.equal((await f.service.read({ paperId: 1 })).data.cycles[0].items[0].officialResponse.actionTaken, 'Delegated editor');
    f.state.actor.userId = 4; assert.equal((await f.save('Leader', 1)).success, true);
    f.state.users.find(user => user.id === 4).is_active = false; assert.equal((await f.save('Inactive', 2)).success, false);
    f.state.actor.userId = 3; f.state.group_members = f.state.group_members.filter(row => row.user_id !== 3); assert.equal((await f.save('Removed', 2)).success, false);
});
test('legacy response visibility stays own-only for Students and Main-only across authors; Co-Adviser is refused', async () => {
    const f = fixture(); let result = await f.service.read({ paperId: 1 }); assert.equal(result.data.cycles[0].items[0].responses.length, 1);
    f.state.actor = { userId: 1, roleId: 2 }; result = await f.service.read({ paperId: 1 }); assert.equal(result.data.cycles[0].items[0].responses.length, 2);
    f.state.actor = { userId: 4, roleId: 2 }; assert.equal((await f.service.read({ paperId: 1 })).success, false);
});
test('both actual manuscript writers refuse incomplete official responses before inserting a submission', async () => {
    for (const old of [false, true]) { const f = fixture(); await assert.rejects(f.submit(undefined, old), /every correction/); assert.equal(f.state.submissions.length, 1); assert.equal(f.state.revision_group_responses.length, 0); }
});
test('both writers enforce exact revision vectors and atomically freeze official and preserved legacy responses', async () => {
    for (const old of [false, true]) {
        const f = fixture(); await f.save('Complete'); const expected = await f.expected(); await f.save('Changed', 1);
        await assert.rejects(f.submit(expected, old), /responses changed/); assert.equal(f.state.submissions.length, 1);
        const result = await f.submit(await f.expected(), old); assert.equal(result.version, 'v2');
        assert.equal(f.state.revision_group_responses[0].frozen_by_submission_id, result.id);
        assert(f.state.revision_responses.every(row => row.frozen_by_submission_id === result.id));
        assert.equal((await f.save('Late', 2)).kind, 'closed');
        f.state.actor = { userId: 1, roleId: 2 }; const view = await f.service.read({ paperId: 1, submissionId: result.id });
        assert.equal(view.data.frozenResponses[0].version, 'v1'); assert.equal(view.data.frozenResponses[0].response.actionTaken, 'Changed');
    }
});
test('audit failure rolls back official response saves and manuscript/freezing changes in transaction doubles', async () => {
    const f = fixture(); f.state.failAudit = true; assert.equal((await f.save('Rollback')).kind, 'uncertain'); assert.equal(f.state.revision_group_responses.length, 0);
    for (const old of [false, true]) { const g = fixture(); await g.save('Saved independently'); const expected = await g.expected(); g.state.failAudit = true;
        await assert.rejects(g.submit(expected, old), error => error.cause?.message === 'SYNTHETIC_AUDIT_FAILURE'); assert.equal(g.state.submissions.length, 1); assert.equal(g.state.revision_group_responses[0].frozen_by_submission_id, null); assert(g.state.revision_responses.every(row => row.frozen_by_submission_id === null)); }
});
test('first and no-correction rounds bypass the gate; older corrections are not selected for the newest version', async () => {
    for (const old of [false, true]) { const f = fixture(); f.state.revision_items = []; await f.submit(undefined, old); assert.equal(f.state.submissions.length, 2);
        const first = fixture(); for (const key of ['submissions','feedbacks','revision_items','revision_responses']) first.state[key] = []; assert.equal((await first.submit(undefined, old)).version, 'v1'); }
    const empty = { sourceSubmissionId: null, version: null, feedbackId: null, eligible: true, items: [], responses: [] };
    assert.doesNotThrow(() => policy.assertRevisionSubmission(empty));
    assert.throws(() => policy.assertRevisionSubmission({ ...empty, eligible: false }), /not available/);
    const f = fixture(); f.state.submissions.push({ id: 8, paper_id: 1, version: 'v2', status: 'Revision Required' }); f.state.feedbacks.push({ id: 21, submission_id: 8, decision: 'Revision Required' });
    assert.equal((await f.service.read({ paperId: 1 })).data.gate.responses.length, 0);
});
test('Notes association operations preserve ownership, expected versions and exact active round/correction relationships', async () => {
    const f = fixture(); const mark = (revision, expectedVersion = 1) => f.notes.markNoteRevision({ paperId: 1, noteId: 1, expectedVersion, revision });
    assert.equal((await mark({ expectedSubmissionId: 7, itemId: 999 })).success, false);
    assert.equal((await mark({ expectedSubmissionId: 99, itemId: 11 })).success, false);
    f.state.actor.userId = 4; assert.equal((await mark({ expectedSubmissionId: 7, itemId: 11 })).success, false); f.state.actor.userId = 3;
    assert.equal((await mark({ expectedSubmissionId: 7, itemId: 11 })).success, true);
    assert.equal(f.state.task_notes[0].revision_submission_id, 7); assert.equal(f.state.task_notes[0].revision_item_id, 11);
    assert.equal((await mark(null, 1)).kind, 'conflict');
    assert.equal((await mark(null, 2)).success, true); assert.equal(f.state.task_notes[0].revision_submission_id, null); assert.equal(f.state.task_notes[0].revision_item_id, null);
    assert.equal((await f.notes.revisionReferences({ paperId: 1, expectedSubmissionId: 7, itemId: 11 })).data.notes[0].content, 'Internal note');
    f.state.submissions[0].status = 'Submitted'; assert.equal((await mark({ expectedSubmissionId: 7, itemId: null }, 3)).kind, 'conflict');
});
test('generated SQL preserves lock order, uses no individual-response mutations except historical freezing, and avoids UPDATE grants for immutable corrections', async () => {
    const f = fixture(); await f.save('Official'); const queries = f.state.queries.map(row => row.query);
    assert(queries.findIndex(q => q.includes('pg_advisory_xact_lock')) < queries.findIndex(q => q.includes('from "users"')));
    assert(queries.findIndex(q => q.includes('from "submissions"')) < queries.findIndex(q => q.includes('from "research_papers"') && q.includes('for share')));
    assert(!queries.some(q => /^insert into "revision_responses"/.test(q)));
    assert(!queries.some(q => q.includes('from "feedbacks"') && q.includes('for share')));
    assert(!queries.some(q => q.includes('from "revision_items"') && q.includes('for share')));
});
test('acknowledged response save performs no active-page revalidation', async () => {
    const action = load('lib/actions/revision.action.ts', { 'next/cache': { revalidatePath() { assert.fail('Unexpected route refresh'); } },
        '@/lib/services/revision.service': { respondToRevision: async () => ({ success: true, message: 'Saved' }) } });
    assert.equal((await action.respondToRevisionAction({})).success, true);
});
test('explicit unavailable project/version targets never silently select another project', () => {
    const { resolveResearchTarget, researchTargetFromUrl } = require('../lib/student-research-view.ts');
    const workspace = { projects: [{ id: 1 }, { id: 2 }], submissions: [{ id: 7, paperId: 1, version: 'v1', submittedAt: clock, feedback: [] }] };
    assert.equal(resolveResearchTarget(workspace, { project: '99' }).project, undefined);
    assert.equal(resolveResearchTarget(workspace, researchTargetFromUrl(new URL('https://local.invalid/?project=1&project=2'))).project, undefined);
    assert.equal(resolveResearchTarget(workspace, { project: '1', submission: '99' }).expandedId, null);
    assert.equal(resolveResearchTarget(workspace, { project: '1', submission: '7' }).expandedId, 7);
    const { selectedStudentTrackerProject } = require('../lib/student-tracker-view.ts'); assert.equal(selectedStudentTrackerProject([{ id: 1 }], 99, false), undefined);
});
function historyFixture({ modern = false } = {}) {
    let dirty = true, pending = false, accept = false, confirmations = 0;
    const win = new EventTarget(), doc = new EventTarget();
    doc.querySelector = selector => selector.includes('pending') ? pending || selector.includes('dirty') && dirty : dirty;
    const entries = [{ state: { next: 'preserved' }, url: 'https://local.invalid/dashboard/student/submissions?project=1' }]; let index = 0;
    win.location = { href: entries[0].url };
    function pop() { win.location.href = entries[index].url; const event = new Event('popstate'); event.state = entries[index].state; win.dispatchEvent(event); }
    win.history = { get state() { return entries[index].state; },
        pushState(state, _unused, url) { entries.splice(index + 1); entries.push({ state, url: new URL(url, win.location.href).href }); index++; win.location.href = entries[index].url; },
        replaceState(state, _unused, url) { entries[index] = { state, url: url ? new URL(url, win.location.href).href : win.location.href }; win.location.href = entries[index].url; },
        go(delta) { index += delta; pop(); } };
    if (modern) win.navigation = new EventTarget();
    const { installResearchHistoryGuard } = load('components/dashboard/research-navigation-guard.tsx', {
        react: {}, '@/lib/utils/research-navigation': {}, '@/lib/pwa/research-push-navigation': { PUSH_NAVIGATION_EVENT: 'push-fixture' },
        '@/lib/hooks/use-research-location': { RESEARCH_LOCATION_EVENT: 'url-fixture' } }, { Element: class {} });
    const cleanup = installResearchHistoryGuard(win, doc, () => { confirmations++; if (pending) return false; if (accept) dirty = false; return !dirty; });
    return { win, doc, entries, cleanup, index: () => index, confirmations: () => confirmations, set(value) { if ('pending' in value) pending = value.pending; if ('accept' in value) accept = value.accept; if ('dirty' in value) dirty = value.dirty; } };
}
test('rejected Back/Forward preserves the rendered entry, Next state and Forward history without extra entries', () => {
    for (const modern of [false, true]) {
        const f = historyFixture({ modern }); f.win.history.pushState({ next: 'second' }, '', '?project=2'); f.win.history.pushState({ next: 'third' }, '', '?project=3');
        f.win.history.go(-1); assert.equal(f.index(), 2); assert.equal(f.entries.length, 3); assert.equal(f.win.history.state.next, 'third'); assert.equal(f.confirmations(), 1);
        f.set({ accept: true }); f.win.history.go(-1); assert.equal(f.index(), 1); assert.equal(f.entries.length, 3);
        f.set({ dirty: true, accept: false }); f.win.history.go(1); assert.equal(f.index(), 1); assert.equal(f.entries.length, 3); assert.equal(f.win.history.state.next, 'second'); f.cleanup();
    }
});
test('modern traversal confirms once; noncancelable traversal retains fallback and pending requests cannot leave', () => {
    const f = historyFixture({ modern: true }); f.win.history.pushState({}, '', '?project=2');
    let event = new Event('navigate', { cancelable: true }); event.navigationType = 'traverse';
    assert.equal(f.win.navigation.dispatchEvent(event), false); assert.equal(f.confirmations(), 1);
    f.set({ accept: true }); event = new Event('navigate', { cancelable: true }); event.navigationType = 'traverse';
    f.win.navigation.dispatchEvent(event); f.win.history.go(-1); assert.equal(f.confirmations(), 2); assert.equal(f.index(), 0);
    f.set({ dirty: true, pending: true }); event = new Event('navigate'); event.navigationType = 'traverse';
    f.win.navigation.dispatchEvent(event); f.win.history.go(1); assert.equal(f.index(), 0); f.cleanup();
});

test('guard replacement retires captured wrappers without overwriting a newer router wrapper', () => {
    const f = historyFixture(); let notifications = 0;
    f.win.addEventListener('url-fixture', () => notifications++);
    const capturedPush = f.win.history.pushState.bind(f.win.history);
    const routerPush = function (...args) { return capturedPush(...args); };
    f.win.history.pushState = routerPush;
    const { installResearchHistoryGuard } = load('components/dashboard/research-navigation-guard.tsx', {
        react: {}, '@/lib/utils/research-navigation': {}, '@/lib/pwa/research-push-navigation': { PUSH_NAVIGATION_EVENT: 'push-fixture' },
        '@/lib/hooks/use-research-location': { RESEARCH_LOCATION_EVENT: 'url-fixture' } }, { Element: class {} });
    const cleanup = installResearchHistoryGuard(f.win, f.doc, () => true);
    f.cleanup(); // Stale Strict Mode/Fast Refresh cleanup cannot dispose the new owner.
    f.win.history.pushState({ next: 'router state' }, '', '?project=2');
    assert.equal(notifications, 1); assert.equal(f.entries.length, 2);
    assert.equal(f.win.history.state.__thesishsResearchPosition, 1);
    assert.equal(f.win.history.state.next, 'router state');
    cleanup(); assert.equal(f.win.history.pushState, routerPush);
    f.win.history.pushState({ next: 'after cleanup' }, '', '?project=3');
    assert.equal(notifications, 1, 'Retired wrappers only delegate, without guard side effects');
});
test('confirmed contextual discard emits actual draft-reset event; pending work prevents discard', () => {
    const doc = new EventTarget(); doc.querySelector = selector => selector.includes('pending') ? false : true;
    let resets = 0; doc.addEventListener('thesishs:discard-research', () => resets++);
    const helper = load('lib/utils/research-navigation.ts', {}, { document: doc, window: { confirm: () => true, alert() {} } });
    assert.equal(helper.confirmResearchNavigation(doc), true); assert.equal(resets, 1);
    doc.querySelector = () => true; assert.equal(helper.confirmResearchNavigation(doc), false); assert.equal(resets, 1);
});
test('response editor acknowledges locally, retains other drafts, blocks unknown saves and resets confirmed discarded input', async () => {
    const hooks = [], effects = []; let cursor = 0, fail = false;
    const react = { useState(initial) { const index = cursor++; if (!(index in hooks)) hooks[index] = typeof initial === 'function' ? initial() : initial;
        return [hooks[index], value => { hooks[index] = typeof value === 'function' ? value(hooks[index]) : value; }]; },
        useRef(initial) { const index = cursor++; return hooks[index] ??= { current: initial }; },
        useEffect(work, deps) { const index = cursor++; const old = hooks[index]; if (!old || !deps || deps.some((value, i) => value !== old[i])) effects.push(work); hooks[index] = deps; } };
    const item = id => ({ id, position: id - 1, correction: `Correction ${id}`, reference: '', responses: [], officialResponse: null });
    let data = { canManage: false, cycles: [{ feedbackId: 20, submissionId: 7, version: 'v1', editable: true, items: [item(1), item(2)] }],
        gate: { sourceSubmissionId: 7, feedbackId: 20, eligible: true, complete: false, responses: [] }, frozenResponses: [] };
    const doc = new EventTarget(); const component = load('components/dashboard/revision-checklist.tsx', { react,
        '@/lib/actions/revision.action': { readRevisionsAction: async () => ({ success: true, data }), respondToRevisionAction: async input => {
            if (fail) return { success: false, kind: 'uncertain', message: 'Unknown' };
            data = structuredClone(data); data.cycles[0].items.find(item => item.id === input.itemId).officialResponse = { id: input.itemId, actionTaken: input.actionTaken, revision: 1, creatorName: 'Synthetic', editorName: 'Synthetic', frozenBySubmissionId: null };
            return { success: true, message: 'Saved', data };
        } }, './context-help': { default() {} }, './reload-control': { default() {} }, './revisions.module.css': { default: {} } }, { document: doc, window: { confirm: () => true } }).default;
    function render() { cursor = 0; return component({ paperId: 1 }); }
    function all(node) { if (!node || typeof node !== 'object') return []; if (Array.isArray(node)) return node.flatMap(all); return [node, ...all(node.props?.children)]; }
    let tree = render(); effects.splice(0).forEach(work => work()); await new Promise(setImmediate); tree = render();
    let fields = all(tree).filter(node => node.type === 'textarea'); fields[0].props.onChange({ target: { value: 'Saved response' } }); tree = render();
    fields = all(tree).filter(node => node.type === 'textarea'); fields[1].props.onChange({ target: { value: 'Retained second draft' } }); tree = render();
    all(tree).find(node => node.type === 'button' && node.props.children === 'Save response').props.onClick(); await new Promise(setImmediate); tree = render();
    fields = all(tree).filter(node => node.type === 'textarea'); assert.equal(fields[0].props.value, 'Saved response'); assert.equal(fields[1].props.value, 'Retained second draft');
    fail = true; all(tree).filter(node => node.type === 'button' && node.props.children === 'Save response')[1].props.onClick(); await new Promise(setImmediate); tree = render();
    assert.equal(all(tree).filter(node => node.type === 'textarea')[1].props.disabled, true);
    doc.dispatchEvent(new Event('thesishs:discard-research')); tree = render(); assert.equal(all(tree).filter(node => node.type === 'textarea')[1].props.value, '');
});
test('retained legacy service never deletes a possibly committed PDF after a lost acknowledgement', async () => {
    for (const permittedAtCommit of [false, true]) {
        let deletes = 0, attempts = 0;
        const service = load('lib/services/submission.service.ts', {
            '@/lib/auth/main-adviser': { getMainAdviserNotificationRecipient: async () => null },
            '@/lib/auth/research-mutation-account': { getActiveResearchActor: async () => ({ userId: 3 }) },
            '@/lib/repositories/user.repository': { findUserById: async () => ({ isActive: true, roleId: 3 }), findUserByIdForUpdate: async () => ({ isActive: true, roleId: 3 }) },
            '@/lib/repositories/submission.repository': { findSubmissionsByPaperId: async () => [], findSubmissionsByUserId: async () => [],
                lockLegacySubmissionScope: async () => permittedAtCommit,
                createSubmission: async () => { attempts++; return { id: 8, paperId: 1, submittedBy: 3, version: 'v1', status: 'Submitted', fileUrl: 'new.pdf' }; },
                withPaperSubmissionLock: async (_id, work) => { await work({}); throw Error('Synthetic lost acknowledgement'); } },
            '@/lib/repositories/research-paper.repository': { findResearchPaperById: async () => ({ id: 1, groupId: 10, title: 'Synthetic' }) },
            '@/lib/repositories/research-group.repository': { findResearchGroupById: async () => ({ id: 10, status: 'active', permissionMode: 'legacy' }) },
            '@/lib/repositories/group-member.repository': { findGroupMember: async () => ({ id: 13 }) },
            '@/lib/services/storage.service': { uploadResearchDocument: async () => ({ path: 'new.pdf' }), deleteResearchDocument: async () => { deletes++; } },
            '@/lib/services/notification.service': {},
        }, { File, console: { error() {} } });
        const result = await service.submitResearch(1, 3, new File(['%PDF-1.7 synthetic'], 'synthetic.pdf', { type: 'application/pdf' }));
        assert.equal(result.success, false); assert.equal(attempts, permittedAtCommit ? 1 : 0); assert.equal(deletes, permittedAtCommit ? 0 : 1);
        if (permittedAtCommit) assert.match(result.message, /could not be confirmed/);
    }
});
