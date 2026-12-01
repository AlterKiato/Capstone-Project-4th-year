/* eslint-disable @typescript-eslint/no-require-imports */
// Actual repository, authority-lock helper and service with a Drizzle SQL double.
// No live database adapter, environment configuration or PostgreSQL connection.
const {test,after}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript'),{createHash}=require('node:crypto');
const {drizzle}=require('drizzle-orm/pg-proxy'),schema=require('../db/schema/index.ts');
function load(file,mocks){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,
 {exports,Date,Error,require(id){if(id==='server-only')return {};if(Object.hasOwn(mocks,id))return mocks[id];if(/lib\/db|postgres|dotenv/.test(id))throw Error('Live adapter forbidden');return require(id.startsWith('@/')?path.resolve(id.slice(2)):id);}});return exports;}
const repositoryPath='lib/repositories/research-progress.repository.ts',servicePath='lib/services/research-progress.service.ts';
const snapshots={};
function fixture({role=3,status='active',member=true,active=true,main=2,paperGroup=10}={}){
 const actor={userId:role===3?3:2,roleId:role},stamp='2026-12-01T00:00:00.000Z';
 const state={actor,queries:[],writes:0,tables:{users:[{id:actor.userId,role_id:role,is_active:active}],main_adviser_designation:[{id:1,main_adviser_id:main}],
  research_groups:[{id:10,status,school_year:'2026-2027'}],group_members:member?[{id:1,user_id:3,group_id:10}]:[],
  research_papers:[{id:20,group_id:paperGroup,milestone_template_id:null}],submissions:[],research_milestone_verification_attempts:[],
  research_milestones:[{id:30,paper_id:20,title:'Scoped manual requirement',description:'Description',completion_criteria:'Criteria',verification_type:'manual',due_date:'2026-12-01',
   revision:0,created_at:stamp,updated_at:stamp,display_sequence:null,baseline_due_date:null,effective_due_date:null,extension_reason:null,current_manual_attempt_id:null,submission_id:null,verified_by:null,verified_at:null}]}};
 const db=drizzle(async(query,params)=>{
  state.queries.push(query);if(/^set /.test(query))return {rows:[]};
  if(/^insert into "activity_logs"/.test(query)){state.writes++;return {rows:[]};}
  if(!query.startsWith('select'))throw Error('Unexpected write '+query);
  const table=/ from "(\w+)"/.exec(query)?.[1];assert(table&&state.tables[table],query);
  const where=query.split(' where ')[1]?.split(/ order by | limit | for /)[0]??'';
  const rows=state.tables[table].filter(row=>{
   for(const m of where.matchAll(/"\w+"\."(\w+)" = \$(\d+)/g))if(row[m[1]]!==params[Number(m[2])-1])return false;
   for(const m of where.matchAll(/"\w+"\."(\w+)" in \(([^)]+)\)/g))if(![...m[2].matchAll(/\$(\d+)/g)].some(p=>row[m[1]]===params[Number(p[1])-1]))return false;
   return true;
  });
  const fields=[...query.split(' from ')[0].matchAll(/(?:"\w+"\.)?"(\w+)"/g)].map(m=>m[1]);
  return {rows:rows.map(row=>fields.map(field=>row[field]??null))};
 });
 db.transaction=async work=>work(db);
 const authority=load('lib/repositories/research-supervision.repository.ts',{'@/lib/db':{db},'./group-message-read-state.repository':{reconcileMessageReaders:async()=>{}}});
 const repository=load(repositoryPath,{'@/db/schema':schema,'./research-supervision.repository':authority}).createResearchProgressRepository(db);
 const service=load(servicePath,{'@/lib/db':{db},'@/lib/auth/current-account':{getCurrentAccount:async()=>state.actor},'@/lib/repositories/research-progress.repository':{createResearchProgressRepository:()=>repository}}).createResearchProgressService(repository,async()=>state.actor);
 return {state,repository,service};
}
for(const [name,config,readOnly,canManage]of [['activeStudent',{role:3},false,false],['activeMain',{role:2},false,true],['archivedMain',{role:2,status:'archived'},true,false]]){
 test(`${name}: actual repository-to-service read returns correct readOnly and controls`,async()=>{
  const {state,service}=fixture(config),result=await service.read({paperId:20});assert.equal(result.success,true);assert.equal(result.data.readOnly,readOnly);assert.equal(result.data.canManage,canManage);
  assert.equal(result.data.milestones[0].canMutate,!readOnly);assert.equal(result.data.canCreate,canManage);assert.equal(state.writes,0);snapshots[name]=result.data;
 });
}
test('archived Student read denied before membership or data projection',async()=>{const {service,state}=fixture({status:'archived'});assert.equal((await service.read({paperId:20})).success,false);assert(!state.queries.some(q=>q.includes('from "research_milestones"')));});
test('unauthorized roles, inactive actors, lost designation, nonmembers and foreign papers denied',async()=>{
 for(const config of [{role:1},{role:4},{active:false},{role:2,active:false},{role:2,main:99},{member:false},{paperGroup:99}]){
  const {service,state}=fixture(config);assert.equal((await service.read({paperId:20})).success,false);assert.equal(state.writes,0);
 }
 const {service,state}=fixture();state.actor=null;assert.equal((await service.read({paperId:20})).success,false);assert.equal(state.queries.length,0);
});
test('archived mutations denied through service and repository guard even with archive admission',async()=>{
 const {service,repository,state}=fixture({role:2,status:'archived'});
 assert.equal((await service.mutate({operation:'create',paperId:20,title:'Denied',dueDate:'2026-12-01'})).success,false);
 await assert.rejects(repository.withPaper(2,2,20,async scope=>{assert.equal(scope.readOnly,true);await scope.log('Denied', {id:30,revision:0},undefined,'probe');},true),/read-only/);
 assert.equal(state.writes,0);
});
test('active scope internal guard agrees with returned state when archived eligibility is enabled',async()=>{
 const {repository,state}=fixture({role:2});
 await repository.withPaper(2,2,20,async scope=>{assert.equal(scope.readOnly,false);assert.equal(scope.canManage,true);await scope.log('Scope regression probe',{id:30,revision:0},undefined,'synthetic');},true);
 assert.equal(state.writes,1);
});
after(()=>{
 const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
 fs.mkdirSync('test-results/rt-b2',{recursive:true});fs.writeFileSync('test-results/rt-b2/read-snapshots.json',JSON.stringify({repositorySha:sha(repositoryPath),serviceSha:sha(servicePath),snapshots},null,2));
});
