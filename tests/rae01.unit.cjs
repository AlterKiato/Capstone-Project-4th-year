/* eslint-disable @typescript-eslint/no-require-imports */
// RAE-01 offline checks. No environment, database, Storage or network access.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const { PgDialect, getTableConfig } = require('drizzle-orm/pg-core');
const { getTableName } = require('drizzle-orm');
const schema = require('../db/schema/index.ts');
const dialect = new PgDialect();
function load(file, mocks = {}) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, { exports, require(id) {
        if (id === 'server-only') return {};
        if (Object.hasOwn(mocks, id)) return mocks[id];
        if (id === '@/lib/db' || /postgres|dotenv/.test(id)) throw Error('Live adapter forbidden');
        return require(id.startsWith('@/') ? path.resolve(id.slice(2)) : id);
    } });
    return exports;
}
function repositoryFixture(queue = []) {
    const writes = [], locks = [], conditions = [];
    const tx = {
        select() {
            assert(queue.length, 'Unexpected query');
            const rows = queue.shift();
            const query = { from() { return query; }, where(value) { conditions.push(value); return query; }, orderBy() { return query; }, limit() { return query; },
                for(mode) { locks.push(mode); return query; }, then(resolve, reject) { return Promise.resolve(rows).then(resolve, reject); } };
            return query;
        },
        insert(table) { return { values(values) { writes.push({ table: getTableName(table), values }); return { returning: async () => [{ id: 90 }], then: resolve => Promise.resolve([]).then(resolve) }; } }; },
        update(table) { return { set(values) { writes.push({ table: getTableName(table), values }); return { where: async () => [] }; } }; },
    };
    const repository = load('lib/repositories/research-adviser.repository.ts', {
        '@/lib/db': { db: { ...tx, transaction: work => work(tx) } },
        './research-supervision.repository': { lockCurrentMainAdviser: async () => null },
    });
    return { repository, writes, locks, queue, conditions };
}
test('generated schema has two bounded positions, exclusive live accounts and one active group assignment', () => {
    const snapshot = JSON.parse(fs.readFileSync('db/migrations/meta/0036_snapshot.json'));
    for (const table of [schema.researchAdviserDesignations, schema.researchGroupAdviserAssignments, schema.mainAdviserDesignation]) {
        const config = getTableConfig(table), generated = snapshot.tables['public.' + config.name];
        for (const c of config.checks) assert.equal(generated.checkConstraints[c.name].value, dialect.sqlToQuery(c.value).sql);
        for (const i of config.indexes) {
            assert.equal(generated.indexes[i.config.name].isUnique, i.config.unique);
            if (i.config.where) assert.equal(generated.indexes[i.config.name].where, dialect.sqlToQuery(i.config.where).sql);
        }
    }
    const ra = snapshot.tables['public.research_adviser_designations'];
    assert.match(ra.checkConstraints.research_adviser_position_check.value, /in \(1, 2\)/);
    assert(ra.indexes.research_adviser_active_position_unique.isUnique);
    assert(ra.indexes.research_adviser_active_account_unique.isUnique);
    assert(snapshot.tables['public.research_group_adviser_assignments'].indexes.research_group_active_adviser_unique.isUnique);
});
test('RA scope rechecks role, active account, current designation and active exact group', () => {
    const { repository } = repositoryFixture();
    const q = dialect.sqlToQuery(repository.assignedResearchAdviserPredicate(5, 12));
    assert.match(q.sql, /ra_account.is_active=true and ra_account.role_id=2/);
    assert.match(q.sql, /not exists.*main_adviser_designation/);
    assert.match(q.sql, /ga.ended_at is null/);
    assert.match(q.sql, /ra.revoked_at is null and ra_group.status='active'/);
    assert.deepEqual(q.params, [5, 12, 5]);
});
const admin = { id: 1, isActive: true, roleId: 1 }, adviser = { id: 3, isActive: true, roleId: 2 };
const main = { mainAdviserId: 2, revision: 7 };
const input = { position: 1, adviserId: 3, expectedRevision: 7 };
test('repository denies current non-Admin, stale configuration, MRA and duplicate designation without writes', async () => {
    for (const [queue, kind] of [
        [[[{ ...admin, roleId: 2 }, adviser]], 'denied'],
        [[[{ ...admin, isActive: false }, adviser]], 'denied'],
        [[[admin, adviser], { ...main, revision: 8 }].map((v, i) => i === 1 ? [v] : v), 'stale'],
        [[[admin, { ...adviser, isActive: false }], [main]], 'ineligible'],
        [[[admin, adviser], [{ ...main, mainAdviserId: 3 }]], 'ineligible'],
        [[[admin, adviser], [main], [{ id: 8, position: 2, adviserId: 3 }]], 'ineligible'],
    ]) {
        const fixture = repositoryFixture(queue);
        assert.equal((await fixture.repository.replaceResearchAdviser(1, input)).kind, kind);
        assert.equal(fixture.writes.length, 0);
    }
});
test('eligible designation appends actor history, audits and advances the shared stale-state revision', async () => {
    const { repository, writes, locks, queue } = repositoryFixture([[admin, adviser], [main], []]);
    assert.equal((await repository.replaceResearchAdviser(1, input)).kind, 'updated');
    assert.equal(queue.length, 0);
    assert.deepEqual(locks, ['update', 'update', 'update']);
    assert.deepEqual(writes.map(w => w.table), ['research_adviser_designations', 'activity_logs', 'main_adviser_designation']);
    assert.equal(writes[0].values.designatedBy, 1);
    assert.equal(writes[0].values.adviserId, 3);
});
test('service validates strict confirmed inputs and live Admin/Main authority before repository mutation', async () => {
    let actor = { userId: 1, roleId: 1 }, mainActor = null, writes = 0;
    const service = load('lib/services/research-supervision.service.ts', {
        '@/lib/auth/current-account': { getCurrentAccount: async () => actor },
        '@/lib/auth/main-adviser': { getCurrentMainAdviser: async () => mainActor },
        '@/lib/repositories/research-supervision.repository': {},
        '@/lib/repositories/research-adviser.repository': {
            replaceResearchAdviser: async () => { writes++; return { kind: 'updated' }; },
            assignGroupResearchAdviser: async () => { writes++; return { kind: 'updated' }; },
        },
    });
    const designate = { ...input, confirmed: true };
    for (const patch of [{ position: 3 }, { confirmed: false }, { adviserId: -1 }, { extra: true }])
        assert.equal((await service.designateResearchAdviser({ ...designate, ...patch })).success, false);
    actor = { userId: 3, roleId: 2 };
    assert.equal((await service.designateResearchAdviser(designate)).success, false);
    assert.equal((await service.assignResearchAdviser({ groupId: 12, designationId: 90, expectedRevision: 0, confirmed: true })).success, false);
    assert.equal(writes, 0);
    actor = { userId: 1, roleId: 1 };
    assert.equal((await service.designateResearchAdviser(designate)).success, true);
    mainActor = { userId: 2, roleId: 2 };
    assert.equal((await service.assignResearchAdviser({ groupId: 12, designationId: 90, expectedRevision: 0, confirmed: true })).success, true);
    assert.equal(writes, 2);
});
test('retired service calls deny even if a legacy repository would grant access', async () => {
    const co = load('lib/services/co-adviser.service.ts', {
        '@/lib/auth/current-account': { getCurrentAccount() { throw Error('No legacy lookup permitted'); } },
        '@/lib/auth/main-adviser': {}, '@/lib/services/notification.service': {},
        '@/lib/repositories/co-adviser.repository': { liveDelegationEnabled: () => false },
    });
    for (const name of ['delegateCoAdvisers', 'cancelCoAdviserAssignment', 'submitCoAdviserRecommendation', 'getCoAdviserWorkspace', 'getCoAdviserAssignment', 'getCoAdviserEvaluation', 'getRecommendationForOfficialDraft'])
        assert.equal((await co[name]({ assignmentId: 1, submissionId: 1 })).success, false, name);
});
test('message policy excludes historical delegations; migration retains records and fences old writers', () => {
    const { groupMessageReadingAccess } = require('../lib/repositories/group-message-access.ts');
    const q = dialect.sqlToQuery(groupMessageReadingAccess(3));
    assert.doesNotMatch(q.sql, /co_adviser|research_adviser_designations/);
    assert.match(q.sql, /group_members/); assert.match(q.sql, /d.main_adviser_id = reader.id/);
    const migration = fs.readFileSync('db/migrations/0036_research_adviser_foundation.sql', 'utf8');
    assert.match(migration, /closure_reason='rae-01-retired' WHERE state='open'/);
    assert.match(migration, /retired_co_adviser_guard BEFORE INSERT OR UPDATE OR DELETE/);
    assert.doesNotMatch(migration, /DROP TABLE|DELETE FROM co_adviser_review_assignments/i);
});
test('new audit descriptions remain visible through the existing allowlisted Admin projection', () => {
    const { safeActivityDescription } = require('../lib/validations/admin-activity.ts');
    for (const [action, description] of [
        ['Research Adviser Designated', 'Position 1; designation 9; Adviser 3.'],
        ['Research Adviser Designation Removed', 'Designation 9; Adviser 3; closed 2 group assignments.'],
        ['Research Group Adviser Assigned', 'Group 12; designation direct -> 9.'],
        ['Research Group Adviser Assignment Closed', 'Group 12; assignment 20; designation-revoked.'],
    ]) assert.equal(safeActivityDescription(action, description), description);
});

