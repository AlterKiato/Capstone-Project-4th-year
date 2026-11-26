/* eslint-disable @typescript-eslint/no-require-imports */
// Pinned local-only WP2-A2 (0024) and WP2-B1 (--group-messages, 0025) steps.
// Import is inert. No initialization, fixture insertion, hosted target or automatic retry.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { createHash, randomUUID } = require('node:crypto'), { lookup } = require('node:dns/promises');
const { execFileSync } = require('node:child_process');
const postgres = require('postgres'), { drizzle } = require('drizzle-orm/postgres-js');
const { PgDialect } = require('drizzle-orm/pg-core'), { readMigrationFiles } = require('drizzle-orm/migrator');
const { localConfiguration, catalog, identity, shape, TARGET } = require('./migrate-local-submission-evaluations.cjs');
const { privateFile } = require('./upload-acceptance-safety.ts');
const { catalogDefault } = require('./preview-catalog-contract.ts');
const { CO_EVALUATION_SOURCE_DIGEST } = require('./preview-migration-source.ts');
const SOURCE = '836e2fd5470f6bfd522041b818e60ac557dcf67186a1de06c1ca3cb5e526a164';
const MIGRATION = 'fc52e22d85591afbba214d013c63194302cc3d6a7b0cf8797e5188cec7d11bbd';
const MESSAGES_SOURCE = 'ff4a47939631f7a30291ebe03d6a64e6286eec3e17d66dbdd6bca53c0be52ce2';
const MESSAGES_MIGRATION = '396a4e834f22f79203c30c44737a7874f0cf654854970913c959f0f30b93f4f3';
const messageSnapshot = () => JSON.parse(fs.readFileSync('db/migrations/meta/0025_snapshot.json', 'utf8'));
const bin = 'C:/Program Files/PostgreSQL/18/bin';
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const additions = { research_groups: ['permission_mode', 'leader_member_id'], group_members: ['can_manage_tasks', 'can_submit_pdfs', 'can_send_messages'] };
const unique = 'group_members_group_id_id_unique', foreign = 'research_groups_leader_member_group_fk', check = 'research_groups_permission_mode_check';
const beforeSnapshot = () => JSON.parse(fs.readFileSync('db/migrations/meta/0023_snapshot.json', 'utf8'));
const afterSnapshot = () => JSON.parse(fs.readFileSync('db/migrations/meta/0024_snapshot.json', 'utf8'));
function pending(messages = false) {
    const migrations = readMigrationFiles({ migrationsFolder: 'db/migrations' });
    const journalBytes = fs.readFileSync('db/migrations/meta/_journal.json'), journal = JSON.parse(journalBytes);
    assert.ok([25, 26, 27].includes(migrations.length)); assert.equal(journal.entries.length, migrations.length);
    assert.deepEqual(journal.entries[24], { idx: 24, version: '7', when: migrations[24].folderMillis, tag: '0024_group_leadership', breakpoints: true });
    const sourceHash = (rows, snapshot, bytes) => createHash('sha256').update(JSON.stringify(rows.map(m => ({ hash: m.hash, when: m.folderMillis })))).update(snapshot).update(bytes).digest('hex');
    assert.equal(sourceHash(migrations.slice(0, 24), fs.readFileSync('db/migrations/meta/0023_snapshot.json'), Buffer.from(JSON.stringify({ ...journal, entries: journal.entries.slice(0, 24) }, null, 2))), CO_EVALUATION_SOURCE_DIGEST);
    assert.equal(sourceHash(migrations.slice(0, 25), fs.readFileSync('db/migrations/meta/0024_snapshot.json'), Buffer.from(JSON.stringify({ ...journal, entries: journal.entries.slice(0, 25) }, null, 2))), SOURCE);
    assert.equal(migrations[24].hash, MIGRATION);
    assert.ok(migrations[24].folderMillis > migrations[23].folderMillis);
    if (messages || migrations.length >= 26) {
        assert.ok(migrations.length >= 26);
        assert.deepEqual(journal.entries[25], { idx: 25, version: '7', when: migrations[25].folderMillis, tag: '0025_group_messages', breakpoints: true });
        assert.ok(migrations[25].folderMillis > migrations[24].folderMillis);
        assert.equal(migrations[25].hash, MESSAGES_MIGRATION);
        assert.equal(sourceHash(migrations.slice(0,26), fs.readFileSync('db/migrations/meta/0025_snapshot.json'), Buffer.from(JSON.stringify({...journal,entries:journal.entries.slice(0,26)},null,2))), MESSAGES_SOURCE);
    }
    return messages ? migrations.slice(0,26) : migrations.slice(0, 25);
}
function argumentsFor(args, messages = false) {
    if (args.length === 1 && args[0] === '--inspect') return 'inspect';
    if (args.length === 3 && args[0] === '--verify-installed' && args[1] === '--evidence' && path.isAbsolute(args[2])) return 'installed';
    assert.deepEqual(args, ['--execute', '--confirm-target', TARGET, '--confirm-source', messages ? MESSAGES_SOURCE : SOURCE]);
    return 'execute';
}
function ledgerMatches(rows, count, messages = false) {
    assert.ok((messages ? [25, 26] : [24, 25]).includes(count)); assert.equal(rows.length, count);
    const migrations = pending(messages);
    rows.forEach((r, i) => { assert.equal(r.hash, migrations[i].hash); assert.equal(r.created_at, String(migrations[i].folderMillis));
        assert.ok(Number.isSafeInteger(r.id) && r.id > 0 && (!i || r.id > rows[i - 1].id)); });
}
function legacyCatalog(actual) {
    const result = structuredClone(actual);
    result.columns = result.columns.filter(c => !additions[c.relname]?.includes(c.name));
    result.constraints = result.constraints.filter(c => ![unique, foreign, check].includes(c.name) &&
        !(c.type === 'n' && c.columns?.some(name => additions[c.relname]?.includes(name))));
    result.relations = result.relations.filter(r => r.name !== unique);
    result.indexes = result.indexes.filter(i => i.indexname !== unique);
    return result;
}
function verifyAdded(actual) {
    const snapshot = afterSnapshot();
    for (const [table, columns] of Object.entries(additions)) for (const name of columns) {
        const c = actual.columns.find(c => c.relname === table && c.name === name), expected = snapshot.tables['public.' + table].columns[name];
        assert.ok(c); assert.equal(c.type, expected.type.replace(/^varchar/, 'character varying'));
        assert.equal(c.required, expected.notNull); assert.equal(c.value, catalogDefault(expected)); assert.equal(c.attidentity, ''); assert.equal(c.attgenerated, '');
    }
    const constraints = [unique, foreign, check].map(name => actual.constraints.find(c => c.name === name));
    assert.ok(constraints.every(c => c && c.convalidated && c.enforced && !c.condeferrable && !c.condeferred));
    const [u, f, c] = constraints;
    assert.equal(u.type, 'u'); assert.equal(u.relname, 'group_members'); assert.deepEqual(u.columns, ['group_id', 'id']);
    assert.equal(f.type, 'f'); assert.equal(f.relname, 'research_groups'); assert.equal(f.target, 'group_members'); assert.equal(f.target_schema, 'public');
    assert.deepEqual(f.columns, ['id', 'leader_member_id']); assert.deepEqual(f.referenced, ['group_id', 'id']);
    assert.equal(f.confdeltype, 'r'); assert.equal(f.confupdtype, 'a'); assert.equal(f.confmatchtype, 's');
    assert.equal(c.type, 'c'); assert.equal(c.relname, 'research_groups');
    assert.equal(c.definition, "CHECK (((permission_mode)::text = ANY ((ARRAY['legacy'::character varying, 'leader_managed'::character varying])::text[])))");
    const index = actual.indexes.find(i => i.indexname === unique); assert.ok(index?.indisvalid && index.indisready && index.indislive && index.indimmediate);
    assert.equal(index.indexdef, 'CREATE UNIQUE INDEX group_members_group_id_id_unique ON public.group_members USING btree (group_id, id)');
}
function withoutMessages(actual, installed = true) {
    if (!installed) assert.equal(actual.relations.filter(r => r.name.startsWith('group_messages')).length, 0, 'Unexpected messaging objects before 0025');
    return { ...actual, relations: actual.relations.filter(r => !r.name.startsWith('group_messages')),
        columns: actual.columns.filter(c => c.relname !== 'group_messages'), constraints: actual.constraints.filter(c => c.relname !== 'group_messages'),
        indexes: actual.indexes.filter(i => i.tablename !== 'group_messages') };
}
function verifyMessages(actual) {
    assert.deepEqual(actual.relations.filter(r => r.name.startsWith('group_messages')).map(r => r.name + ':' + r.kind).sort(),
        ['group_messages:r', 'group_messages_id_seq:S', 'group_messages_pkey:i', 'group_messages_group_created_id_idx:i'].sort());
    const table = messageSnapshot().tables['public.group_messages'], columns = actual.columns.filter(c => c.relname === 'group_messages');
    assert.equal(columns.length, 5);
    for (const c of Object.values(table.columns)) {
        const a = columns.find(a => a.name === c.name); assert.ok(a);
        assert.equal(a.type, c.type === 'serial' ? 'integer' : c.type); assert.equal(a.required, true); assert.equal(a.attidentity, ''); assert.equal(a.attgenerated, '');
        assert.equal(a.value, c.type === 'serial' ? "nextval('group_messages_id_seq'::regclass)" : catalogDefault(c));
    }
    const constraints = actual.constraints.filter(c => c.relname === 'group_messages' && c.type !== 'n');
    assert.equal(constraints.length, 4); assert.ok(constraints.every(c => c.convalidated && c.enforced && !c.condeferrable && !c.condeferred));
    assert.deepEqual(constraints.find(c => c.type === 'p')?.columns, ['id']);
    for (const fk of Object.values(table.foreignKeys)) {
        const c = constraints.find(c => c.name === fk.name); assert.ok(c); assert.equal(c.type, 'f');
        assert.equal(c.target, fk.tableTo); assert.equal(c.target_schema, 'public'); assert.equal(c.confdeltype, 'r'); assert.equal(c.confupdtype, 'a'); assert.equal(c.confmatchtype, 's');
        assert.deepEqual(c.columns, fk.columnsFrom); assert.deepEqual(c.referenced, fk.columnsTo);
    }
    assert.equal(constraints.find(c => c.type === 'c')?.definition, "CHECK ((((char_length(content) >= 1) AND (char_length(content) <= 2000)) AND (content ~ '[^[:space:]]'::text)))");
    const indexes = actual.indexes.filter(i => i.tablename === 'group_messages'); assert.equal(indexes.length, 2);
    assert.ok(indexes.every(i => i.indisvalid && i.indisready && i.indislive && i.indimmediate));
    assert.equal(indexes.find(i => i.indexname === 'group_messages_group_created_id_idx')?.indexdef,
        'CREATE INDEX group_messages_group_created_id_idx ON public.group_messages USING btree (group_id, created_at, id)');
}
async function capture(tx, configuration, count, messages = false) {
    const observed = await identity(tx, configuration); pending(messages);
    const ledger = Array.from(await tx`select id,hash,created_at::text as created_at from drizzle.__drizzle_migrations order by created_at,id`); ledgerMatches(ledger, count, messages);
    const actual = await catalog(tx), legacy = messages ? withoutMessages(actual, count === 26) : count === 25 ? legacyCatalog(actual) : actual;
    shape(messages ? legacyCatalog(legacy) : legacy, beforeSnapshot()); if (messages || count === 25) verifyAdded(messages ? legacy : actual);
    if (messages && count === 26) { verifyMessages(actual); assert.equal((await tx`select count(*)::int as count from group_messages`)[0].count, 0); }
    const rows = {};
    for (const table of Object.values((messages ? afterSnapshot() : beforeSnapshot()).tables)) {
        const projection = Object.keys(table.columns).map(c => '"' + c + '"').join(',');
        const identifiers = table.columns.id ? 'min(id::text) as min_id,max(id::text) as max_id' : 'null::text as min_id,null::text as max_id';
        const [row] = await tx.unsafe(`select count(*)::int as count,${identifiers},md5(coalesce(string_agg(h,'' order by h),'')) as hash from (select t.*,md5(row_to_json(t)::text) as h from (select ${projection} from public."${table.name}") t) q`);
        rows[table.name] = row;
    }
    const sequences = {};
    for (const s of await tx`select sequencename,start_value::text,min_value::text,max_value::text,increment_by::text,cycle,cache_size::text,sequenceowner from pg_sequences where schemaname='public' order by sequencename`) {
        if (messages && s.sequencename === 'group_messages_id_seq') continue;
        assert.match(s.sequencename, /^[a-z_][a-z0-9_]*$/);
        const [value] = await tx`select last_value::text,is_called from ${tx('public.' + s.sequencename)}`; sequences[s.sequencename] = { definition: s, value };
    }
    const permissions = { schemas: await tx`select nspname,pg_get_userbyid(nspowner) as owner,nspacl::text from pg_namespace where nspname in ('public','drizzle') order by nspname`,
        database: await tx`select datacl::text from pg_database where datname=current_database()`,
        defaults: await tx`select defaclrole::regrole::text,defaclnamespace::regnamespace::text,defaclobjtype,defaclacl::text from pg_default_acl order by oid` };
    const [duplicates] = await tx`select count(*)::int as count from (select group_id,user_id from group_members group by group_id,user_id having count(*)>1) d`;
    if (!messages && count === 25) {
        assert.equal((await tx`select count(*)::int as count from research_groups where permission_mode <> 'legacy' or leader_member_id is not null`)[0].count, 0);
        assert.equal((await tx`select count(*)::int as count from group_members where can_manage_tasks or can_submit_pdfs or can_send_messages`)[0].count, 0);
    }
    // Driver Result arrays and filtered plain arrays carry the same catalog data.
    // Normalize both baseline and result before strict comparisons or private serialization.
    return structuredClone({ target: TARGET, source: messages ? MESSAGES_SOURCE : SOURCE, identity: observed, ledger, legacy, rows, sequences, permissions, duplicates: duplicates.count, installedCatalog: digest(actual) });
}
function preserve(before, after) {
    for (const key of ['target', 'source', 'identity', 'legacy', 'rows', 'sequences', 'permissions', 'duplicates']) assert.deepEqual(after[key], before[key], key);
    assert.deepEqual(after.ledger.slice(0, before.ledger.length), before.ledger);
}
async function quiet(tx) {
    assert.equal((await tx`select count(*)::int as count from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid()`)[0].count, 0, 'Other database sessions present; stop without terminating them');
}
function binary(name, args, env) {
    return execFileSync(path.join(bin, name + '.exe'), args, { windowsHide: true, env, encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 8 * 1024 * 1024 });
}
function backup(before, configuration, messages = false, unread = false) {
    assert.equal(process.platform, 'win32');
    const kind = unread ? 'wp2b32a-0026' : messages ? 'wp2b1-0025' : 'wp2a2-0024';
    const id = kind + '-' + randomUUID().replaceAll('-', ''), base = path.resolve(process.env.USERPROFILE, '.thesishs-private-backups'), home = path.join(base, id);
    assert.equal(path.dirname(home), base); assert.ok(!home.startsWith(path.resolve(process.cwd()) + path.sep));
    if (fs.existsSync(base)) assert.ok(!fs.lstatSync(base).isSymbolicLink()); fs.mkdirSync(home, { recursive: true }); assert.ok(!fs.lstatSync(home).isSymbolicLink());
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "$ErrorActionPreference='Stop';$p=$env:THESISHS_WP2_PRIVATE_DIR;$a=Get-Acl -LiteralPath $p;$a.SetAccessRuleProtection($true,$false);$u=[System.Security.Principal.WindowsIdentity]::GetCurrent().User;$a.SetOwner($u);foreach($s in @($u.Value,'S-1-5-18','S-1-5-32-544')){$r=[System.Security.AccessControl.FileSystemAccessRule]::new([System.Security.Principal.SecurityIdentifier]::new($s),'FullControl','ContainerInherit,ObjectInherit','None','Allow');$a.AddAccessRule($r)};Set-Acl -LiteralPath $p -AclObject $a"], { env: { ...process.env, THESISHS_WP2_PRIVATE_DIR: home }, windowsHide: true, stdio: 'ignore', timeout: 10000 });
    const archive = path.join(home, 'database.custom'), pass = path.join(home, 'temporary.pgpass'), url = new URL(configuration.url);
    const password = decodeURIComponent(url.password); assert.ok(!/[\r\n]/.test(password));
    const env = {}; for (const key of ['SystemRoot', 'WINDIR', 'PATH', 'PATHEXT', 'TEMP', 'TMP', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA']) if (process.env[key]) env[key] = process.env[key];
    Object.assign(env, { PGPASSFILE: pass, PGAPPNAME: 'wp2a2_0024_backup', PGOPTIONS: '-c default_transaction_read_only=on' });
    try {
        fs.writeFileSync(pass, [before.identity.address, '5432', 'thesishs_ai', 'postgres', password].map(v => v.replace(/\\/g, '\\\\').replace(/:/g, '\\:')).join(':') + '\n', { flag: 'wx' }); privateFile(pass);
        assert.match(binary('pg_dump', ['--version'], env), /PostgreSQL\) 18\./);
        binary('pg_dump', ['--host=' + before.identity.address, '--port=5432', '--username=postgres', '--dbname=thesishs_ai', '--no-password', '--format=custom', '--lock-wait-timeout=3s', '--file=' + archive], env);
        const bytes = fs.readFileSync(privateFile(archive)); assert.equal(bytes.subarray(0, 5).toString(), 'PGDMP'); assert.ok(bytes.length > 1024);
        const inventory = binary('pg_restore', ['--list', archive], env);
        for (const name of Object.keys(before.rows)) assert.ok(new RegExp('\\bTABLE DATA public ' + name + '\\b').test(inventory));
        assert.ok(inventory.includes('TABLE DATA drizzle __drizzle_migrations'));
        for (const name of Object.keys(before.sequences)) assert.ok(new RegExp('\\bSEQUENCE SET public ' + name + '\\b').test(inventory));
        binary('pg_restore', ['--file=NUL', archive], env);
        const receipt = { kind, id, target: TARGET, source: unread ? before.source : messages ? MESSAGES_SOURCE : SOURCE, bytes: bytes.length, sha256: hash(bytes), privateAclVerified: true, inventoryVerified: true, fullArchiveDecoded: true, restoreTested: false, createdAt: Date.now() };
        const evidence = path.join(home, 'evidence.json'); fs.writeFileSync(evidence, JSON.stringify({ receipt, before }, null, 2), { flag: 'wx' }); privateFile(evidence);
        return { home, archive, receipt };
    } finally { if (fs.existsSync(pass)) fs.unlinkSync(pass); }
}
async function apply(tx, options, messages = false) {
    const nested = new Proxy(tx, { get(target, key) { if (key === 'options') return options; return key === 'begin' ? target.savepoint.bind(target) : Reflect.get(target, key); } });
    await new PgDialect().migrate(pending(messages).slice(messages ? 25 : 24), drizzle(nested)._.session, { migrationsFolder: 'db/migrations' });
}
async function main(args = process.argv.slice(2)) {
    const messages = args[0] === '--group-messages'; if (messages) args = args.slice(1);
    const mode = argumentsFor(args, messages); pending(messages);
    const baseline = messages ? 25 : 24, installed = baseline + 1, migration = messages ? '0025' : '0024', source = messages ? MESSAGES_SOURCE : SOURCE;
    for (const file of ['.env.local', '.env.development', '.env.development.local']) assert.ok(!fs.existsSync(file), 'Unreviewed environment override');
    const configuration = localConfiguration({ ...require('dotenv').parse(fs.readFileSync('.env')), ...process.env });
    const addresses = await lookup(configuration.endpoint.host.replace(/^\[|\]$/g, ''), { all: true }); assert.ok(addresses.length && addresses.every(a => ['::1', '127.0.0.1'].includes(a.address)));
    const connect = () => postgres(configuration.url, { ...configuration.options, max: 1, onnotice() {}, connection: { application_name: messages ? 'wp2b1_0025_operator' : 'wp2a2_0024_operator', statement_timeout: 10000, lock_timeout: 3000, idle_in_transaction_session_timeout: 180000 } });
    let sql = connect(), executionBegan = false, archive, saved, after;
    try {
        const before = await sql.begin('isolation level repeatable read read only', tx => capture(tx, configuration, mode === 'installed' ? installed : baseline, messages));
        if (mode === 'installed') {
            const evidence = JSON.parse(fs.readFileSync(privateFile(args[2]), 'utf8'));
            assert.equal(evidence.receipt.kind, messages ? 'wp2b1-0025' : 'wp2a2-0024'); assert.equal(evidence.receipt.source, source); assert.equal(evidence.receipt.target, TARGET);
            assert.equal(hash(fs.readFileSync(privateFile(path.join(path.dirname(args[2]), 'database.custom')))), evidence.receipt.sha256); preserve(evidence.before, before);
            console.log(JSON.stringify({ result: 'PASS', independentReadOnly: true, ledger: installed, preservation: true, backupId: evidence.receipt.id })); return;
        }
        console.log(JSON.stringify({ stage: 'preflight', readOnly: true, identity: before.identity, ledger: baseline, target: TARGET, source, catalog: digest(before.legacy), duplicates: before.duplicates,
            records: Object.fromEntries(['users', 'research_groups', 'group_members', 'research_papers', 'submissions', 'group_tasks', 'task_notes'].map(name => [name, before.rows[name]])) }));
        if (mode === 'inspect') return;
        await sql.begin(async tx => {
            await tx`set local search_path=public`; await tx`select pg_advisory_xact_lock(1296388937,16)`; await tx`lock table drizzle.__drizzle_migrations in exclusive mode`;
            for (const name of Object.keys(before.rows).sort()) await tx`lock table ${tx('public.' + name)} in share mode`;
            await quiet(tx); const current = await capture(tx, configuration, baseline, messages); preserve(before, current);
            archive = backup(current, configuration, messages); assert.ok(Date.now() - archive.receipt.createdAt < 900000);
            console.log(JSON.stringify({ stage: 'backup-verified', ...archive.receipt }));
            preserve(current, await capture(tx, configuration, baseline, messages)); await quiet(tx); pending(messages);
            assert.equal(hash(fs.readFileSync(privateFile(archive.archive))), archive.receipt.sha256);
            executionBegan = true; await apply(tx, sql.options, messages); after = await capture(tx, configuration, installed, messages); preserve(current, after); saved = current;
        });
        await sql.end({ timeout: 2 }); sql = connect();
        const durable = await sql.begin('isolation level repeatable read read only', tx => capture(tx, configuration, installed, messages)); preserve(saved, durable); assert.deepEqual(durable, after);
        fs.writeFileSync(path.join(archive.home, 'migration-result.json'), JSON.stringify({ result: 'PASS', migration, backup: archive.receipt, before: saved, after: durable, independentReconnect: true }, null, 2), { flag: 'wx' }); privateFile(path.join(archive.home, 'migration-result.json'));
        console.log(JSON.stringify({ result: 'PASS', migration, ledger: installed, preservation: true, independentReconnect: true, backupId: archive.receipt.id }));
    } catch (error) {
        console.error(JSON.stringify({ result: executionBegan ? 'UNCONFIRMED_STOP' : 'BLOCKED', executionBegan, code: error.code || error.name, assertion: error.code === 'ERR_ASSERTION' ? error.message.slice(0, 300) : undefined, backupId: archive?.receipt.id ?? null, automaticRetry: false })); process.exitCode = 1;
    } finally { await sql?.end({ timeout: 2 }); }
}
module.exports = { backup, pending, argumentsFor, ledgerMatches, legacyCatalog, verifyAdded, withoutMessages, verifyMessages, preserve, apply, SOURCE, MIGRATION, MESSAGES_SOURCE, MESSAGES_MIGRATION, TARGET, main };
if (require.main === module) main().catch(error => { console.error(JSON.stringify({ result: 'BLOCKED', executionBegan: false, code: error.code || error.name })); process.exitCode = 1; });
