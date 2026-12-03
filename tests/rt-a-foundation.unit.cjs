/* eslint-disable @typescript-eslint/no-require-imports */
// Actual services/repositories over a transactional Drizzle SQL double. No database access.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ts = require('typescript'), cp = require('node:child_process');
const { drizzle } = require('drizzle-orm/pg-proxy');
const { getTableConfig, PgDialect } = require('drizzle-orm/pg-core');
const schema = require('../db/schema/index.ts');
const { milestoneTemplateDraftSchema } = require('../lib/validations/research-milestone-template.ts');
function load(file, mocks) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, { exports, Date, Error, process: { env: {} }, require(id) {
        if (id === 'server-only') return {};
        // Existing foundation fixtures never opt into the regular-local gate.
        if (id === '@/lib/research-tracker-activation') return { localTrackerActivationConfigured: () => false, localTrackerActivationIdentityMatches: () => false };
        if (Object.hasOwn(mocks, id)) return mocks[id];
        if (/lib\/db|postgres|dotenv/.test(id)) throw Error('Live adapter forbidden');
        return require(id.startsWith('@/') ? path.resolve(id.slice(2)) : id);
    } });
    return exports;
}
const stamp = '2026-12-01T00:00:00.000Z';
const requirement = (patch = {}) => ({ title: 'Proposal', description: 'Description', completionCriteria: 'Explicit verification',
    verificationType: 'manuscript', displaySequence: 0, baselineDueDate: '2026-10-01', ...patch });
