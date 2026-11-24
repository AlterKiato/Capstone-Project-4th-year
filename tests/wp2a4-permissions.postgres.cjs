/* eslint-disable @typescript-eslint/no-require-imports */
// Reuses R2's existing disposable cluster and identity guard. No .env or app DB.
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const { randomUUID } = require('node:crypto'), { AsyncLocalStorage } = require('node:async_hooks');
const Module = require('node:module'), postgres = require('postgres');
const { drizzle } = require('drizzle-orm/postgres-js'), { migrate } = require('drizzle-orm/postgres-js/migrator');
const target = { host: '127.0.0.1', port: 55439, username: 'r2_disposable', database: 'postgres', max: 1, onnotice() {},
    connection: { application_name: 'wp2a4_disposable_tests', statement_timeout: 10000, lock_timeout: 4000 } };
async function verify(sql) {
    const [i] = await sql`select current_user as actor,host(inet_server_addr()) as address,inet_server_port() as port,current_setting('data_directory') as directory,current_setting('listen_addresses') as listen`;
    assert.equal(i.actor, 'r2_disposable'); assert.equal(i.address, '127.0.0.1'); assert.equal(i.port, 55439); assert.equal(i.listen, '127.0.0.1');
    assert.equal(path.resolve(i.directory).toLowerCase(), path.resolve('test-results/r2/pgdata').toLowerCase());
}
async function main() {
    const root = postgres(target); let sql, runtime, original;
    const name = 'wp2a4_' + randomUUID().replaceAll('-', ''), checks = [], identity = new AsyncLocalStorage();
    const check = async (label, work) => { await work(); checks.push(label); console.log('PASS ' + label); };
    try {
        await verify(root); await root`create database ${root(name)}`;
        sql = postgres({ ...target, database: name }); await verify(sql);
        assert.equal((await sql`select current_database() as name`)[0].name, name);
        assert.equal((await sql`select count(*)::int as count from pg_tables where schemaname='public'`)[0].count, 0);
        require('../scripts/migrate-local-group-leadership.cjs').pending();
        await migrate(drizzle(sql), { migrationsFolder: 'db/migrations' });
        assert.equal((await sql`select count(*)::int as count from drizzle.__drizzle_migrations`)[0].count, 25);
        await sql`insert into role(id,name) values(1,'Admin'),(2,'Adviser'),(3,'Student'),(4,'Panel')`;
        for (const role of [1, 2, 3, 2, 3, 3, 3, 3, 3]) await sql`insert into users(first_name,last_name,email,password,role_id,is_active)
            values('Synthetic','Disposable',${randomUUID() + '@example.invalid'},'not-a-login-hash',${role},true)`;
        await sql`update main_adviser_designation set main_adviser_id=2,updated_by=1,revision=revision+1 where id=1`;
        for (const mode of ['leader_managed', 'legacy', 'legacy']) await sql`insert into research_groups(group_name,strand,section,school_year,adviser_id,permission_mode)
            values('Synthetic WP2','STEM','A','2026',2,${mode})`;
        for (const [group, user] of [[1, 3], [1, 5], [1, 6], [1, 7], [2, 8], [3, 9]]) await sql`insert into group_members(group_id,user_id) values(${group},${user})`;
        for (const group of [1, 1, 3]) await sql`insert into research_papers(group_id,title,abstract,status) values(${group},'Synthetic WP2','Fictional','Draft')`;
        runtime = postgres({ ...target, database: name, max: 4 }); await verify(runtime);
        const db = drizzle(runtime);
        original = Module._load;
        Module._load = function(id, ...args) {
            if (id === 'server-only') return {};
            if (id === '@/lib/db') return { db };
            if (id === '@/lib/auth/session') return { getSession: async () => identity.getStore() ?? null };
            return original.call(this, id, ...args);
        };
        const as = (userId, roleId, work) => identity.run({ userId, roleId, email: 'synthetic@example.invalid' }, work);
        const leadership = require('../lib/services/group-leadership.service.ts');
        const { withGroupLeadershipScope } = require('../lib/repositories/group-leadership.repository.ts');
        const members = require('../lib/services/group-member.services.ts');
        const { createCollaborativeWorkspaceRepository } = require('../lib/repositories/collaborative-workspace.repository.ts');
        const { createCollaborativeWorkspaceService } = require('../lib/services/collaborative-workspace.service.ts');
        const tasks = createCollaborativeWorkspaceService({ session: async () => identity.getStore() ?? null, repository: createCollaborativeWorkspaceRepository(db) });
        const { createSubmissionUploadRepository } = require('../lib/repositories/submission-upload.repository.ts');
        const { createSubmissionUploadWorkflow } = require('../lib/uploads/submission-upload-workflow.ts');
        const uploads = createSubmissionUploadRepository(db);
        const grant = (memberId, permission, granted = true) => as(2, 2, () => leadership.delegateGroupPermission({ groupId: 1, memberId, permission, granted }));
        const appoint = memberId => as(2, 2, () => leadership.appointGroupLeader({ groupId: 1, memberId }));
        await check('real Main/Co/Student/cross-group authorization and leadership', async () => {
            for (const [user, role] of [[4, 2], [3, 3]]) assert.equal((await as(user, role, () => leadership.appointGroupLeader({ groupId: 1, memberId: 1 }))).success, false);
            assert.equal((await appoint(5)).success, false); assert.equal((await appoint(1)).success, true);
        });
        await check('concurrent sender grants cap at two; replacement preserves grants and the cap', async () => {
            const result = await Promise.all([2, 3, 4].map(id => grant(id, 'can_send_messages')));
            assert.equal(result.filter(r => r.success).length, 2);
            assert.equal((await sql`select count(*)::int as count from group_members where group_id=1 and can_send_messages`)[0].count, 2);
            assert.equal((await appoint(2)).success, true);
            assert.equal((await sql`select count(*)::int as count from group_members where group_id=1 and can_send_messages`)[0].count, 2);
            assert.equal((await appoint(1)).success, true);
        });
        await check('leader/delegate manage other authors tasks across group projects; Notes stay author-only', async () => {
            assert.equal((await grant(2, 'can_manage_tasks')).success, true);
            const created = await as(3, 3, () => tasks.createTask({ paperId: 1, title: 'Leader task', assignedStudentId: 6 })); assert.equal(created.success, true);
            const id = created.data.id;
            assert.equal((await as(5, 3, () => tasks.editTask({ paperId: 1, taskId: id, title: 'Delegate edit', description: null, dueDate: null }))).success, true);
            const managerView = await as(5, 3, () => tasks.taskBoard({ paperId: 1 })); assert.equal(managerView.data.tasks[0].permissions.edit, true);
            const participantView = await as(6, 3, () => tasks.taskBoard({ paperId: 1 }));
            assert.equal(participantView.data.tasks[0].permissions.edit, false); assert.equal(participantView.data.tasks[0].permissions.status, true);
            assert.equal((await as(5, 3, () => tasks.createTask({ paperId: 2, title: 'Other group project' }))).success, true);
            assert.equal((await as(6, 3, () => tasks.assignTask({ paperId: 1, taskId: id, assignedStudentId: 7 }))).success, false);
            const note = await as(6, 3, () => tasks.createNote({ paperId: 1, title: 'Own note', content: 'Fictional' })); assert.equal(note.success, true);
            assert.equal((await as(3, 3, () => tasks.editNote({ paperId: 1, noteId: note.data.id, expectedVersion: 1, title: 'No', content: 'No' }))).success, false);
            assert.equal((await as(2, 2, () => leadership.revokeGroupLeader({ groupId: 1 }))).success, true);
            assert.equal((await as(5, 3, () => tasks.createTask({ paperId: 1, title: 'No leader' }))).success, false);
            assert.equal((await as(6, 3, () => tasks.updateTaskStatus({ paperId: 1, taskId: id, status: 'Done' }))).success, true);
            assert.equal((await as(6, 3, () => tasks.updateTaskStatus({ paperId: 1, taskId: id, status: 'To Do', title: 'smuggled' }))).success, false);
            assert.equal((await appoint(1)).success, true);
        });
        await check('actual upload intent/finalization rechecks revocation during Storage transfer', async () => {
            assert.equal((await grant(2, 'can_submit_pdfs')).success, true);
            const bytes = new Uint8Array(Buffer.from('%PDF-1.7\nsynthetic'));
            const workflow = createSubmissionUploadWorkflow({ repository: uploads, actor: async () => 5, recipient: async () => null, notify: async () => {},
                storage: { exists: async () => false, issue: async () => ({ url: 'https://example.invalid/not-called', publishableKey: 'synthetic', expiresAt: new Date(Date.now() + 7200000) }),
                    read: async () => { assert.equal((await grant(2, 'can_submit_pdfs', false)).success, true); return bytes; }, writeOrReconcile: async () => {} } });
            const initial = await workflow.initiate({ paperId: 1, requestKey: randomUUID(), fileName: 'fictional.pdf', size: bytes.length, contentType: 'application/pdf' });
            assert.equal(initial.success, true); assert.equal((await workflow.finalize(initial.intentId)).success, false);
            assert.equal((await sql`select count(*)::int as count from submissions`)[0].count, 0);
            assert.equal((await workflow.renew(initial.intentId)).success, false);
        });
        await check('protected persistence and revocation serialize; later unauthorized persistence is denied', async () => {
            assert.equal((await grant(2, 'can_submit_pdfs')).success, true);
            let entered, release; const ready = new Promise(r => { entered = r; }), gate = new Promise(r => { release = r; });
            const committing = uploads.locked(5, 1, async tx => { entered(); await gate; return tx.submit({ finalPath: 'research/1/v1/synthetic.pdf', remarks: null }, 'v1'); });
            await ready; const revoking = grant(2, 'can_submit_pdfs', false);
            try {
                let blocked = false;
                for (let i = 0; i < 80 && !blocked; i++) { blocked = (await sql`select count(*)::int as count from pg_stat_activity where datname=${name} and cardinality(pg_blocking_pids(pid))>0`)[0].count > 0; if (!blocked) await new Promise(r => setTimeout(r, 20)); }
                assert.equal(blocked, true);
            } finally { release(); }
            await committing; assert.equal((await revoking).success, true);
            await assert.rejects(uploads.locked(5, 1, tx => tx.submit({ finalPath: 'synthetic.pdf', remarks: null }, 'v2')));
            assert.equal((await sql`select count(*)::int as count from submissions`)[0].count, 1);
        });
        await check('database error rolls back leadership and its audit entry together', async () => {
            const count = (await sql`select count(*)::int as count from activity_logs`)[0].count;
            await assert.rejects(withGroupLeadershipScope(2, 1, async scope => { await scope.leader(2); await scope.audit('x'.repeat(201), 'Synthetic failure'); }));
            assert.equal((await sql`select leader_member_id as id from research_groups where id=1`)[0].id, 1);
            assert.equal((await sql`select count(*)::int as count from activity_logs`)[0].count, count);
        });
        await check('leader removal is atomic, preserves other grants and denies former-member authority', async () => {
            assert.equal((await as(2, 2, () => members.removeGroupMember(1, 3))).success, true);
            assert.equal((await sql`select leader_member_id as id from research_groups where id=1`)[0].id, null);
            assert.equal((await sql`select can_manage_tasks as granted from group_members where id=2`)[0].granted, true);
            assert.equal((await as(3, 3, () => tasks.createTask({ paperId: 1, title: 'Removed' }))).success, false);
            assert.equal((await sql`select count(*)::int as count from submissions`)[0].count, 1);
        });
        await check('Legacy task behavior, managed creation defaults and conversion activation gate', async () => {
            assert.equal((await as(9, 3, () => tasks.createTask({ paperId: 3, title: 'Legacy' }))).success, true);
            const { createSubmission } = require('../lib/repositories/submission.repository.ts');
            await assert.rejects(createSubmission({ paperId: 1, submittedBy: 5, version: 'v2', fileUrl: 'synthetic.pdf' }));
            assert.ok(await createSubmission({ paperId: 3, submittedBy: 9, version: 'v1', fileUrl: 'synthetic-legacy.pdf', status: 'Submitted' }));
            const policy = require('../lib/validations/group-leadership.ts');
            const repo = require('../lib/repositories/research-group.repository.ts');
            await assert.rejects(repo.createResearchGroup({}));
            const group = await repo.createResearchGroupForMainAdviser({ groupName: 'New synthetic', strand: 'STEM', section: 'A', schoolYear: '2026' }, 2);
            if (policy.MANAGED_GROUP_CREATION_ENABLED) { assert.equal(group.permissionMode, 'leader_managed'); assert.equal(group.leaderMemberId, null); } else assert.equal(group, null);
            assert.equal((await as(2, 2, () => leadership.appointGroupLeader({ groupId: 3, memberId: 6 }))).success, true);
            const converted = await as(2, 2, () => leadership.convertGroupToLeaderManaged({ groupId: 3 }));
            assert.equal(converted.success, policy.MANAGED_GROUP_ACTIVATION_ENABLED);
        });
        fs.writeFileSync('test-results/r2/wp2a4-result.json', JSON.stringify({ result: 'PASS', database: name, port: 55439, disposable: true, realPostgres: true, checks }, null, 2));
        console.log('PASS ' + checks.length + ' real PostgreSQL checks; unique disposable database ' + name);
    } finally { if (original) Module._load = original; await runtime?.end({ timeout: 2 }); await sql?.end({ timeout: 2 }); await root.end({ timeout: 2 }); }
}
main().catch(error => { console.error(JSON.stringify({ result: 'FAIL', code: error.code || error.name, message: error.message?.slice(0, 400) })); process.exitCode = 1; });
