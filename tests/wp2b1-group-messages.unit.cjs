/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { execFileSync } = require('node:child_process');
const { getTableConfig, PgDialect } = require('drizzle-orm/pg-core');
const { readMigrationFiles } = require('drizzle-orm/migrator');
const { groupMessages } = require('../db/schema/index.ts');
const operator = require('../scripts/migrate-local-group-leadership.cjs');
const baseline = 'd906dea8228cbc3267859d7864400463519dec7a';
const before = JSON.parse(fs.readFileSync('db/migrations/meta/0024_snapshot.json'));
const after = JSON.parse(fs.readFileSync('db/migrations/meta/0025_snapshot.json'));
const journal = JSON.parse(fs.readFileSync('db/migrations/meta/_journal.json'));

test('B1 appends exactly 0025 and preserves all prior SQL, snapshots, journal and schema objects', () => {
    const prior = JSON.parse(execFileSync('git', ['show', `${baseline}:db/migrations/meta/_journal.json`]));
    assert.deepEqual(journal.entries.slice(0, 25), prior.entries); assert.equal(journal.entries.length, 27); assert.equal(journal.entries[26].tag, "0026_group_message_read_states");
    assert.equal(journal.entries[25].tag, '0025_group_messages'); assert.ok(journal.entries[25].when > journal.entries[24].when);
    for (const e of prior.entries) for (const file of [`db/migrations/${e.tag}.sql`, `db/migrations/meta/${String(e.idx).padStart(4,'0')}_snapshot.json`])
        assert.deepEqual(fs.readFileSync(file), execFileSync('git', ['show', `${baseline}:${file}`]));
    assert.equal(after.prevId, before.id);
    const old = structuredClone(after); delete old.tables['public.group_messages']; old.id = before.id; old.prevId = before.prevId;
    assert.deepEqual(old, before);
    assert.equal(readMigrationFiles({ migrationsFolder: 'db/migrations' }).length, 27);
});

test('B1 schema has only five required fields, restrictive historical identity and one deterministic history index', () => {
    const config = getTableConfig(groupMessages), table = after.tables['public.group_messages'];
    assert.deepEqual(config.columns.map(c => c.name), ['id','group_id','sender_id','content','created_at']);
    for (const c of config.columns) { assert.equal(c.notNull, true); assert.equal(c.getSQLType(), table.columns[c.name].type); }
    assert.equal(table.columns.id.primaryKey, true); assert.equal(table.columns.id.type, 'serial');
    assert.equal(table.columns.content.type, 'text'); assert.equal(table.columns.created_at.type, 'timestamp with time zone');
    assert.equal(table.columns.created_at.default, 'now()'); assert.equal(config.foreignKeys.length, 2);
    for (const key of config.foreignKeys) { assert.equal(key.onDelete, 'restrict'); assert.equal(key.onUpdate, 'no action'); }
    assert.equal(config.indexes.length, 1);
    assert.deepEqual(config.indexes[0].config.columns.map(c => c.name), ['group_id','created_at','id']);
    assert.equal(config.checks.length, 1);
    const check = new PgDialect().sqlToQuery(config.checks[0].value).sql;
    assert.match(check, /char_length.*between 1 and 2000/); assert.ok(check.includes("~ '[^[:space:]]'"));
    const sql = fs.readFileSync('db/migrations/0025_group_messages.sql','utf8');
    assert.doesNotMatch(sql, /\b(?:DROP|TRUNCATE|INSERT|DELETE|CASCADE|TRIGGER)\b(?! restrict)/i);
    assert.equal((sql.match(/CREATE TABLE/g) ?? []).length, 1);
});

test('B1 guarded runner pins 0025, validates the 25/26 ledger and rejects mismatched step/source/target', () => {
    const migrations = operator.pending(true); assert.equal(migrations.length, 26); assert.equal(migrations[25].hash, operator.MESSAGES_MIGRATION);
    assert.equal(operator.pending().length, 25); // Completed A2 retains its original prefix contract.
    assert.equal(operator.argumentsFor(['--inspect'], true), 'inspect');
    assert.equal(operator.argumentsFor(['--execute','--confirm-target',operator.TARGET,'--confirm-source',operator.MESSAGES_SOURCE], true), 'execute');
    for (const source of [operator.SOURCE, 'wrong']) assert.throws(() => operator.argumentsFor(['--execute','--confirm-target',operator.TARGET,'--confirm-source',source], true));
    assert.throws(() => operator.argumentsFor(['--execute','--confirm-target','preview','--confirm-source',operator.MESSAGES_SOURCE], true));
    const ledger = migrations.map((m,i) => ({ id:i+1,hash:m.hash,created_at:String(m.folderMillis) }));
    operator.ledgerMatches(ledger.slice(0,25),25,true); operator.ledgerMatches(ledger,26,true);
    assert.throws(() => operator.ledgerMatches(ledger,25,true));
    const corrupt = structuredClone(ledger); corrupt[25].hash = 'wrong'; assert.throws(() => operator.ledgerMatches(corrupt,26,true));
    assert.throws(() => operator.withoutMessages({ relations:[{name:'group_messages'}] },false));
    assert.throws(() => operator.withoutMessages({ relations:[{name:'group_messages_unreviewed'}] },false));
    assert.doesNotThrow(() => operator.withoutMessages({relations:[],columns:[],constraints:[],indexes:[]},false));
});