const draft = (patch = {}) => ({ name: 'Institutional Tracker', schoolYear: '2026-2027', requirements: [requirement()], ...patch });
function fixture() {
    const configs = Object.values(schema).filter(v => v && v[Symbol.for('drizzle:IsDrizzleTable')]).map(getTableConfig);
    const state = { rows: Object.fromEntries(configs.map(c => [c.name, []])), queries: [], failTable: null, actor: { userId: 2, roleId: 2 } };
    state.rows.users = [{ id: 2, role_id: 2, is_active: true }, { id: 3, role_id: 3, is_active: true }];
    state.rows.main_adviser_designation = [{ id: 1, main_adviser_id: 2 }];
    state.rows.research_groups = [{ id: 10, status: 'active', school_year: '2026-2027' }];
    state.rows.group_members = [{ id: 20, group_id: 10, user_id: 3 }];
    function value(token, params) {
        if (/^\$\d+$/.test(token)) return params[Number(token.slice(1)) - 1];
        if (token === 'clock_timestamp()') return stamp;
        throw Error(`Unsupported SQL token ${token}`);
    }
    function matches(row, query, params) {
        const where = query.split(' where ')[1]?.split(/ order by | limit | returning /)[0] ?? '';
        for (const m of where.matchAll(/"\w+"\."(\w+)" = (\$\d+)/g)) if (row[m[1]] !== value(m[2], params)) return false;
        for (const m of where.matchAll(/"\w+"\."(\w+)" in \(([^)]+)\)/g))
            if (!m[2].split(', ').map(t => value(t, params)).includes(row[m[1]])) return false;
        return true;
    }
    function project(rows, fields) {
        const columns = [...fields.matchAll(/(?:"\w+"\.)?"(\w+)"/g)].map(m => m[1]);
        return { rows: rows.map(r => columns.map(c => r[c] ?? null)) };
    }
    const database = drizzle(async (query, params) => {
        state.queries.push({ query, params });
        if (/^set |^select pg_advisory/.test(query)) return { rows: [] };
        const table = /(?:from|into|update) "(\w+)"/.exec(query)?.[1];
        if (!table || !state.rows[table]) throw Error(`Unsupported query ${query}`);
        if (!query.startsWith('select') && state.failTable === table) throw Error('PRIVATE_WRITE_FAILURE');
        let rows;
        if (query.startsWith('select')) {
            rows = state.rows[table].filter(row => matches(row, query, params));
            if (query.includes(' limit ')) rows = rows.slice(0, params.at(-1));
            return project(rows, query.slice(7, query.indexOf(' from ')));
        }
        if (query.startsWith('insert')) {
            const config = configs.find(c => c.name === table);
            const [columnsPart, valuesPart] = query.split(' values ');
            const columns = [...columnsPart.slice(columnsPart.indexOf('(')).matchAll(/"(\w+)"/g)].map(m => m[1]);
            rows = valuesPart.split(' returning ')[0].slice(1, -1).split(/\), \(/).map(tuple => {
                const row = Object.fromEntries(config.columns.map(c => [c.name, c.default === undefined ? null : typeof c.default === 'object' ? stamp : c.default]));
                row.id = Math.max(0, ...state.rows[table].map(r => r.id)) + 1;
                tuple.split(', ').forEach((token, i) => { if (token !== 'default') row[columns[i]] = value(token, params); });
                state.rows[table].push(row); return row;
            });
        } else if (query.startsWith('update')) {
            rows = state.rows[table].filter(row => matches(row, query, params));
            const assignments = query.split(' set ')[1].split(' where ')[0].split(', ');
            for (const row of rows) for (const assignment of assignments) {
                const [, column, token] = /^"(\w+)" = (.+)$/.exec(assignment);
                row[column] = value(token, params);
            }
        } else if (query.startsWith('delete')) {
            state.rows[table] = state.rows[table].filter(row => !matches(row, query, params)); rows = [];
        } else throw Error(`Unsupported query ${query}`);
        return query.includes(' returning ') ? project(rows, query.split(' returning ')[1]) : { rows: [] };
    }, { schema });
    database.transaction = async work => {
        const before = structuredClone(state.rows);
        try { return await work(database); } catch (error) { state.rows = before; throw error; }
    };
    const guard = load('lib/repositories/research-supervision.repository.ts', {
        '@/lib/db': { db: database }, './group-message-read-state.repository': { reconcileMessageReaders: async () => {} },
    });
    const repositoryModule = load('lib/repositories/research-milestone-template.repository.ts', { './research-supervision.repository': guard });
    const repository = repositoryModule.createResearchMilestoneTemplateRepository(database);
    const serviceModule = load('lib/services/research-milestone-template.service.ts', {
        '@/lib/db': { db: database }, '@/lib/auth/main-adviser': { getCurrentMainAdviser: async () => state.actor },
        '@/lib/repositories/research-milestone-template.repository': repositoryModule,
    });
    const service = serviceModule.createResearchMilestoneTemplateService(repository, async () => state.actor, true);
    const progressModule = load('lib/repositories/research-progress.repository.ts', { './research-supervision.repository': guard });
    const progress = progressModule.createResearchProgressRepository(database);
    const progressService = load('lib/services/research-progress.service.ts', {
        '@/lib/db': { db: database }, '@/lib/auth/current-account': { getCurrentAccount: async () => state.actor },
        '@/lib/repositories/research-progress.repository': progressModule,
    }).createResearchProgressService(progress, async () => state.actor);
    // Fixture setup uses the retained internal primitive; creation policy has
    // dedicated Excel-first tests and no public manual-creation operation.
    const create = async (input = draft()) => {
        try {
            return await repository.withOwner(state.actor?.userId, async scope => {
                const data = await scope.create(input);
                await scope.log('Research Milestone Template Created', data.id, 'synthetic foundation fixture');
                return { success: true, data };
            }) ?? { success: false };
        } catch { return { success: false, message: 'The template change could not be confirmed.' }; }
    };
    const mutate = (operation, row, extra = {}) => {
        if (operation === 'update' && extra.draft) {
            const existing = state.rows.research_milestone_template_requirements.filter(item => item.template_id === row.id);
            extra = { ...extra, draft: { ...extra.draft, requirements: extra.draft.requirements.map((item, index) => ({ ...item, id: existing[index]?.id })) } };
        }
        return service.mutate({ operation, templateId: row.id, expectedRevision: row.revision, ...extra });
    };
    const paper = () => repository.createAssignedPaper(3, 10, { groupId: 999, title: 'Paper', abstract: 'Synthetic' });
    return { state, repository, service, serviceModule, progress, progressService, create, mutate, paper };
}

