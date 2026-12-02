/* eslint-disable @typescript-eslint/no-require-imports */
// ANN-03: explicit local disposable execution only. No runtime config/connection on import.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const cp = require('node:child_process'), Module = require('node:module');
const { createHash, randomUUID } = require('node:crypto');
const postgres = require('postgres'), { drizzle } = require('drizzle-orm/postgres-js');
const { PgDialect } = require('drizzle-orm/pg-core');
const { readMigrationFiles } = require('drizzle-orm/migrator');
const { catalog } = require('../scripts/migrate-local-submission-evaluations.cjs');
const hash = value => createHash('sha256').update(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');
const plain = value => JSON.parse(JSON.stringify(value));
const SQL_HASH = 'be32627a12a57b5807f2caff30090346029fbb2e06b175be9b2d82acbff48d8d';
const NEW = ['announcement_targets', 'announcements'];
function source() {
    const journal = JSON.parse(fs.readFileSync('db/migrations/meta/_journal.json'));
    assert.equal(hash(fs.readFileSync('db/migrations/meta/_journal.json')), 'a069a025e9d21b43d4468c1b067278faf6f9b86e0513f83044c5a34d688f954b');
    assert.equal(hash(fs.readFileSync('db/migrations/meta/0031_snapshot.json')), 'f1854eb57344e0c469c54a3d493fb19b9d4d7f28fa49d11266f15c72bd893075');
    const migrations = readMigrationFiles({ migrationsFolder: 'db/migrations' });
    assert.equal(migrations.length, 32); assert.equal(migrations[31].hash, SQL_HASH);
    assert.equal(migrations[30].hash, 'e10bbae7847f22894fc6552f1bf52f750757a61cb445958c465d2b5cf4e6e468');
    for (let i = 0; i < 31; i++) for (const file of [`db/migrations/${journal.entries[i].tag}.sql`, `db/migrations/meta/${String(i).padStart(4, '0')}_snapshot.json`]) {
        const committed = cp.execFileSync('git', ['show', 'HEAD:' + file], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
        assert.equal(fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n'), committed.replaceAll('\r\n', '\n'), 'Historical artifact changed: ' + file);
    }
    const before = JSON.parse(fs.readFileSync('db/migrations/meta/0030_snapshot.json'));
    const after = JSON.parse(fs.readFileSync('db/migrations/meta/0031_snapshot.json'));
    assert.equal(after.prevId, before.id); assert.equal(Object.keys(after.tables).length, 38);
    return { migrations, before, after, identity: hash(migrations.map(m => ({ hash: m.hash, when: m.folderMillis }))) };
}
function ledgerMatches(rows, count, s) {
    assert.equal(rows.length, count);
    for (let i = 0; i < count; i++) { assert.equal(rows[i].hash, s.migrations[i].hash); assert.equal(rows[i].created_at, String(s.migrations[i].folderMillis)); assert(i === 0 || rows[i].id > rows[i - 1].id); }
}
async function apply(tx, options, s) {
    const nested = new Proxy(tx, { get(t, key) { return key === 'options' ? options : key === 'begin' ? t.savepoint.bind(t) : Reflect.get(t, key); } });
    const orm = drizzle(nested); await new PgDialect().migrate(s.migrations.slice(31), orm._.session, { migrationsFolder: 'db/migrations' });
}
async function capture(tx, s) {
    const cat = plain(await catalog(tx));
    const ledger = plain(await tx`select id,hash,created_at::text from drizzle.__drizzle_migrations order by created_at,id`);
    assert([31, 32].includes(ledger.length)); ledgerMatches(ledger, ledger.length, s);
    const rows = {};
    for (const table of Object.values(s.before.tables)) {
        const cols = Object.keys(table.columns);
        const [row] = await tx`select count(*)::int as count,encode(sha256(convert_to(coalesce(string_agg(h,'' order by h),''),'UTF8')),'hex') as hash
            from (select encode(sha256(convert_to((select jsonb_object_agg(e.key,e.value) from jsonb_each(to_jsonb(t)) e where e.key=any(${cols}::text[]))::text,'UTF8')),'hex') as h from ${tx('public.' + table.name)} t) q`;
        rows[table.name] = plain(row);
    }
    const sequences = {};
    for (const seq of await tx`select sequencename,start_value::text,min_value::text,max_value::text,increment_by::text,cycle,cache_size::text,sequenceowner from pg_sequences where schemaname='public' order by sequencename`) {
        const [value] = await tx`select last_value::text,is_called from ${tx('public.' + seq.sequencename)}`;
        sequences[seq.sequencename] = plain({ definition: seq, value });
    }
    const permissions = plain({ schemas: await tx`select nspname,pg_get_userbyid(nspowner) as owner,nspacl::text from pg_namespace where nspname in ('public','drizzle') order by nspname`,
        database: await tx`select datacl::text from pg_database where datname=current_database()`,
        defaults: await tx`select defaclrole::regrole::text,defaclnamespace::regnamespace::text,defaclobjtype,defaclacl::text from pg_default_acl order by oid` });
    const oldNames = new Set(Object.values(s.before.tables).flatMap(t => [t.name, t.name + '_pkey', ...Object.keys(t.indexes), ...Object.keys(t.uniqueConstraints), ...Object.keys(t.compositePrimaryKeys), ...Object.entries(t.columns).filter(([, c]) => c.type === 'serial').map(([n]) => t.name + '_' + n + '_seq')]).map(n => n.slice(0, 63)));
    const legacy = { rows, permissions, relations: cat.relations.filter(r => oldNames.has(r.name)),
        columns: cat.columns.filter(c => s.before.tables['public.' + c.relname]?.columns[c.name]),
        constraints: cat.constraints.filter(c => !NEW.includes(c.relname) && c.name !== 'notifications_announcement_id_announcements_id_fk'),
        indexes: cat.indexes.filter(i => oldNames.has(i.indexname)), routines: cat.routines, triggers: cat.triggers,
        sequences: Object.fromEntries(Object.entries(sequences).filter(([n]) => !NEW.some(t => n === t + '_id_seq'))) };
    const [ledgerSequence] = await tx`select last_value::text,is_called from drizzle.__drizzle_migrations_id_seq`;
    return { ledger, ledgerSequence: plain(ledgerSequence), rows, sequences, permissions, catalog: cat, catalogHash: hash(cat), preserved: hash(legacy) };
}
function preserve(before, after, installed = false) {
    assert.equal(after.preserved, before.preserved, 'Existing rows/catalog/ACLs/ownership/sequences changed');
    assert.deepEqual(after.ledger.slice(0, 31), before.ledger.slice(0, 31));
    if (installed) { assert.equal(after.ledger.length, 32); assert.equal(BigInt(after.ledger[31].id), BigInt(before.ledgerSequence.last_value) + 1n); assert.equal(after.ledgerSequence.last_value, String(after.ledger[31].id)); }
    else assert.deepEqual(after.ledgerSequence, before.ledgerSequence);
}
function verifyShape(state, s, installed) {
    const snapshot = installed ? s.after : s.before, cat = state.catalog;
    assert.deepEqual(cat.relations.filter(r => r.kind === 'r').map(r => r.name).sort(), Object.values(snapshot.tables).map(t => t.name).sort());
    for (const t of Object.values(snapshot.tables)) {
        const columns = cat.columns.filter(c => c.relname === t.name);
        assert.deepEqual(columns.map(c => c.name).sort(), Object.keys(t.columns).sort());
        for (const c of Object.values(t.columns)) { const a = columns.find(a => a.name === c.name); assert.equal(a.required, c.notNull); assert.equal(a.type, c.type === 'serial' ? 'integer' : c.type === 'timestamp' ? 'timestamp without time zone' : c.type.replace(/^varchar/, 'character varying')); }
        const cs = cat.constraints.filter(c => c.relname === t.name && c.type !== 'n');
        const expected = [...Object.keys(t.foreignKeys), ...Object.keys(t.checkConstraints), ...Object.keys(t.uniqueConstraints), ...Object.keys(t.compositePrimaryKeys), ...(Object.values(t.columns).some(c => c.primaryKey) ? [t.name + '_pkey'] : [])].map(n => n.slice(0, 63)).sort();
        assert.deepEqual(cs.map(c => c.name).sort(), expected); assert(cs.every(c => c.convalidated && c.enforced));
        for (const fk of Object.values(t.foreignKeys)) { const a = cs.find(c => c.name === fk.name.slice(0, 63)); assert.equal(a.target, fk.tableTo); assert.deepEqual(a.columns, fk.columnsFrom); assert.deepEqual(a.referenced, fk.columnsTo); assert.equal(a.confdeltype, ({ restrict: 'r', 'no action': 'a', cascade: 'c', 'set null': 'n' })[fk.onDelete ?? 'no action']); }
        assert.deepEqual(cat.indexes.filter(i => i.tablename === t.name).map(i => i.indexname).sort(), [...Object.keys(t.indexes), ...cs.filter(c => ['p', 'u'].includes(c.type)).map(c => c.name)].map(n => n.slice(0, 63)).sort());
    }
    assert(cat.indexes.every(i => i.indisvalid && i.indisready && i.indislive));
}
async function grantRuntime(sql, role) {
    assert.match(role, /^ann_runtime_[a-f0-9]{8}$/);
    await sql.unsafe(`grant usage on schema public to ${role}`);
    for (const table of ['users', 'academic_sections', 'main_adviser_designation']) await sql.unsafe(`grant select, update(id) on public.${table} to ${role}`);
    await sql.unsafe(`grant select,insert on public.announcements, public.announcement_targets to ${role}`);
    await sql.unsafe(`grant update(title,message,updated_at,revision,archived_at) on public.announcements to ${role}`);
    await sql.unsafe(`grant select,insert on public.notifications to ${role}`);
    await sql.unsafe(`grant insert on public.activity_logs to ${role}`);
    await sql.unsafe(`grant usage on sequence public.announcements_id_seq,public.announcement_targets_id_seq,public.notifications_id_seq,public.activity_logs_id_seq to ${role}`);
}
async function main() {
    const args = process.argv.slice(2); assert.equal(args.length, 3); assert.equal(args[0], '--execute'); assert.equal(args[1], '--confirm-run'); assert.match(args[2], /^[a-f0-9]{32}$/);
    const run = args[2], name = 'ann_' + run, role = 'ann_runtime_' + run.slice(0, 8), s = source();
    const directory = path.resolve('test-results/r2/pgdata'), bin = 'C:/Program Files/PostgreSQL/18/bin';
    const control = cp.execFileSync(bin + '/pg_controldata.exe', [directory], { encoding: 'utf8', windowsHide: true });
    assert.equal(/Database system identifier:\s*(\d+)/.exec(control)?.[1], '7706835794155776020');
    const pid = fs.readFileSync(path.join(directory, 'postmaster.pid'), 'utf8').split(/\r?\n/); assert.equal(Number(pid[3]), 55439); assert.equal(path.resolve(pid[1]), directory); process.kill(Number(pid[0]), 0);
    const clients = [], connect = database => { assert(database === 'postgres' || database === name); const sql = postgres({ host: '127.0.0.1', port: 55439, username: 'r2_disposable', password: '', database, ssl: false, max: 1, connect_timeout: 4, onnotice() {}, connection: { application_name: 'ann03_disposable', statement_timeout: 15000, lock_timeout: 3000, idle_in_transaction_session_timeout: 30000 } }); clients.push(sql); return sql; };
    const admin = connect('postgres'), out = path.resolve('test-results/ann03', run); fs.mkdirSync(out, { recursive: false });
    const report = { run, database: name, cluster: '7706835794155776020', checks: [] }; let created = false, roleCreated = false, beforeGlobal, op, oid, checkId = 'setup';
    const save = () => fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(report, null, 2));
    const globalState = async () => plain({ databases: await admin`select oid::text,datname,datdba::text from pg_database order by oid`, roles: (await admin`select md5(string_agg(to_jsonb(r)::text,'' order by oid)) as hash from pg_roles r`)[0].hash, memberships: (await admin`select md5(coalesce(string_agg(to_jsonb(m)::text,'' order by roleid,member),'')) as hash from pg_auth_members m`)[0].hash });
    async function identify(sql, database) { const [r] = await sql`select current_database() as database,current_user as actor,host(inet_server_addr()) as address,inet_server_port() as port,current_setting('data_directory') as directory,current_setting('listen_addresses') as listen,(select system_identifier::text from pg_control_system()) as cluster,(select oid::text from pg_database where datname=current_database()) as oid`; assert.equal(r.database, database); assert.equal(r.actor, 'r2_disposable'); assert.equal(r.address, '127.0.0.1'); assert.equal(r.port, 55439); assert.equal(path.resolve(r.directory), directory); assert.equal(r.listen, '127.0.0.1'); assert.equal(r.cluster, report.cluster); return r; }
    async function check(id, work) { checkId = id; const evidence = await work(); report.checks.push({ id, status: 'PASS', evidence }); save(); console.log(id + ': PASS'); }
    const original = Module._load;
    try {
        await identify(admin, 'postgres'); beforeGlobal = await globalState();
        assert(!(await admin`select 1 from pg_database where datname=${name}`).length); assert(!(await admin`select 1 from pg_roles where rolname=${role}`).length);
        await admin.unsafe(`create role ${role} nologin nosuperuser nocreatedb nocreaterole noreplication nobypassrls`); roleCreated = true;
        await admin.unsafe(`create database ${name}`); created = true; op = connect(name); oid = (await identify(op, name)).oid; report.oid = oid;
        const orm = drizzle(op); await new PgDialect().migrate(s.migrations.slice(0, 31), orm._.session, { migrationsFolder: 'db/migrations' });
        await op`insert into role(id,name) values(1,'Admin'),(2,'Adviser'),(3,'Student'),(4,'Panel')`;
        await op`insert into academic_sections(id,strand,section,school_year) values(1,'STEM','A','2026-2027'),(2,'STEM','B','2026-2027'),(3,'HUMSS','A','2026-2027'),(4,'STEM','A','2025-2026')`;
        for (const [id, roleId, section, active] of [[1,1,null,true],[2,2,null,true],[3,2,null,true],[4,3,1,true],[5,3,2,true],[6,3,3,true],[7,3,null,true],[8,3,4,true],[9,4,null,true],[10,3,1,false]]) await op`insert into users(id,first_name,last_name,email,password,role_id,academic_section_id,is_active) values(${id},'Synthetic','Announcement',${'ann-'+id+'@example.invalid'},'not-a-login-secret',${roleId},${section},${active})`;
        await op`update main_adviser_designation set main_adviser_id=2,updated_by=1,revision=1 where id=1`;
        await op`insert into notifications(user_id,title,message) values(4,'Legacy notification','Synthetic preservation sentinel')`;
        await op`insert into activity_logs(user_id,action,description) values(1,'Legacy sentinel','Synthetic preservation sentinel')`;
        // Prior ACLs must remain intact through the additive migration.
        await op.unsafe(`grant usage on schema public to ${role}`); await op.unsafe(`grant select on notifications to ${role}`);
        await check('A-exact-migration-preservation', async () => {
            const before = await op.begin('read only', tx => capture(tx, s)); verifyShape(before, s, false);
            await op.begin(async tx => { await tx`select pg_advisory_xact_lock(1296388937,16)`; await tx`lock table drizzle.__drizzle_migrations in exclusive mode`; for (const t of Object.values(s.before.tables).sort((a,b) => a.name.localeCompare(b.name))) await tx`lock table ${tx('public.' + t.name)} in share mode`; await apply(tx, op.options, s); });
            const after = await op.begin('read only', tx => capture(tx, s)); preserve(before, after, true); verifyShape(after, s, true);
            fs.writeFileSync(path.join(out, 'migration.json'), JSON.stringify({ before, after }, null, 2)); return { ledger: '31 -> 32', oldTables: 36, newTables: 38, priorRowsAclOwnersSequencesPreserved: true };
        });
        await grantRuntime(op, role);
        let actor = { userId: 1, roleId: 1 }, lastError;
        const pool = connect(name), runtime = drizzle(new Proxy(pool, { get(t, key) {
            if (key === 'options') return t.options;
            if (key === 'begin') return callback => t.begin(async tx => { await tx.unsafe(`set local role ${role}`); assert.equal((await tx`select current_user as actor`)[0].actor, role); try { return await callback(tx); } catch (e) { lastError = e.cause?.code ?? e.code ?? e.message; throw e; } });
            throw Error('Application SQL must use minimum-role transactions');
        } }));
        Module._load = function(id, ...args) { if (id === 'server-only') return {}; if (id === '@/lib/db') return { db: runtime }; if (id === '@/lib/auth/session') return { getSession: async () => actor }; return original.call(this, id, ...args); };
        const app = require('../lib/services/announcement.service.ts');
        const setActor = (id, roleId) => { actor = { userId: id, roleId }; };
        const publish = async audience => { const input = { title: 'Synthetic announcement', message: 'First paragraph\n\nSecond paragraph', requestId: randomUUID(), audience }; const result = await app.mutateAnnouncement('publish', input); assert(result.success, JSON.stringify({ result, lastError })); const [r] = await op`select id from announcements where request_id=${input.requestId}`; return { input, id: r.id }; };
        const recipients = async id => (await op`select user_id from notifications where announcement_id=${id} order by user_id`).map(r => r.user_id);
        const visible = async (id, roleId) => { setActor(id, roleId); const r = await app.readAnnouncements(); assert(r.success, JSON.stringify({ r, lastError })); return r.data.records.map(r => r.id); };
        let general, roles, strands, sections;
        await check('B-minimum-privileges-publish-recipients', async () => {
            const [r] = await op`select rolsuper,rolcanlogin,rolcreatedb,rolcreaterole,rolbypassrls from pg_roles where rolname=${role}`; assert(Object.values(r).every(v => v === false));
            for (const column of ['author_id','request_id','audience_mode','school_year','published_at']) assert.equal((await op`select has_column_privilege(${role},'public.announcements',${column},'UPDATE') as allowed`)[0].allowed, false);
            for (const table of NEW) for (const right of ['DELETE','TRUNCATE','TRIGGER','REFERENCES']) assert.equal((await op`select has_table_privilege(${role},${'public.'+table},${right}) as allowed`)[0].allowed, false);
            assert.equal((await op`select has_table_privilege(${role},'public.announcement_targets','UPDATE') as allowed`)[0].allowed, false);
            setActor(1,1); general = await publish({ mode: 'everyone' }); assert.deepEqual(await recipients(general.id), [2,3,4,5,6,7,8,9]);
            roles = await publish({ mode: 'roles', roleIds: [3] }); assert.deepEqual(await recipients(roles.id), [4,5,6,7,8]);
            setActor(2,2); strands = await publish({ mode: 'strands', schoolYear: '2026-2027', strands: ['STEM'] }); assert.deepEqual(await recipients(strands.id), [4,5]);
            sections = await publish({ mode: 'sections', schoolYear: '2026-2027', sectionIds: [1] }); assert.deepEqual(await recipients(sections.id), [4]);
            const [n] = await op`select count(*)::int as n from notifications where announcement_id is not null and (title<>'New announcement' or message<>'An announcement is available. Open it to check current access.')`; assert.equal(n.n,0);
            return { role, nonownerNoLogin: true, everyone: 8, roles: 5, strand: 2, section: 1, publisherAndInactiveExcluded: true };
        });
        await check('C-dynamic-audience-direct-widget-isolation', async () => {
            for (const [id, expected] of [[4,[general.id,roles.id,strands.id,sections.id]],[5,[general.id,roles.id,strands.id]],[6,[general.id,roles.id]],[7,[general.id,roles.id]],[8,[general.id,roles.id]],[9,[general.id]]]) {
                const roleId=id===9?4:3; assert.deepEqual((await visible(id,roleId)).sort((a,b)=>a-b), expected.sort((a,b)=>a-b));
                for (const target of [general,roles,strands,sections]) { const direct=await app.readAnnouncements({id:target.id}); assert(direct.success); assert.equal(direct.data.records.length, expected.includes(target.id)?1:0); }
                const widget=await app.readAnnouncements({},true); assert(widget.success); assert.equal(widget.data.records[0].id,Math.max(...expected));
            }
            await op`update users set academic_section_id=1 where id=7`; assert((await visible(7,3)).includes(sections.id)); assert.deepEqual(await recipients(sections.id),[4]);
            await op`update users set academic_section_id=null,role_id=4 where id=4`; assert.deepEqual(await visible(4,4),[general.id]);
            await op`update users set academic_section_id=1,role_id=3 where id=4`;
            return { currentAffiliationAndRole: true, nullAffiliationIsolated: true, oldYearAndOtherStrandExcluded: true, noRetroactiveNotifications: true };
        });
        await check('D-management-immutability-archive-duplicates', async () => {
            for (const [id,roleId] of [[3,2],[4,3],[9,4],[10,3]]) { setActor(id,roleId); assert.equal((await app.mutateAnnouncement('publish',{...general.input,requestId:randomUUID()})).success,false); }
            setActor(2,2); assert.equal((await app.mutateAnnouncement('edit',{id:general.id,revision:0,title:'Denied',message:'Denied'})).success,false);
            assert.equal((await app.mutateAnnouncement('edit',{id:sections.id,revision:0,title:'Denied',message:'Denied',audience:{mode:'everyone'}})).success,false);
            const before=plain((await op`select * from announcements where id=${sections.id}`)[0]), targets=plain(await op`select * from announcement_targets where announcement_id=${sections.id}`);
            setActor(1,1); assert((await app.mutateAnnouncement('edit',{id:sections.id,revision:0,title:'Edited',message:'New content'})).success);
            const after=plain((await op`select * from announcements where id=${sections.id}`)[0]); for(const field of ['author_id','audience_mode','school_year','published_at','request_id']) assert.deepEqual(after[field],before[field]); assert.deepEqual(plain(await op`select * from announcement_targets where announcement_id=${sections.id}`),targets);
            assert((await app.mutateAnnouncement('archive',{id:sections.id,revision:1})).success); assert.equal((await app.mutateAnnouncement('edit',{id:sections.id,revision:2,title:'Denied',message:'Denied'})).success,false);
            assert(!(await visible(4,3)).includes(sections.id)); const direct=await app.readAnnouncements({id:sections.id}); assert(direct.success); assert.equal(direct.data.records.length,0);
            setActor(2,2); const history=await app.readAnnouncements({archived:true}); assert(history.success); assert(history.data.records.some(r=>r.id===sections.id&&r.archived&&!r.canManage));
            assert.deepEqual(await recipients(sections.id),[4]); setActor(1,1); const counts=plain(await op`select (select count(*) from announcements)::int as a,(select count(*) from notifications)::int as n,(select count(*) from activity_logs)::int as l`);
            assert((await app.mutateAnnouncement('publish',general.input)).success); assert.deepEqual(plain(await op`select (select count(*) from announcements)::int as a,(select count(*) from notifications)::int as n,(select count(*) from activity_logs)::int as l`),counts);
            await op`update main_adviser_designation set main_adviser_id=3,revision=revision+1 where id=1`; setActor(2,2); assert.equal((await app.mutateAnnouncement('archive',{id:strands.id,revision:0})).success,false); await op`update main_adviser_designation set main_adviser_id=2,revision=revision+1 where id=1`;
            return { adminOtherAuthor: true, mainOwnOnly: true, audienceAndAuthorImmutable: true, archivedReadOnly: true, repeatPublicationNoWrites: true, designationRevocation: true };
        });
        await check('E-constraints-references-and-notification-uniqueness', async () => {
            const invalid = ["insert into announcements(author_id,request_id,title,message,audience_mode) values(1,gen_random_uuid(),'','x','everyone')", "insert into announcements(author_id,request_id,title,message,audience_mode) values(2147483647,gen_random_uuid(),'x','x','everyone')", "insert into announcement_targets(announcement_id,role_id) values(2147483647,3)", `insert into announcement_targets(announcement_id,section_id) values(${strands.id},2147483647)`, `insert into announcement_targets(announcement_id,role_id) values(${strands.id},999)`, `insert into announcement_targets(announcement_id,role_id,strand) values(${strands.id},3,'STEM')`, `insert into notifications(announcement_id,user_id,title,message) values(${strands.id},4,'Duplicate','Duplicate')`];
            for(const query of invalid) await assert.rejects(op.begin(tx=>tx.unsafe(query)));
            return { rejectedStatements: invalid.length };
        });
        await check('F-publication-notifications-audit-real-rollback', async () => {
            const rows=async()=>plain(await op`select (select count(*) from announcements)::int as a,(select count(*) from announcement_targets)::int as t,(select count(*) from notifications)::int as n,(select count(*) from activity_logs)::int as l`), before=await rows();
            await op`create function public.ann03_fail_audit() returns trigger language plpgsql as $$ begin if NEW.action='Announcement Published' then raise exception 'Synthetic audit failure'; end if; return NEW; end $$`;
            await op`create trigger ann03_audit_failure before insert on activity_logs for each row execute function ann03_fail_audit()`;
            try { setActor(1,1); const result=await app.mutateAnnouncement('publish',{...general.input,requestId:randomUUID(),audience:{mode:'roles',roleIds:[3]}}); assert.equal(result.success,false); assert.equal(lastError,'P0001'); assert.deepEqual(await rows(),before); }
            finally { await op`drop trigger ann03_audit_failure on activity_logs`; await op`drop function public.ann03_fail_audit()`; }
            return { announcementTargetsNotificationsAuditRolledBack: true, sequenceGapsPermitted: true };
        });
        report.status='PASS'; save();
    } catch(e) { report.status='STOP'; report.failure={check:checkId,code:e.cause?.code??e.code,message:String(e.message).slice(0,350)}; save(); throw e; }
    finally {
        Module._load=original;
        for(const client of clients.filter(c=>c!==admin)) await client.end({timeout:2});
        if(created) { await identify(admin,'postgres'); assert.equal((await admin`select oid::text from pg_database where datname=${name}`)[0].oid,oid); await admin.unsafe(`drop database ${name}`); }
        if(roleCreated) await admin.unsafe(`drop role ${role}`);
        if(beforeGlobal) { assert.deepEqual(await globalState(),beforeGlobal); report.cleanup={ownedDatabaseDropped:created,ownedRoleDropped:roleCreated,preexistingInventoryPreserved:true}; save(); }
        await admin.end({timeout:2});
    }
}
module.exports={source,hash,plain,capture,preserve,apply,verifyShape,SQL_HASH};
if(require.main===module)main().catch(()=>{console.error('ANN-03 disposable check STOP; inspect the bounded receipt. No automatic retry.');process.exitCode=1;});