test('redesignated RA lookup selects the live designation rather than a revoked historical row', async () => {
    const { repository, conditions } = repositoryFixture([[{ designationId: 20, position: 1 }]]);
    assert.equal((await repository.findCurrentResearchAdviser(3)).designationId, 20);
    assert.match(dialect.sqlToQuery(conditions[0]).sql, /"research_adviser_designations"\."revoked_at" is null/);
});

test('retired delegated PDF path cannot contact Storage or mint a signed capability', async () => {
    let signed = 0;
    const mocks = { '@/lib/auth/main-adviser': {}, '@/lib/services/storage.service': {
        createResearchDocumentSignedUrl() { signed++; throw Error('Signing forbidden'); },
    } };
    for (const name of ['submission', 'research-paper', 'research-group', 'group-member', 'user'])
        mocks[`@/lib/repositories/${name}.repository`] = {};
    const service = load('lib/services/submission-document.service.ts', mocks);
    assert.equal(await service.createDelegatedSubmissionDocumentUrl(1, 1, 3), null);
    assert.equal(signed, 0);
});

test('RA/legacy delegate cannot start or recover a delegated AI session', async () => {
    const service = load('lib/services/adviser-research-assistant.service.ts', {
        '@/lib/auth/main-adviser': { getCurrentMainAdviser: async () => null },
        '@/lib/auth/current-account': { getCurrentAccount: async () => ({ userId: 3, roleId: 2 }) },
        '@/lib/repositories/adviser-submission.repository': {
            canAccessResearchDemoSubmission() { throw Error('Main scope must not be reached'); },
        },
    });
    assert.equal((await service.getResearchDemoAvailability({ submissionId: 1, assignmentId: 1 })).success, false);
});
