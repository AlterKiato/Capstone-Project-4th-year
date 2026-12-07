/* eslint-disable @typescript-eslint/no-require-imports */
// Offline query compilation and service routing only; no database or environment access.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), ts = require('typescript');
const { drizzle } = require('drizzle-orm/postgres-js');
const { sql } = require('drizzle-orm');
const schema = require('../db/schema/index.ts');
const { ROLE_IDS } = require('../lib/auth/roles.ts');

function load(file, mocks) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText, { exports, require(id) {
        if (id === 'server-only') return {};
        if (Object.hasOwn(mocks, id)) return mocks[id];
        if (id.startsWith('.') || id.startsWith('@/')) throw Error(`Unexpected dependency: ${id}`);
        return require(id);
    } });
    return exports;
}

test('MRA directory query keeps the outer group ID qualified inside the RA name subquery', async () => {
    const database = drizzle.mock({ schema });
    const queries = [];
    const group = { id: 10, groupName: 'Synthetic group', leaderMemberId: null, researchAdviserName: 'Synthetic RA' };
    const rows = [[group], [], []];
    const db = { select(...args) {
        const query = database.select(...args), from = query.from.bind(query);
        query.from = (...tables) => {
            const builder = from(...tables), orderBy = builder.orderBy.bind(builder);
            builder.orderBy = (...orders) => {
                queries.push(orderBy(...orders).toSQL());
                return Promise.resolve(rows.shift());
            };
            return builder;
        };
        return query;
    } };
    const main = { currentMainAdviserPredicate: id => sql`exists (select 1 from main_adviser_designation m where m.main_adviser_id=${id})` };
    const review = load('lib/repositories/research-adviser.repository.ts', {
        '@/lib/db': { db }, '@/db/schema': schema, './research-supervision.repository': main, './group-message-read-state.repository': {},
    });
    const repository = load('lib/repositories/adviser-groups.repository.ts', {
        '@/lib/db': { db }, '@/db/schema': schema, '@/lib/auth/roles': { ROLE_IDS },
        './research-supervision.repository': main, './research-adviser.repository': review,
    });
    const result = await repository.readAdviserGroups(2);
    assert.match(queries[0].sql, /ga\.group_id=research_groups\.id/);
    assert.doesNotMatch(queries[0].sql, /ga\.group_id="id"/);
    assert.match(queries[0].sql, /ga\.ended_at is null/);
    assert.match(queries[0].sql, /ra\.revoked_at is null and u\.is_active=true and u\.role_id=2/);
    assert(queries.every(query => query.params.includes(2)), 'All directory reads retain MRA scope');
    assert(queries.every(query => /ra_group.status='active'/.test(query.sql) && /ga\.group_id=research_groups\.id/.test(query.sql)), 'Every directory read retains current assigned-group scope');
    assert.equal(result[0].researchAdviserName, 'Synthetic RA');
});

test('directory service permits current Main and scoped RA reads, but denies revoked authority and rechecks after reading', async () => {
    let isMain = true, authorized = true, revokeDuringRead = false;
    const reads = [];
    const account = { userId: 2, email: 'synthetic@example.test' };
    const groups = [{ id: 10 }];
    const service = load('lib/services/adviser-groups.service.ts', {
        '@/lib/auth/authorization': { requireRole: async () => ({ userId: 2 }) },
        '@/lib/auth/roles': { ROLE_IDS },
        '@/lib/auth/main-adviser': { getCurrentMainAdviser: async () => isMain ? account : null },
        '@/lib/auth/research-adviser': { getCurrentReviewAdviser: async id => authorized && id === account.userId ? account : null },
        '@/lib/repositories/adviser-groups.repository': { readAdviserGroups: async id => { reads.push(id); if (revokeDuringRead) authorized = false; return groups; } },
        '@/lib/repositories/research-group.repository': {}, './group-member.services': {},
    });
    const result = await service.getAdviserGroupsDirectory();
    assert.equal(result.email, account.email);
    assert.equal(result.groups, groups);
    assert.equal(result.canManage, true);
    isMain = false;
    const ra = await service.getAdviserGroupsDirectory();
    assert.equal(ra.groups, groups); assert.equal(ra.canManage, false);
    assert.deepEqual(reads, [2, 2], 'Repository reads receive the current actor, never a client-selected group or Adviser');
    authorized = false;
    assert.equal(await service.getAdviserGroupsDirectory(), null);
    assert.equal(reads.length, 2);
    authorized = true; revokeDuringRead = true;
    assert.equal(await service.getAdviserGroupsDirectory(), null);
    assert.equal(reads.length, 3);
});