test('B1 actual PostgreSQL constraints and ordering in the established disposable cluster', { skip: process.env.WP2B1_DISPOSABLE_POSTGRES !== '1' }, async () => {
    const postgres = require('postgres'), { drizzle } = require('drizzle-orm/postgres-js'), { migrate } = require('drizzle-orm/postgres-js/migrator');
    const { randomUUID } = require('node:crypto');
    const target = { host:'127.0.0.1',port:55439,username:'r2_disposable',database:'postgres',max:1,onnotice() {},connection:{statement_timeout:10000,lock_timeout:3000} };
    async function verify(sql) {
        const [i] = await sql`select current_user as actor, host(inet_server_addr()) as address, inet_server_port() as port, current_setting('data_directory') as directory, current_setting('listen_addresses') as listen`;
        assert.equal(i.actor,'r2_disposable'); assert.equal(i.address,'127.0.0.1'); assert.equal(i.port,55439); assert.equal(i.listen,'127.0.0.1');
        assert.equal(path.resolve(i.directory).toLowerCase(),path.resolve('test-results/r2/pgdata').toLowerCase());
    }
    const root = postgres(target); let sql;
    try {
        await verify(root); const name = 'wp2b1_' + randomUUID().replaceAll('-',''); await root`create database ${root(name)}`;
        sql = postgres({ ...target,database:name }); await verify(sql); assert.equal((await sql`select current_database() as name`)[0].name,name);
        assert.equal((await sql`select count(*)::int as count from pg_tables where schemaname='public'`)[0].count,0);
        await migrate(drizzle(sql),{migrationsFolder:'db/migrations'});
        const { catalog } = require('../scripts/migrate-local-submission-evaluations.cjs'); operator.verifyMessages(require('../scripts/migrate-local-message-read-states.cjs').oldCatalog(await catalog(sql)));
        await sql`insert into role(id,name) values(3,'Student')`;
        const [user] = await sql`insert into users(first_name,last_name,email,password,role_id) values('Synthetic','Disposable','synthetic@example.invalid','not-a-login-hash',3) returning id`;
        const [group] = await sql`insert into research_groups(group_name,strand,section,school_year,adviser_id) values('Synthetic','STEM','A','2026',${user.id}) returning id`;
        await sql.begin(async tx => {
            for (const content of ['', ' \t\r\n ', 'x'.repeat(2001)]) await assert.rejects(tx.savepoint(t => t`insert into group_messages(group_id,sender_id,content) values(${group.id},${user.id},${content})`),e=>e.code==='23514');
            await assert.rejects(tx.savepoint(t => t`insert into group_messages(group_id,sender_id,content) values(${group.id},${user.id},null)`),e=>e.code==='23502');
            await assert.rejects(tx.savepoint(t => t`insert into group_messages(group_id,sender_id,content) values(999999,${user.id},'invalid group')`),e=>e.code==='23503');
            await assert.rejects(tx.savepoint(t => t`insert into group_messages(group_id,sender_id,content) values(${group.id},999999,'invalid sender')`),e=>e.code==='23503');
            const [first] = await tx`insert into group_messages(group_id,sender_id,content) values(${group.id},${user.id},${'x'.repeat(2000)}) returning id,created_at`;
            const [second] = await tx`insert into group_messages(group_id,sender_id,content) values(${group.id},${user.id},'<b>plain text</b>') returning id,created_at`;
            assert.equal(String(first.created_at),String(second.created_at)); assert.ok(second.id>first.id);
            const rows = await tx`select id from group_messages where group_id=${group.id} order by created_at,id`;
            assert.deepEqual(rows.map(r=>r.id),[first.id,second.id]);
            await assert.rejects(tx.savepoint(t => t`delete from research_groups where id=${group.id}`),e=>['23503','23001'].includes(e.code));
            await assert.rejects(tx.savepoint(t => t`delete from users where id=${user.id}`),e=>['23503','23001'].includes(e.code));
        });
        console.log('Disposable B1 database:',name);
    } finally { await sql?.end({timeout:2}); await root.end({timeout:2}); }
});