test('validation executes canonical years, strict fields, dates and sequence bounds', () => {
    assert.equal(milestoneTemplateDraftSchema.safeParse(draft({ schoolYear: '2026-2027 ' })).success, true);
    for (const schoolYear of ['2026-2028', '26-2027', '2026/2027', '2026-02027'])
        assert.equal(milestoneTemplateDraftSchema.safeParse(draft({ schoolYear })).success, false);
    for (const patch of [{ baselineDueDate: '2026-02-30' }, { displaySequence: -1 }, { title: ' ' }, { extra: true }])
        assert.equal(milestoneTemplateDraftSchema.safeParse(draft({ requirements: [requirement(patch)] })).success, false);
});
test('first/replacement activation preserves historical attribution and one Active', async () => {
    const f = fixture(), a = (await f.create()).data;
    assert.equal(a.lifecycleState, 'Draft');
    const active = await f.mutate('activate', a);
    assert.equal(active.success, true); assert.equal(active.data.activatedBy, 2);
    const b = (await f.create(draft({ name: 'Replacement' }))).data;
    assert.equal((await f.mutate('activate', b)).success, true);
    const rows = f.state.rows.research_milestone_templates;
    assert.equal(rows.filter(r => r.lifecycle_state === 'Active').length, 1);
    assert.equal(rows[0].lifecycle_state, 'Historical'); assert.equal(rows[0].activated_by, 2); assert.equal(rows[0].activated_at, stamp);
    assert.equal(f.state.rows.activity_logs.filter(r => r.action === 'Research Milestone Template Activated').length, 2);
});
test('empty activation rolls back replacement; active/historical requirements and stale revisions are protected', async () => {
    const f = fixture(), a = (await f.create()).data;
    const active = (await f.mutate('activate', a)).data;
    const empty = (await f.create(draft({ requirements: [] }))).data;
    assert.equal((await f.mutate('activate', empty)).message, 'An empty template cannot be activated.');
    assert.equal(f.state.rows.research_milestone_templates[0].lifecycle_state, 'Active');
    const original = JSON.stringify(f.state.rows.research_milestone_template_requirements[0]);
    assert.equal((await f.mutate('update', active, { draft: draft({ requirements: [] }) })).success, false);
    const next = (await f.create()).data; await f.mutate('activate', next);
    assert.equal((await f.mutate('update', active, { draft: draft() })).success, false);
    assert.equal(JSON.stringify(f.state.rows.research_milestone_template_requirements[0]), original);
    assert.equal((await f.mutate('activate', a)).success, false);
});
test('new draft copies immutable requirements with independent identities and no advisory inversion', async () => {
    const f = fixture(), active = (await f.mutate('activate', (await f.create()).data)).data;
    const before = JSON.stringify(f.state.rows.research_milestone_template_requirements[0]); f.state.queries = [];
    const revision = await f.mutate('revise', active);
    assert.equal(revision.success, true); assert.equal(revision.data.lifecycleState, 'Draft'); assert.equal(revision.data.activatedBy, null);
    assert.equal(f.state.queries.some(q => q.query.includes('pg_advisory')), false);
    assert.notEqual(f.state.rows.research_milestone_template_requirements[0].id, f.state.rows.research_milestone_template_requirements[1].id);
    await f.mutate('update', revision.data, { draft: draft({ requirements: [requirement({ title: 'Revised' })] }) });
    assert.equal(JSON.stringify(f.state.rows.research_milestone_template_requirements[0]), before);
});
test('assignment copies fixed deadlines/types/provenance and pins checked group and lock order', async () => {
    const f = fixture();
    const active = (await f.mutate('activate', (await f.create(draft({ requirements: [requirement(), requirement({ displaySequence: 1, verificationType: 'manual' })] }))).data)).data;
    f.state.queries = [];
    const result = await f.paper(); assert.equal(result.paper.groupId, 10); assert.equal(result.assignedTemplateId, active.id);
    assert.equal(result.paper.milestoneTemplateRevision, active.revision);
    const rows = f.state.rows.research_milestones; assert.equal(rows.length, 2);
    for (const row of rows) {
        assert.equal(row.template_id, active.id); assert.equal(row.paper_id, result.paper.id);
        assert.equal(row.due_date, '2026-10-01'); assert.equal(row.effective_due_date, row.baseline_due_date); assert.equal(row.verified_by, null);
    }
    assert.equal(rows[1].verification_type, 'manual');
    const q = f.state.queries.map(q => q.query), index = s => q.findIndex(x => x.includes(s));
    assert.ok(index('from "users"') < index('from "research_groups"'));
    assert.ok(index('from "research_groups"') < index('from "group_members"'));
    assert.ok(index('pg_advisory_xact_lock_shared(84386, 0)') < index('from "research_milestone_templates"'));
    assert.equal(f.state.rows.activity_logs.at(-1).action, 'Research Project Created');
});
test('absent, mismatched and malformed school years create unconfigured papers', async () => {
    for (const label of [null, '', '2025-2026', '2026/2027', '2026-2028', '2026-2027 ']) {
        const f = fixture(); await f.mutate('activate', (await f.create()).data); f.state.rows.research_groups[0].school_year = label;
        assert.equal((await f.paper()).paper.milestoneTemplateId, null); assert.equal(f.state.rows.research_milestones.length, 0);
    }
    const f = fixture(); assert.equal((await f.paper()).assignedTemplateId, null);
});
test('assignment and audit failures roll back; template audit failure returns sanitized uncertainty', async () => {
    for (const table of ['research_milestones', 'activity_logs']) {
        const f = fixture(); await f.mutate('activate', (await f.create()).data);
        const before = JSON.stringify(f.state.rows); f.state.failTable = table;
        await assert.rejects(f.paper()); assert.equal(JSON.stringify(f.state.rows), before);
    }
    const f = fixture(), row = (await f.create()).data; f.state.failTable = 'activity_logs';
    const result = await f.mutate('activate', row); assert.equal(result.success, false); assert.doesNotMatch(result.message, /PRIVATE/);
    assert.equal(f.state.rows.research_milestone_templates[0].lifecycle_state, 'Draft');
});
test('transactions recheck Main authority and Student account, membership and active group', async () => {
    for (const change of [f => { f.state.rows.users[0].is_active = false; }, f => { f.state.rows.users[0].role_id = 1; },
        f => { f.state.rows.main_adviser_designation[0].main_adviser_id = 99; }]) {
        const f = fixture(); change(f); assert.equal((await f.create()).success, false); assert.equal(f.state.rows.research_milestone_templates.length, 0);
    }
    for (const change of [f => { f.state.rows.users[1].is_active = false; }, f => { f.state.rows.users[1].role_id = 2; },
        f => { f.state.rows.group_members = []; }, f => { f.state.rows.research_groups[0].status = 'archived'; }]) {
        const f = fixture(); change(f); assert.equal(await f.paper(), null); assert.equal(f.state.rows.research_papers.length, 0);
    }
});
test('production service/action keep activation closed and reject caller-supplied release options', async () => {
    const f = fixture(), row = (await f.create()).data;
    const service = f.serviceModule.createResearchMilestoneTemplateService(f.repository, async () => f.state.actor);
    const action = load('lib/actions/research-milestone-template.action.ts', {
        '@/lib/services/research-milestone-template.service': { mutateResearchMilestoneTemplate: service.mutate },
        'next/cache': { revalidatePath: () => assert.fail('blocked action must not revalidate') },
    });
    assert.equal((await action.mutateResearchMilestoneTemplateAction({ operation: 'activate', templateId: row.id, expectedRevision: row.revision, activationReady: true })).success, false);
    assert.equal((await service.mutate({ operation: 'activate', templateId: row.id, expectedRevision: row.revision })).success, false);
    assert.equal(f.state.rows.research_milestone_templates[0].lifecycle_state, 'Draft');
});
test('assigned papers reject extra milestones and incompatible old action payloads', async () => {
    const f = fixture(); await f.mutate('activate', (await f.create()).data); const { paper } = await f.paper();
    await assert.rejects(f.progress.withPaper(2, 2, paper.id, scope => scope.create('Extra', '2026-12-02')), /cannot add individual/);
    const action = load('lib/actions/research-progress.action.ts', {
        '@/lib/services/research-progress.service': { mutateResearchProgress: f.progressService.mutate }, 'next/cache': { revalidatePath: () => {} },
    });
    for (const assigned of [true, false]) {
        f.state.rows.research_papers[0].milestone_template_id = assigned ? 1 : null;
        f.state.rows.research_milestones[0].verification_type = assigned ? 'manuscript' : 'manual';
        const before = JSON.stringify(f.state.rows.research_milestones);
        for (const operation of ['edit', 'verify', 'link']) {
            f.state.actor = { userId: operation === 'link' ? 3 : 2, roleId: operation === 'link' ? 3 : 2 };
            const result = await action.mutateResearchProgressAction({ operation, paperId: paper.id, milestoneId: 1, expectedRevision: 0,
                ...(operation === 'edit' ? { title: 'Changed', dueDate: '2027-01-01' } : {}), ...(operation === 'link' ? { submissionId: 1 } : {}) });
            assert.equal(result.success, false);
        }
        assert.equal(JSON.stringify(f.state.rows.research_milestones), before); f.state.actor = { userId: 2, roleId: 2 };
        const read = await f.progressService.read({ paperId: paper.id }); assert.equal(read.data.milestones[0].canMutate, true);
        if (assigned) assert.equal(read.data.canCreate, false);
    }
});
test('unconfigured manuscript create/patch remain authorized in the actual repository', async () => {
    const f = fixture(), { paper } = await f.paper();
    const saved = await f.progress.withPaper(2, 2, paper.id, async scope => scope.patch(await scope.create('Legacy', '2026-12-02'), { title: 'Legacy edited' }));
    assert.equal(saved.title, 'Legacy edited'); assert.equal(saved.revision, 1);
});
test('schema metadata contract: composite identities and explicit type/attribution checks (not PostgreSQL execution)', () => {
    const config = getTableConfig(schema.researchMilestones), fks = Object.fromEntries(config.foreignKeys.map(fk => [fk.getName(), fk]));
    const ref = fks.research_milestones_current_manual_attempt_fk.reference();
    assert.deepEqual(ref.columns.map(c => c.name), ['current_manual_attempt_id', 'id']); assert.deepEqual(ref.foreignColumns.map(c => c.name), ['id', 'milestone_id']);
    assert.equal(fks.research_milestones_current_manual_attempt_fk.onDelete, 'restrict');
    for (const name of ['research_milestones_paper_template_fk', 'research_milestones_requirement_template_fk']) {
        assert.equal(fks[name].reference().columns.at(-1).name, 'template_id'); assert.equal(fks[name].onDelete, 'restrict');
    }
    const attempts = getTableConfig(schema.researchMilestoneVerificationAttempts);
    assert.ok(attempts.uniqueConstraints.some(u => u.columns.map(c => c.name).join() === 'id,milestone_id'));
    const sql = new PgDialect().sqlToQuery(config.checks.find(c => c.name === 'research_milestones_verification_check').value).sql;
    assert.match(sql, /verification_type" = 'manual' and .*submission_id" is null/s); assert.match(sql, /verified_by" is not null and .*current_manual_attempt_id" is not null/s);
    const resolution = new PgDialect().sqlToQuery(attempts.checks.find(c => c.name.endsWith('_resolution_check')).value).sql;
    for (const field of ['requested_by', 'resolved_by', 'resolved_at', 'return_reason', 'verification_notes']) assert.match(resolution, new RegExp(`${field}" is not null`));
    assert.match(resolution, /'Returned', 'Superseded'/); assert.match(resolution, /return_reason" ~ '\[\^\[:space:\]\]'/);
});
test('migration artifacts: one 0030, immutable prefix, linkage, preservation and FK prerequisite order', () => {
    const journal = JSON.parse(fs.readFileSync('db/migrations/meta/_journal.json'));
    const oldJournal = JSON.parse(cp.execFileSync('git', ['show', 'ca94841c73f7bebe03b3274092f64a358e0c3036:db/migrations/meta/_journal.json']));
    assert.deepEqual(journal.entries.slice(0, -1), oldJournal.entries); assert.equal(journal.entries.at(-1).tag, '0030_thin_deathstrike');
    assert.deepEqual(fs.readdirSync('db/migrations').filter(p => p.startsWith('0030')), ['0030_thin_deathstrike.sql']);
    const before = JSON.parse(fs.readFileSync('db/migrations/meta/0029_snapshot.json')), after = JSON.parse(fs.readFileSync('db/migrations/meta/0030_snapshot.json'));
    assert.equal(after.prevId, before.id);
    for (const [name, table] of Object.entries(before.tables)) for (const [kind, values] of Object.entries(table)) {
        if (values && typeof values === 'object') for (const [key, value] of Object.entries(values)) {
            if (name === 'public.research_milestones' && key === 'research_milestones_verification_check') continue;
            assert.deepEqual(after.tables[name][kind][key], value, `${name}.${kind}.${key} preserved`);
        }
    }
    const sql = fs.readFileSync('db/migrations/0030_thin_deathstrike.sql', 'utf8');
    assert.doesNotMatch(sql, /(^|;|\n)\s*(DROP TABLE|DROP COLUMN|TRUNCATE|DELETE FROM|INSERT INTO|UPDATE |GRANT )/i);
    assert.equal((sql.match(/DROP CONSTRAINT/g) || []).length, 1);
    assert.ok(sql.indexOf('ADD CONSTRAINT "research_papers_id_template_unique"') < sql.indexOf('ADD CONSTRAINT "research_milestones_paper_template_fk"'));
    assert.ok(sql.indexOf('CONSTRAINT "research_verification_attempts_id_milestone_unique"') < sql.indexOf('ADD CONSTRAINT "research_milestones_current_manual_attempt_fk"'));
    assert.ok(sql.indexOf('DROP CONSTRAINT "research_milestones_verification_check"') < sql.indexOf('ADD CONSTRAINT "research_milestones_verification_check"'));
});
