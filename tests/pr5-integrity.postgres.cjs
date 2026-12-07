/* eslint-disable @typescript-eslint/no-require-imports */
// Explicit PR5 isolated PostgreSQL execution only. No .env, hosted adapters or Storage.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const {randomUUID,createHash}=require('node:crypto'),postgres=require('postgres'),{drizzle}=require('drizzle-orm/postgres-js'),{PgDialect}=require('drizzle-orm/pg-core');
const source=require('../scripts/preview-tracker-source.ts'),policy=require('../scripts/preview-tracker.ts'),execution=require('../scripts/preview-tracker-execution.ts');
const {catalog}=require('../scripts/migrate-local-submission-evaluations.cjs');
const cluster='7706835794155776020',port=55439,directory=path.resolve('test-results/r2/pgdata'),bin='C:/Program Files/PostgreSQL/18/bin';
const hash=x=>createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
const plain=x=>JSON.parse(JSON.stringify(x));
async function main(){
 const args=process.argv.slice(2),recoveryOnly=args.length===5&&args[3]==='--focus'&&args[4]==='recovery';
 assert.deepEqual(args.slice(0,3),['--execute','--confirm-cluster',cluster]);assert(args.length===3||recoveryOnly);
 const native=cp.execFileSync(path.join(bin,'pg_controldata.exe'),[directory],{encoding:'utf8',windowsHide:true});
 assert.equal(/Database system identifier:\s*(\d+)/.exec(native)?.[1],cluster);
 const pid=fs.readFileSync(path.join(directory,'postmaster.pid'),'utf8').split(/\r?\n/);assert.equal(Number(pid[3]),port);assert.equal(path.resolve(pid[1]),directory);
 const run=randomUUID().replaceAll('-',''),database='pr5_'+run,restored='pr5_restore_'+run,runtime='rtc_runtime_'+run.slice(0,8);
 const out=path.join(require('node:os').tmpdir(),'thesishs-pr5',run);fs.mkdirSync(out,{recursive:true});
 cp.execFileSync('icacls.exe',[out,'/inheritance:r','/grant:r',`${cp.execFileSync('whoami.exe',[],{encoding:'utf8',windowsHide:true}).trim()}:(OI)(CI)F`],{windowsHide:true,stdio:'pipe'});
 const clients=[],connect=(name,label='observer')=>{assert(['postgres',database,restored].includes(name));const c=postgres({host:'127.0.0.1',port,database:name,username:'r2_disposable',password:'',ssl:false,max:1,connect_timeout:4,onnotice(){},connection:{application_name:'pr5_'+label,statement_timeout:15000,lock_timeout:5000,idle_in_transaction_session_timeout:30000}});clients.push(c);return c;};
 const admin=connect('postgres','admin');let op,created=false,restoreCreated=false,roleCreated=false,dbOid,restoreOid,globalBefore;
 const report={run,database,restored,cluster,port,checks:[],hostedOperatorExecuted:false,storageCalls:0};
 const save=()=>fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2),{mode:0o600});
 async function identity(sql,name){const [r]=await sql`select current_database() as database,current_user as actor,host(inet_server_addr()) as address,inet_server_port() as port,current_setting('data_directory') as directory,current_setting('listen_addresses') as listen,(select system_identifier::text from pg_control_system()) as cluster,(select oid::text from pg_database where datname=current_database()) as oid`;
  assert.equal(r.database,name);assert.equal(r.actor,'r2_disposable');assert.equal(r.address,'127.0.0.1');assert.equal(r.port,port);assert.equal(path.resolve(r.directory),directory);assert.equal(r.listen,'127.0.0.1');assert.equal(r.cluster,cluster);return r.oid;}
 const globals=async()=>plain({databases:await admin`select oid::text,datname,datdba::text from pg_database order by oid`,roles:await admin`select md5(string_agg(to_jsonb(r)::text,'' order by oid)) as hash from pg_roles r`,memberships:await admin`select md5(coalesce(string_agg(to_jsonb(m)::text,'' order by roleid,member),'')) as hash from pg_auth_members m`});
 async function capture(sql){return sql.begin('isolation level repeatable read read only',async tx=>{
  const rows={},sequences={};for(const table of Object.values(source.trackerSource('0037').snapshot.tables)){
   rows[table.name]=plain((await tx`select count(*)::text as count,md5(coalesce(string_agg(h,'' order by h),'')) as hash from (select md5(to_jsonb(t)::text) as h from ${tx('public.'+table.name)} t) q`)[0]);
  }
  for(const r of await tx`select sequencename from pg_sequences where schemaname in ('public','drizzle') order by schemaname,sequencename`){const schema=r.sequencename==='__drizzle_migrations_id_seq'?'drizzle':'public';sequences[schema+'.'+r.sequencename]=plain((await tx`select last_value::text,is_called from ${tx(schema+'.'+r.sequencename)}`)[0]);}
  return {rows,sequences,catalog:plain(await catalog(tx)),ledger:plain(await tx`select id,hash,created_at::text from drizzle.__drizzle_migrations order by created_at,id`)};
 });}
 const check=async(name,work)=>{report.phase=name;save();const evidence=await work();report.checks.push({name,status:'PASS',evidence});save();console.log('PASS '+name);};
 try{
  await identity(admin,'postgres');globalBefore=await globals();
  assert(!(await admin`select 1 from pg_database where datname in (${database},${restored})`).length);
  assert(!(await admin`select 1 from pg_roles where rolname=${runtime}`).length);
  await admin.unsafe(`create role ${runtime} nologin nosuperuser nocreatedb nocreaterole noreplication nobypassrls`);roleCreated=true;
  await admin.unsafe(`create database ${database}`);created=true;op=connect(database,'operator');dbOid=await identity(op,database);
  const pins=source.trackerSource('0037'),orm=drizzle(op);await new PgDialect().migrate(pins.migrations.slice(0,30),orm._.session,{migrationsFolder:'db/migrations'});
  await op`insert into role(id,name) values(1,'Admin'),(2,'Adviser'),(3,'Student'),(4,'Panel')`;
  for(const[id,role]of [[1,1],[2,2],[3,3],[4,2],[5,2],[6,3],[7,2],[8,4]])await op`insert into users(id,first_name,last_name,email,password,role_id) values(${id},'PR5','Synthetic',${'pr5-'+id+'@example.invalid'},'not-a-login-secret',${role})`;
  await op`update main_adviser_designation set main_adviser_id=2,updated_by=1,revision=1 where id=1`;
  for(const id of [1,2,3])await op`insert into research_groups(id,group_name,strand,section,school_year,adviser_id,status,permission_mode) values(${id},'PR5 synthetic group','STEM','A','2026-2027',2,${id===3?'inactive':'active'},'legacy')`;
  await op`insert into group_members(group_id,user_id) values(1,3),(2,6)`;
  const [paper]=await op`insert into research_papers(group_id,title,abstract,status) values(1,'PR5 preserved','Synthetic','Approved') returning id`;
  const [first]=await op`insert into submissions(paper_id,submitted_by,version,file_url,status) values(${paper.id},3,'v1','synthetic/private-v1.pdf','Revision Required') returning id`;
  const [approved]=await op`insert into submissions(paper_id,submitted_by,version,file_url,status) values(${paper.id},3,'v2','synthetic/private-v2.pdf','Approved') returning id`;
  await op`insert into repositories(paper_id,is_published,published_at) values(${paper.id},true,now())`;
  const [co]=await op`insert into co_adviser_review_assignments(submission_id,co_adviser_id,assigned_by) values(${first.id},4,2) returning id`;
  await op`insert into co_adviser_review_assignments(submission_id,co_adviser_id,assigned_by,state,closed_at,closed_by,closure_reason) values(${first.id},5,2,'closed',now(),2,'preserve historical closure')`;
  for(const[user,group]of [[2,1],[3,1],[4,1],[8,1],[6,3]])await op`insert into group_message_read_states(group_id,user_id) values(${group},${user})`;
  // The established pre-0030 evaluation grant procedure revokes direct PUBLIC execution.
  await op`revoke all on function public.prevent_submission_evaluation_mutation() from public`;
  await op.unsafe(`grant usage on schema public,drizzle to ${runtime}`);
  for(const table of ['users','main_adviser_designation','research_groups','group_members','submissions'])await op.unsafe(`grant select,update(id) on public.${table} to ${runtime}`);
  for(const table of ['research_papers','research_milestones'])await op.unsafe(`grant select,insert,update on public.${table} to ${runtime}`);
  for(const table of ['repositories','submissions','task_notes','revision_responses'])await op.unsafe(`grant select,insert,update on public.${table} to ${runtime}`);
  for(const table of ['notifications','feedbacks','revision_items','group_messages'])await op.unsafe(`grant select,insert on public.${table} to ${runtime}`);
  await op.unsafe(`grant select,insert,update,delete on public.group_message_read_states to ${runtime}`);
  await op.unsafe(`grant update (revision,updated_by,updated_at) on public.main_adviser_designation to ${runtime}`);
  await op.unsafe(`grant update (group_name,updated_at) on public.research_groups to ${runtime}`);
  for(const seq of ['submissions_id_seq','research_papers_id_seq','repositories_id_seq','feedbacks_id_seq','revision_items_id_seq','revision_responses_id_seq','notifications_id_seq','group_messages_id_seq'])await op.unsafe(`grant usage on public.${seq} to ${runtime}`);
  await op.unsafe(`grant insert on public.activity_logs to ${runtime}`);await op.unsafe(`grant usage on public.activity_logs_id_seq to ${runtime}`);
  let before,committed;
  await check('exact-30-to-38-migration-preservation-runtime-grants',async()=>{
   before=await op.begin('isolation level repeatable read read only',tx=>policy.inspectTrackerCatalogState(tx,hash(database),false,runtime,'0037'));
   await op.begin(async tx=>{
    await tx`select pg_advisory_xact_lock(1296388937,15)`;await tx`lock table drizzle.__drizzle_migrations in share row exclusive mode`;
    for(const table of Object.values(pins.before.tables).map(t=>t.name).sort())await tx`lock table ${tx('public.'+table)} in share mode`;
    await execution.applyTrackerMigration(tx,op.options,'0037');await policy.grantTrackerRuntime(tx,runtime,'0037');await policy.verifyTrackerTransition(tx,'0037');
    committed=await policy.inspectTrackerCatalogState(tx,hash(database),true,runtime,'0037',before.retirement);policy.verifyTrackerPreservation(before,committed,'0037');
   });
   const independent=connect(database,'independent');const durable=await independent.begin('isolation level repeatable read read only',tx=>policy.inspectTrackerCatalogState(tx,hash(database),false,runtime,'0037',committed.retirement));
   policy.verifyTrackerPreservation(before,durable,'0037');assert.equal(durable.catalog,committed.catalog);
   assert.equal((await independent`select state from co_adviser_review_assignments where id=${co.id}`)[0].state,'closed');
   assert.deepEqual((await independent`select user_id from group_message_read_states order by user_id`).map(r=>r.user_id),[2,3]);
   assert.equal((await independent`select submission_id from repositories where paper_id=${paper.id}`)[0].submission_id,approved.id);
   return {predecessor:30,final:38,routines:8,triggers:24,retired:1,cursorsRemoved:3,independentReadback:true};
  });
  // Remaining verification is kept in a small companion function below.
  if(!recoveryOnly) await exercise({op,connect,database,runtime,check,capture,report});
  else {
   const [a]=await op`insert into academic_evaluation_results(paper_id,submission_id,version,kind,evaluation_date,score,recommendation,remarks,requires_redefense,recorded_by) values(${paper.id},${approved.id},1,'initial','2026-12-07',85,'Approved','PR5 recovery fixture',false,2) returning id`;
   await op`insert into research_clearances(paper_id,submission_id,academic_result_id,external_confirmed,physical_confirmed,remarks,cleared_by) values(${paper.id},${approved.id},${a.id},true,true,'PR5 recovery fixture',2)`;
   const [d]=await op`insert into research_adviser_designations(position,adviser_id,designated_by) values(1,4,1) returning id`;
   await op`insert into research_group_adviser_assignments(group_id,designation_id,assigned_by) values(2,${d.id},2)`;
  }
  await check('actual-private-backup-restoration',async()=>{
   const baseline=await capture(op),archive=path.join(out,'isolated.backup');
   fs.writeFileSync(path.join(out,'recovery-baseline.json'),JSON.stringify(baseline),{mode:0o600});
   const run=(name,args)=>cp.execFileSync(path.join(bin,name+'.exe'),args,{encoding:'utf8',windowsHide:true,timeout:60000,stdio:['ignore','pipe','pipe']});
   const endpoint=['-h','127.0.0.1','-p',String(port),'-U','r2_disposable','--no-password'];
   run('pg_dump',[...endpoint,'-d',database,'-Fc','-f',archive]);require('../scripts/upload-acceptance-safety.ts').privateFile(archive);
   const archiveHash=hash(fs.readFileSync(archive));assert(fs.statSync(archive).size>1024);run('pg_restore',['--list',archive]);run('pg_restore',['--file=NUL',archive]);
   await admin.unsafe(`create database ${restored} template template0`);restoreCreated=true;const target=connect(restored,'restore');restoreOid=await identity(target,restored);
   run('pg_restore',[...endpoint,'-d',restored,'--exit-on-error',archive]);
   assert.equal(hash(fs.readFileSync(archive)),archiveHash);const actual=await capture(target);
   // Use PostgreSQL's own parser on empty temporary copies, as in preview-schema.ts.
   // pg_dump/restore flattens ANDs and redistributes array coercions. No string stripping,
   // cast removal, broad exclusions or changes to the source/hosted catalog contract.
   const expectedCatalog=await canonicalRecoveryChecks(op,baseline.catalog),actualCatalog=await canonicalRecoveryChecks(target,actual.catalog);
   assert.deepEqual({...actual,catalog:actualCatalog},{...baseline,catalog:expectedCatalog});
   const weak=plain(actual.catalog);weak.constraints.find(c=>c.name==='academic_result_remarks_check').definition='CHECK (true)';
   assert.notDeepEqual(await canonicalRecoveryChecks(target,weak),expectedCatalog,'A weakened CHECK must remain a genuine discrepancy');
   return {archiveSha256:archiveHash,restoredLedger:actual.ledger.length,all43TableRowsSequencesCatalogMatched:true};
  });
  report.status=recoveryOnly?'PASS-RECOVERY-ONLY':'PASS';save();
 }catch(e){report.status='FAIL';report.error={name:e.name,code:e.code||e.cause?.code,message:String(e.message).slice(0,250),cause:e.cause?String(e.cause.message).slice(0,250):undefined,frame:e.stack?.split('\n').find(l=>l.includes('pr5-integrity'))};save();console.error(JSON.stringify(report.error));throw e;}
 finally{
  try {
  for(const c of clients.filter(c=>c!==admin))await c.end({timeout:2});
  await identity(admin,'postgres');
  for(const [name,exists,oid]of [[restored,restoreCreated,restoreOid],[database,created,dbOid]])if(exists){assert.equal((await admin`select oid::text from pg_database where datname=${name}`)[0].oid,oid);assert.equal((await admin`select count(*)::int as n from pg_stat_activity where datname=${name}`)[0].n,0);await admin.unsafe(`drop database ${name}`);}
  if(roleCreated)await admin.unsafe(`drop role ${runtime}`);
  if(globalBefore){assert.deepEqual(await globals(),globalBefore);report.cleanup={ownedDatabasesRolesDropped:true,preexistingDatabasesRolesMembershipsUnchanged:true};save();}
  } finally {await admin.end({timeout:2});}
  console.log('PASS owned target cleanup; pre-existing isolated-cluster databases/roles preserved');
 }
}
async function canonicalRecoveryChecks(sql,catalogState){
 const result=plain(catalogState);
 await sql.begin(async tx=>{
  const tables=[...new Set(result.constraints.filter(c=>c.type==='c').map(c=>c.relname))].sort();
  for(const table of tables){assert.match(table,/^[a-z_][a-z0-9_]*$/);await tx`create temporary table pr5_restore_check (like ${tx('public.'+table)}) on commit drop`;
   for(const c of result.constraints.filter(c=>c.relname===table&&c.type==='c')){
    assert(c.definition.startsWith('CHECK ('));await tx.unsafe('alter table pg_temp.pr5_restore_check add constraint pr5_expected '+c.definition);
    c.definition=(await tx`select pg_get_constraintdef(oid) as definition from pg_constraint where conrelid='pg_temp.pr5_restore_check'::regclass and conname='pr5_expected'`)[0].definition;
    await tx`alter table pg_temp.pr5_restore_check drop constraint pr5_expected`;
   }
   await tx`drop table pg_temp.pr5_restore_check`;
  }
 });return result;
}
async function exercise({op,connect,database,runtime,check,capture}){
 const Module=require('node:module'),{AsyncLocalStorage}=require('node:async_hooks'),als=new AsyncLocalStorage();
 const db=new Proxy({}, {get(_t,key){const target=als.getStore();assert(target,'Test DB context required');const value=target[key];return typeof value==='function'?value.bind(target):value;}});
 const original=Module._load;let ra,submission,academic,announcement,publication;
 Module._load=function(id,...args){if(id==='server-only')return{};if(id==='@/lib/db')return{db};if(id==='@/lib/auth/session')return{getSession:async()=>({userId:2,roleId:2})};if(id==='@/lib/auth/main-adviser')return{getCurrentMainAdviser:async()=>({userId:2,roleId:2})};return original.call(this,id,...args);};
 try{ra=require('../lib/repositories/research-adviser.repository.ts');submission=require('../lib/repositories/submission.repository.ts');academic={...require('../lib/repositories/academic-result.repository.ts'),...require('../lib/services/academic-result.service.ts')};announcement=require('../lib/repositories/announcement.repository.ts');publication=require('../lib/repositories/repository-publication.repository.ts');}finally{Module._load=original;}
 function runtimeDb(pool,gate){return drizzle(new Proxy(pool,{get(t,key){if(key==='options')return t.options;if(key==='begin')return(...args)=>{const work=args.pop(),options=typeof args[0]==='string'?args[0]:'';return t.begin(options,async tx=>{await tx.unsafe(`set local role ${runtime}`);const [role]=await tx`select current_user as actor,(select rolsuper from pg_roles where rolname=current_user) as superuser`;assert.equal(role.actor,runtime);assert.equal(role.superuser,false);const result=await work(tx);if(gate){gate.enter();await gate.hold;}return result;});};const value=Reflect.get(t,key);return typeof value==='function'?value.bind(t):value;}}));}
 const as=(orm,work)=>als.run(orm,work),normal=runtimeDb(connect(database,'runtime'));
 async function overlap(label,leftWork,rightWork){
  const l=connect(database,label+'_left'),r=connect(database,label+'_right');const leftPid=(await l`select pg_backend_pid() as pid`)[0].pid,rightPid=(await r`select pg_backend_pid() as pid`)[0].pid;
  let entered,release;const ready=new Promise(resolve=>{entered=resolve;}),hold=new Promise(resolve=>{release=resolve;});
  const left=as(runtimeDb(l,{enter:entered,hold}),leftWork);let right;
  try{await Promise.race([ready,left.then(()=>{throw Error('Missing transaction barrier');})]);right=as(runtimeDb(r),rightWork);right.catch(()=>{});
   let blocked=false;for(let i=0;i<40;i++){const [wait]=await op`select ${leftPid}::int=any(pg_blocking_pids(${rightPid})) as blocked`;if(wait.blocked){blocked=true;break;}await new Promise(resolve=>setTimeout(resolve,40));}
   assert(blocked,label+': actual overlapping lock wait required');release();const outcomes=await Promise.allSettled([left,right]);return {outcomes,leftPid,rightPid,observedBlocking:true};
  }finally{release();await Promise.allSettled([left,...(right?[right]:[])]);await l.end({timeout:2});await r.end({timeout:2});}
 }
 const revision=async()=>Number((await op`select revision from main_adviser_designation where id=1`)[0].revision);
 const groupRevision=async id=>{const [r]=await op`select id,ended_at from research_group_adviser_assignments where group_id=${id} order by id desc limit 1`;return r?r.id*2+(r.ended_at?1:0):0;};
 let d1,d2;
 await check('overlapping-RA-position-and-assignment-competition',async()=>{
  assert.equal((await as(normal,()=>ra.replaceResearchAdviser(1,{position:1,adviserId:4,expectedRevision:1}))).kind,'updated');
  const rev=await revision();let race=await overlap('positions',()=>ra.replaceResearchAdviser(1,{position:2,adviserId:5,expectedRevision:rev}),()=>ra.replaceResearchAdviser(1,{position:2,adviserId:7,expectedRevision:rev}));
  assert.deepEqual(race.outcomes.map(r=>r.value?.kind),['updated','stale']);
  const active=await op`select id,position,adviser_id from research_adviser_designations where revoked_at is null order by position`;assert.equal(active.length,2);assert.deepEqual(active.map(r=>r.adviser_id),[4,5]);[d1,d2]=active.map(r=>r.id);
  race=await overlap('assignment',()=>ra.assignGroupResearchAdviser(2,{groupId:1,designationId:d1,expectedRevision:0}),()=>ra.assignGroupResearchAdviser(2,{groupId:1,designationId:d2,expectedRevision:0}));
  assert.deepEqual(race.outcomes.map(r=>r.value?.kind),['updated','stale']);const rows=await op`select designation_id from research_group_adviser_assignments where group_id=1 and ended_at is null`;assert.deepEqual(rows.map(r=>r.designation_id),[d1]);
  return {realBlockingObserved:true,twoPositionsOnly:true,oneCurrentAssignment:true,staleCompetitorsRejected:true};
 });
 await check('bulk-assignment-injected-audit-failure-atomic-rollback',async()=>{
  await op.unsafe("create function public.pr5_audit_fault() returns trigger language plpgsql as $$begin if NEW.action='Research Group Adviser Assigned' and NEW.description like 'Group 2;%' then raise exception 'PR5 injected second-group audit failure';end if;return NEW;end$$");
  await op.unsafe('create trigger pr5_audit_fault before insert on activity_logs for each row execute function public.pr5_audit_fault()');
  const groupRevision1=await groupRevision(1);
  try{const before=await capture(op);await assert.rejects(()=>as(normal,()=>ra.assignGroupsResearchAdviser(2,{groups:[{groupId:1,expectedRevision:groupRevision1},{groupId:2,expectedRevision:0}],designationId:d2})));
   const after=await capture(connect(database,'bulk_readback'));assert.deepEqual(after.rows,before.rows);assert.deepEqual(after.catalog,before.catalog);assert.deepEqual(after.ledger,before.ledger);
   const changes=Object.keys(before.sequences).filter(k=>JSON.stringify(before.sequences[k])!==JSON.stringify(after.sequences[k]));assert(changes.length>0);assert(changes.every(k=>['public.research_group_adviser_assignments_id_seq','public.activity_logs_id_seq'].includes(k)));
   return {allRowsAndCatalogRolledBack:true,nonTransactionalSequenceAdvances:changes,noSequenceReset:true};
  }finally{await op.unsafe('drop trigger pr5_audit_fault on activity_logs');await op.unsafe('drop function public.pr5_audit_fault()');}
 });
 async function correctedRollback(){
  const before=await capture(op),rollback=Error('PR5 intentional rollback');let reservation=900000000;
  try{await op.begin(async tx=>{
   await tx`insert into announcements(id,author_id,request_id,title,message,audience_mode) values(900000000,2,'55555555-5555-4555-8555-555555555555','Synthetic PR5','Rollback only','everyone')`;
   const wrapped=require('./helpers/rollback-announcement-client.cjs').rollbackAnnouncementClient(tx,op.options,()=>{const base=reservation;reservation+=100;return{base,capacity:100};});
   await as(drizzle(wrapped),()=>announcement.announcementTransaction(2,store=>store.notify(900000000)));
   await wrapped.savepoint(inner=>as(drizzle(inner),()=>announcement.announcementTransaction(2,store=>store.notify(900000000))));
   assert.equal((await tx`select count(*)::int as n from notifications where announcement_id=900000000`)[0].n,7);
   throw rollback;
  });}catch(e){if(e!==rollback)throw e;}
  assert.deepEqual(await capture(connect(database,'adapter_readback')),before);return {actualNestedSavepoints:true,all43TablesCatalogLedgerSequencesUnchanged:true,notificationsDeduplicated:7};
 }
 await check('corrected-announcement-preservation-harness-real-PostgreSQL',correctedRollback);
 await check('RA-mutation-overlapping-authority-revocation',async()=>{
  const rev=await revision();const race=await overlap('revocation',()=>ra.renameResearchGroup(4,1,'PR5 synthetic group','PR5 authorized rename'),()=>ra.replaceResearchAdviser(1,{position:1,adviserId:null,expectedRevision:rev}));
  assert.deepEqual(race.outcomes.map(r=>r.value?.kind),['updated','updated']);assert.equal((await op`select group_name from research_groups where id=1`)[0].group_name,'PR5 authorized rename');
  assert.equal((await as(normal,()=>ra.renameResearchGroup(4,1,'PR5 authorized rename','forbidden'))).kind,'denied');
  assert((await op`select revoked_at from research_adviser_designations where id=${d1}`)[0].revoked_at);assert.equal((await op`select count(*)::int as n from research_group_adviser_assignments where designation_id=${d1} and ended_at is null`)[0].n,0);
  return {realBlockingObserved:true,preRevocationWriteSerialized:true,postRevocationDenied:true,assignmentHistoryRetained:true};
 });
 await check('competing-manuscript-version-creation',async()=>{
  const [paper]=await op`insert into research_papers(group_id,title,abstract) values(1,'PR5 submission race','Synthetic') returning id`;
  const input={paperId:paper.id,submittedBy:3,version:'v1',fileUrl:'synthetic/not-a-hosted-object.pdf',status:'Submitted'};
  const race=await overlap('submissions',()=>submission.createSubmission(input),()=>submission.createSubmission(input));
  assert.equal(race.outcomes[0].status,'fulfilled');assert.equal(race.outcomes[1].status,'rejected');const versions=await op`select version,status from submissions where paper_id=${paper.id}`;assert.deepEqual(plain(versions),[{version:'v1',status:'Submitted'}]);
  return {realBlockingObserved:true,onePersistedVersion:true,competingStaleWriteRejected:true,storageOperations:0};
 });
 let academicPaper,academicSubmission;
 const academicService=()=>academic.createAcademicResultService(academic.createAcademicResultRepository(db),async()=>({userId:2,roleId:2}));
 const decision=(kind,expectedVersion,score)=>({paperId:academicPaper,submissionId:academicSubmission,expectedVersion,kind,evaluationDate:'2026-12-07',score,recommendation:'Approved',remarks:'PR5 synthetic decision'});
 await check('conflicting-official-academic-decisions',async()=>{
  academicPaper=(await op`insert into research_papers(group_id,title,abstract,status) values(1,'PR5 academic race','Synthetic','Approved') returning id`)[0].id;
  academicSubmission=(await op`insert into submissions(paper_id,submitted_by,version,file_url,status) values(${academicPaper},3,'v1','synthetic/approved.pdf','Approved') returning id`)[0].id;
  const race=await overlap('decisions',()=>academicService().record(decision('initial',0,80)),()=>academicService().record(decision('initial',0,90)));
  assert.deepEqual(race.outcomes.map(r=>r.value?.success),[true,false]);const rows=await op`select version,score from academic_evaluation_results where paper_id=${academicPaper}`;assert.equal(rows.length,1);assert.equal(rows[0].version,1);assert.equal(Number(rows[0].score),80);
  return {realBlockingObserved:true,oneOfficialVersion:true,conflictingExpectedVersionRejected:true};
 });
 await check('clearance-invalidation-overlapping-publication-both-orders',async()=>{
  const grant=async()=>{const a=(await op`select id from academic_evaluation_results where paper_id=${academicPaper} order by version desc limit 1`)[0];return (await op`insert into research_clearances(paper_id,submission_id,academic_result_id,external_confirmed,physical_confirmed,remarks,cleared_by) values(${academicPaper},${academicSubmission},${a.id},true,true,'Synthetic verified conditions',2) returning id`)[0].id;};
  const publish=()=>publication.withPublicationContext(academicPaper,1,async c=>{if(!c.clearance||!c.submission)return false;return !!await publication.writePublication(c.tx,academicPaper,c.entry?.id,true,1,c.submission.id);});
  const firstClearance=await grant();let race=await overlap('invalidate_first',()=>academicService().record(decision('reassessment',1,81)),publish);
  assert.equal(race.outcomes[0].value?.success,true);assert.equal(race.outcomes[1].value,false);assert.equal((await op`select count(*)::int as n from repositories where paper_id=${academicPaper}`)[0].n,0);assert((await op`select invalidated_at from research_clearances where id=${firstClearance}`)[0].invalidated_at);
  const renewed=await grant();race=await overlap('publish_first',publish,()=>academicService().record(decision('reassessment',2,82)));
  assert.equal(race.outcomes[0].value,true);assert.equal(race.outcomes[1].value?.success,true);const entry=(await op`select submission_id,is_published from repositories where paper_id=${academicPaper}`)[0];assert.equal(entry.submission_id,academicSubmission);assert.equal(entry.is_published,true);assert((await op`select invalidated_at from research_clearances where id=${renewed}`)[0].invalidated_at);
  return {realBlockingObservedBothOrders:true,invalidatedClearanceCannotNewlyPublish:true,publishedExactBindingRetainedAcrossLaterInvalidation:true,storageNotExercised:true};
 });
}
if(require.main===module)main().catch(()=>{process.exitCode=1;console.error('PR5 stopped; inspect bounded private receipt; no automatic retry.');});
