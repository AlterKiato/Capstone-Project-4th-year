/* eslint-disable @typescript-eslint/no-require-imports */
// One pinned local 26 -> 27 migration. Import is inert; Preview guards are untouched.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),{lookup}=require('node:dns/promises');
const postgres=require('postgres'),{drizzle}=require('drizzle-orm/postgres-js'),{PgDialect}=require('drizzle-orm/pg-core');
const {readMigrationFiles}=require('drizzle-orm/migrator');
const previous=require('./migrate-local-group-leadership.cjs'),legacy=require('./migrate-local-submission-evaluations.cjs');
const {privateFile}=require('./upload-acceptance-safety.ts');
const hash=v=>createHash('sha256').update(v).digest('hex'),digest=v=>hash(JSON.stringify(v));
const SOURCE='52c6185364f22037749afd2a24273dec19396498d196aa1cfb5b7e0f3d45e55a',MIGRATION='23ede5ac127ff0f6e3a91cfce73f9161cde921b1419b77008c362d08804d8af9';
function pending(){
    previous.pending(true);
    const rows=readMigrationFiles({migrationsFolder:'db/migrations'}),journal=fs.readFileSync('db/migrations/meta/_journal.json');
    assert.equal(rows.length,27);assert.equal(rows[26].hash,MIGRATION);assert(rows[26].folderMillis>rows[25].folderMillis);
    assert.equal(JSON.parse(journal).entries[26].tag,'0026_group_message_read_states');
    assert.equal(hash(Buffer.concat([Buffer.from(JSON.stringify(rows.map(m=>({hash:m.hash,when:m.folderMillis})))),fs.readFileSync('db/migrations/meta/0026_snapshot.json'),journal])),SOURCE);
    const before=JSON.parse(fs.readFileSync('db/migrations/meta/0025_snapshot.json')),after=JSON.parse(fs.readFileSync('db/migrations/meta/0026_snapshot.json'));
    assert.equal(after.prevId,before.id);delete after.tables['public.group_message_read_states'];delete after.tables['public.group_messages'].uniqueConstraints.group_messages_group_id_id_unique;
    after.id=before.id;after.prevId=before.prevId;assert.deepEqual(after,before);return rows;
}
function oldCatalog(actual){
    const c=structuredClone(actual),table='group_message_read_states',unique='group_messages_group_id_id_unique';
    c.relations=c.relations.filter(r=>!r.name.startsWith(table)&&r.name!==unique);
    c.columns=c.columns.filter(r=>r.relname!==table);c.constraints=c.constraints.filter(r=>r.relname!==table&&r.name!==unique);
    c.indexes=c.indexes.filter(r=>r.tablename!==table&&r.indexname!==unique);return c;
}
function verifyNew(actual,owner="postgres"){
    const cols=actual.columns.filter(r=>r.relname==='group_message_read_states');assert.equal(cols.length,4);
    assert.deepEqual(cols.map(c=>[c.name,c.type,c.required]),[['user_id','integer',true],['group_id','integer',true],['last_read_message_id','integer',false],['updated_at','timestamp with time zone',true]]);
    assert.equal(cols[3].value,'clock_timestamp()');
    const cs=actual.constraints.filter(c=>c.relname==='group_message_read_states'&&c.type!=='n');assert.equal(cs.length,5);assert(cs.every(c=>c.convalidated&&c.enforced&&!c.condeferrable));
    assert.deepEqual(cs.find(c=>c.type==='p').columns,['user_id','group_id']);
    const fk=cs.find(c=>c.name==='group_message_read_states_position_fk');assert.deepEqual(fk.columns,['group_id','last_read_message_id']);assert.deepEqual(fk.referenced,['group_id','id']);assert.equal(fk.target,'group_messages');
    assert(cs.filter(c=>c.type==='f').every(c=>c.confdeltype==='c'));
    assert.equal(cs.find(c=>c.type==='c').definition,'CHECK (((last_read_message_id IS NULL) OR (last_read_message_id > 0)))');
    assert.deepEqual(actual.constraints.find(c=>c.name==='group_messages_group_id_id_unique').columns,['group_id','id']);
    const indexes=actual.indexes.filter(i=>i.tablename==='group_message_read_states');assert.equal(indexes.length,2);assert(indexes.every(i=>i.indisvalid&&i.indisready&&i.indislive));
    assert.equal(indexes.find(i=>i.indexname==='group_message_read_states_group_idx').indexdef,'CREATE INDEX group_message_read_states_group_idx ON public.group_message_read_states USING btree (group_id)');
    const relation=actual.relations.find(r=>r.name==='group_message_read_states');assert.equal(relation.owner,owner);assert.equal(relation.relrowsecurity,false);assert.equal(relation.relforcerowsecurity,false);
}
async function capture(tx,c,count){
    const identity=await legacy.identity(tx,c),migrations=pending(),ledger=Array.from(await tx`select id,hash,created_at::text as created_at from drizzle.__drizzle_migrations order by created_at,id`);
    assert.equal(ledger.length,count);ledger.forEach((r,i)=>{assert.equal(r.hash,migrations[i].hash);assert.equal(r.created_at,String(migrations[i].folderMillis));assert(r.id>0&&(!i||r.id>ledger[i-1].id));});
    const actual=await legacy.catalog(tx),base=count===27?oldCatalog(actual):actual;
    legacy.shape(previous.legacyCatalog(previous.withoutMessages(base,true)),JSON.parse(fs.readFileSync('db/migrations/meta/0023_snapshot.json')));previous.verifyAdded(previous.withoutMessages(base,true));previous.verifyMessages(base);
    if(count===27)verifyNew(actual);
    const rows={},sequences={};
    for(const table of Object.values(JSON.parse(fs.readFileSync('db/migrations/meta/0025_snapshot.json')).tables)){
        const [r]=await tx.unsafe('select count(*)::int as count,md5(coalesce(string_agg(h,\'\' order by h),\'\')) as hash from (select md5(row_to_json(t)::text) as h from public."'+table.name+'" t) q');rows[table.name]=r;
    }
    for(const s of await tx`select sequencename,start_value::text,min_value::text,max_value::text,increment_by::text,cycle,cache_size::text,sequenceowner from pg_sequences where schemaname='public' order by sequencename`){
        assert.match(s.sequencename,/^[a-z_]+$/);const [value]=await tx`select last_value::text,is_called from ${tx('public.'+s.sequencename)}`;sequences[s.sequencename]={definition:s,value};
    }
    const permissions={schemas:await tx`select nspname,pg_get_userbyid(nspowner) as owner,nspacl::text from pg_namespace where nspname in ('public','drizzle') order by nspname`,database:await tx`select datacl::text from pg_database where datname=current_database()`,defaults:await tx`select defaclrole::regrole::text,defaclnamespace::regnamespace::text,defaclobjtype,defaclacl::text from pg_default_acl order by oid`};
    return structuredClone({identity,target:previous.TARGET,source:SOURCE,ledger,rows,sequences,permissions,legacy:base,catalog:digest(actual)});
}
function preserve(a,b){for(const key of ['identity','target','source','rows','sequences','permissions','legacy'])assert.deepEqual(b[key],a[key],key);assert.deepEqual(b.ledger.slice(0,a.ledger.length),a.ledger);}
async function quiet(tx){assert.equal((await tx`select count(*)::int as n from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid()`)[0].n,0,'Other local sessions present; stop without terminating them');}
async function verifyBaseline(tx){
    const {sql}=require('drizzle-orm'),{groupMessageReadingAccess}=require('../lib/repositories/group-message-access.ts');
    const q=new PgDialect().sqlToQuery(groupMessageReadingAccess(sql`recipient.id`));assert.equal(q.params.length,0);
    const [r]=await tx.unsafe('with expected as (select recipient.id as user_id,research_groups.id as group_id,(select max(m.id) from group_messages m where m.group_id=research_groups.id) as position from research_groups cross join users recipient where '+q.sql+') select count(*)::int as n from (select e.user_id from expected e full join group_message_read_states rs on rs.user_id=e.user_id and rs.group_id=e.group_id where e.user_id is null or rs.user_id is null or e.position is distinct from rs.last_read_message_id) mismatch');assert.equal(r.n,0);
    return (await tx`select count(*)::int as n from group_message_read_states`)[0].n;
}
async function main(args=process.argv.slice(2)){
    const inspect=args.length===1&&args[0]==='--inspect';if(!inspect)assert.deepEqual(args,['--execute','--confirm-target',previous.TARGET,'--confirm-source',SOURCE]);pending();
    for(const f of ['.env.local','.env.development','.env.development.local'])assert(!fs.existsSync(f));
    const c=legacy.localConfiguration({...require('dotenv').parse(fs.readFileSync('.env')),...process.env});const addresses=await lookup(c.endpoint.host.replace(/^\[|\]$/g,''),{all:true});assert(addresses.length&&addresses.every(a=>['::1','127.0.0.1'].includes(a.address)));
    const connect=()=>postgres(c.url,{...c.options,max:1,onnotice(){},connection:{application_name:'wp2b32a_0026_operator',statement_timeout:10000,lock_timeout:3000,idle_in_transaction_session_timeout:180000}});
    let client=connect(),started=false,archive,before,after,readers;
    try{
        const preflight=await client.begin('isolation level repeatable read read only',tx=>capture(tx,c,26));console.log(JSON.stringify({stage:'preflight',local:true,ledger:26,records:Object.fromEntries(Object.entries(preflight.rows).map(([k,v])=>[k,v.count]))}));if(inspect)return;
        await client.begin(async tx=>{
            await tx`select pg_advisory_xact_lock(1296388937,16)`;await tx`lock table drizzle.__drizzle_migrations in exclusive mode`;
            for(const name of Object.keys(preflight.rows).sort())await tx`lock table ${tx('public.'+name)} in share mode`;
            await quiet(tx);before=await capture(tx,c,26);preserve(preflight,before);archive=previous.backup(before,c,true,true);
            assert(archive.receipt.privateAclVerified&&archive.receipt.inventoryVerified&&archive.receipt.fullArchiveDecoded);assert.equal(archive.receipt.source,SOURCE);assert(Date.now()-archive.receipt.createdAt<900000);assert.equal(hash(fs.readFileSync(privateFile(archive.archive))),archive.receipt.sha256);
            await quiet(tx);preserve(before,await capture(tx,c,26));const migrations=pending();
            const nested=new Proxy(tx,{get(t,k){return k==='options'?client.options:k==='begin'?t.savepoint.bind(t):Reflect.get(t,k)}});started=true;
            await new PgDialect().migrate(migrations.slice(26),drizzle(nested)._.session,{migrationsFolder:'db/migrations'});
            after=await capture(tx,c,27);preserve(before,after);readers=await verifyBaseline(tx);
        });
        await client.end({timeout:2});client=connect();const durable=await client.begin('isolation level repeatable read read only',async tx=>{const r=await capture(tx,c,27);assert.equal(await verifyBaseline(tx),readers);return r;});assert.deepEqual(durable,after);preserve(before,durable);
        const result={result:'PASS',migration:'0026_group_message_read_states',ledgerBefore:26,ledgerAfter:27,readers,independentReconnect:true,preservation:true,backup:archive.receipt};
        const file=path.join(archive.home,'migration-result.json');fs.writeFileSync(file,JSON.stringify({result,before,after:durable},null,2),{flag:'wx'});privateFile(file);console.log(JSON.stringify({...result,backup:{id:archive.receipt.id,integrityVerified:true,restoreTested:false}}));
    }catch(e){console.error(JSON.stringify({result:started?'UNCONFIRMED_STOP':'BLOCKED',executionBegan:started,code:e.code||e.name,assertion:e.code==='ERR_ASSERTION'?e.message.slice(0,250):undefined,automaticRetry:false}));process.exitCode=1;}finally{await client.end({timeout:2});}
}
module.exports={pending,oldCatalog,verifyNew,capture,preserve,verifyBaseline,SOURCE,MIGRATION};
if(require.main===module)main().catch(e=>{console.error(JSON.stringify({result:'BLOCKED',executionBegan:false,code:e.code||e.name}));process.exitCode=1});
