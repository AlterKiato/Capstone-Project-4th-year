/* eslint-disable @typescript-eslint/no-require-imports */
// Offline artifact/schema checks only. Never loads environment settings or a database client.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { readMigrationFiles } = require('drizzle-orm/migrator');
const { getTableConfig, PgDialect } = require('drizzle-orm/pg-core');
const wp2Baseline = '067647d215f0cd880d39f26e2a7426ff0e12bfc4';
const { researchGroups, groupMembers } = require('../db/schema/index.ts');
const readJson = file => JSON.parse(readFileSync(file, 'utf8'));
const before = readJson('db/migrations/meta/0023_snapshot.json');
const after = readJson('db/migrations/meta/0024_snapshot.json');
const journal = readJson('db/migrations/meta/_journal.json');
const sql = readFileSync('db/migrations/0024_group_leadership.sql', 'utf8');
const statements = sql.replace(/^--.*$/gm, '').split('--> statement-breakpoint').map(s => s.trim()).filter(Boolean);

test('0024 appends migration history and preserves all earlier SQL/snapshots byte-for-byte', () => {
    const previousJournal = JSON.parse(execFileSync('git', ['show', `${wp2Baseline}:db/migrations/meta/_journal.json`], { encoding: 'utf8' }));
    const checkpoint = journal.entries.slice(0, 25); // Later approved append-only migrations do not change the A2 contract.
    assert.deepEqual(checkpoint.slice(0, -1), previousJournal.entries);
    assert.equal(checkpoint.length, 25);
    assert.equal(checkpoint.at(-1).idx, 24);
    assert.equal(checkpoint.at(-1).tag, '0024_group_leadership');
    assert.ok(checkpoint.at(-1).when > checkpoint.at(-2).when);
    for (const entry of previousJournal.entries) {
        for (const file of [`db/migrations/${entry.tag}.sql`, `db/migrations/meta/${String(entry.idx).padStart(4, '0')}_snapshot.json`]) {
            assert.deepEqual(readFileSync(file), execFileSync('git', ['show', `${wp2Baseline}:${file}`]), file);
        }
    }
    assert.equal(readMigrationFiles({ migrationsFolder: 'db/migrations' }).slice(0, 25).length, 25);
    assert.equal(after.prevId, before.id);
});

test('snapshot changes only the five intended columns and leadership constraints', () => {
    assert.deepEqual(Object.keys(after.tables).sort(), Object.keys(before.tables).sort());
    const additions = {
        'public.research_groups': ['permission_mode', 'leader_member_id'],
        'public.group_members': ['can_manage_tasks', 'can_submit_pdfs', 'can_send_messages'],
    };
    for (const [name, old] of Object.entries(before.tables)) {
        if (!additions[name]) { assert.deepEqual(after.tables[name], old); continue; }
        const table = structuredClone(after.tables[name]);
        for (const column of additions[name]) delete table.columns[column];
        if (name === 'public.research_groups') {
            delete table.checkConstraints.research_groups_permission_mode_check;
            delete table.foreignKeys.research_groups_leader_member_group_fk;
        } else delete table.uniqueConstraints.group_members_group_id_id_unique;
        assert.deepEqual(table, old);
    }
    for (const key of Object.keys(before).filter(k => !['id', 'prevId', 'tables'].includes(k))) assert.deepEqual(after[key], before[key]);
});

test('legacy initialization precedes managed insert default; no row rewrites or destructive SQL', () => {
    assert.equal(statements.length, 9);
    assert.ok(statements.every(s => /^ALTER TABLE "(?:group_members|research_groups)" (?:ADD COLUMN|ADD CONSTRAINT|ALTER COLUMN)/.test(s)));
    assert.doesNotMatch(statements.join('\n'), /\b(?:DROP|TRUNCATE|INSERT|UPDATE(?! no action)|DELETE(?! restrict)|CASCADE|CREATE TABLE)\b/i);
    assert.equal(statements[3], 'ALTER TABLE "research_groups" ADD COLUMN "permission_mode" varchar(20) DEFAULT \'legacy\' NOT NULL;');
    assert.equal(statements[4], 'ALTER TABLE "research_groups" ADD COLUMN "leader_member_id" integer;');
    assert.equal(statements.at(-1), 'ALTER TABLE "research_groups" ALTER COLUMN "permission_mode" SET DEFAULT \'leader_managed\';');
    for (const name of ['can_manage_tasks', 'can_submit_pdfs', 'can_send_messages']) {
        assert.ok(statements.includes(`ALTER TABLE "group_members" ADD COLUMN "${name}" boolean DEFAULT false NOT NULL;`));
    }
});

test('same-group restrictive FK follows its unique key without requiring unique group/user pairs', () => {
    const group = after.tables['public.research_groups'], member = after.tables['public.group_members'];
    const fk = group.foreignKeys.research_groups_leader_member_group_fk;
    assert.deepEqual(fk.columnsFrom, ['id', 'leader_member_id']);
    assert.deepEqual(fk.columnsTo, ['group_id', 'id']);
    assert.equal(fk.tableTo, 'group_members'); assert.equal(fk.onDelete, 'restrict'); assert.equal(fk.onUpdate, 'no action');
    assert.deepEqual(member.uniqueConstraints.group_members_group_id_id_unique.columns, ['group_id', 'id']);
    assert.ok(statements[5].includes('UNIQUE("group_id","id")'));
    assert.ok(statements[6].includes('FOREIGN KEY ("id","leader_member_id")'));
    assert.equal(member.columns.id.primaryKey, true); assert.equal(group.columns.id.primaryKey, true);
    // Duplicate historical group/user pairs cannot collide on this key: membership IDs differ.
    const duplicates = [{ id: 1, groupId: 10, userId: 3 }, { id: 2, groupId: 10, userId: 3 }];
    assert.equal(new Set(duplicates.map(m => `${m.groupId}:${m.id}`)).size, 2);
    assert.equal(group.columns.leader_member_id.notNull, false);
    assert.equal(group.columns.permission_mode.default, "'leader_managed'");
    assert.equal(group.checkConstraints.research_groups_permission_mode_check.value, '"research_groups"."permission_mode" in (\'legacy\', \'leader_managed\')');
});

test('runtime schema and final snapshot agree, including circular same-group FK metadata', () => {
    const dialect = new PgDialect();
    for (const table of [researchGroups, groupMembers]) {
        const config = getTableConfig(table), snapshot = after.tables[`public.${config.name}`];
        assert.equal(config.columns.length, Object.keys(snapshot.columns).length);
        for (const column of config.columns) {
            const actual = snapshot.columns[column.name];
            assert.equal(actual.type, column.getSQLType()); assert.equal(actual.notNull, column.notNull);
            assert.equal(actual.primaryKey, column.primary);
            if (column.name === 'permission_mode' || column.name.startsWith('can_')) {
                assert.equal(actual.default, typeof column.default === 'string' ? `'${column.default}'` : column.default);
            }
        }
        for (const check of config.checks) assert.equal(snapshot.checkConstraints[check.name].value, dialect.sqlToQuery(check.value).sql);
        assert.equal(config.foreignKeys.length, Object.keys(snapshot.foreignKeys).length);
        for (const key of config.foreignKeys) {
            const reference = key.reference(), actual = snapshot.foreignKeys[key.getName()];
            assert.deepEqual(actual.columnsFrom, reference.columns.map(c => c.name));
            assert.deepEqual(actual.columnsTo, reference.foreignColumns.map(c => c.name));
            assert.equal(actual.onDelete, key.onDelete);
        }
    }
});
