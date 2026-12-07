/* eslint-disable @typescript-eslint/no-require-imports */
// Actual RT-B service with a transactional scope double; no database or environment access.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const view=require('../lib/research-progress.ts');
function load(file,mocks){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,
 {exports,Date,Error,require(id){if(id==='server-only')return {};if(Object.hasOwn(mocks,id))return mocks[id];if(/lib\/db|postgres|dotenv/.test(id))throw Error('Live adapter forbidden');return require(id.startsWith('@/')?path.resolve(id.slice(2)):id);}});return exports;}
function fixture(type='manual'){
 const state={actor:{userId:3,roleId:3},main:2,active:true,member:true,archived:false,assigned:false,logs:[],attempts:[],failLog:false,
  evidence:[{id:1,paperId:10,version:'v1',status:'Approved'},{id:2,paperId:10,version:'v2',status:'Under Review'},{id:3,paperId:20,version:'v3',status:'Approved'},{id:4,paperId:10,version:'v4',status:'Approved'}],
  row:{id:1,paperId:10,title:'Requirement',description:'Description',completionCriteria:'Criteria',verificationType:type,displaySequence:null,dueDate:'2026-11-01',baselineDueDate:null,effectiveDueDate:null,extensionReason:null,
   templateId:null,templateRequirementId:null,currentManualAttemptId:null,submissionId:null,verifiedBy:null,verifiedAt:null,revision:0}};
 const repository={async withPaper(id,role,paperId,work,allowArchivedRead=false){
  if(!state.active||paperId!==10||!(role===2&&id===state.main||role===3&&id===3&&state.member)||state.archived&&(!allowArchivedRead||role!==2))return null;
  const before=structuredClone({row:state.row,attempts:state.attempts,logs:state.logs});
  try{return await work({canManage:role===2&&!state.archived,canConfigure:role===2&&id===state.main&&!state.archived,templateAssigned:state.assigned,readOnly:state.archived,
   list:async()=>({milestones:[state.row],submissions:state.evidence.filter(e=>e.paperId===10),attempts:state.attempts.slice().reverse(),historyLimited:false}),
   milestone:async id=>id===1?state.row:undefined,evidence:async id=>state.evidence.find(e=>e.id===id&&e.paperId===10),
   pending:async id=>state.attempts.find(a=>a.milestoneId===id&&a.state==='Pending'),
   attempt:async(id,milestoneId)=>state.attempts.find(a=>a.id===id&&a.milestoneId===milestoneId),
   patch:async(row,patch)=>{assert.equal(row.revision,state.row.revision);state.row={...row,...patch,revision:row.revision+1};return state.row;},
   addAttempt:async data=>{if(data.state==='Pending'&&state.attempts.some(a=>a.state==='Pending'))throw Error('duplicate');const row={id:state.attempts.length+1,requestedBy:null,returnReason:null,resolvedBy:null,resolvedAt:null,verificationNotes:null,requestedAt:new Date(),revision:0,...data};state.attempts.push(row);return row;},
   patchAttempt:async(row,patch)=>{const next={...row,...patch,revision:row.revision+1};state.attempts=state.attempts.map(a=>a.id===row.id?next:a);return next;},
   log:async(...args)=>{if(state.failLog)throw Error('PRIVATE_AUDIT');state.logs.push(args);},create:async()=>assert.fail('not used'),
  });}catch(e){Object.assign(state,before);throw e;}
 }};
 const service=load('lib/services/research-progress.service.ts',{'@/lib/db':{db:{}},'@/lib/auth/current-account':{getCurrentAccount:async()=>state.actor},'@/lib/repositories/research-progress.repository':{createResearchProgressRepository:()=>repository}}).createResearchProgressService(repository,async()=>state.actor);
 const mutate=(operation,extra={})=>service.mutate({operation,paperId:10,milestoneId:1,expectedRevision:state.row.revision,...extra});
 const main=()=>{state.actor={userId:2,roleId:2};},student=()=>{state.actor={userId:3,roleId:3};};
 const edit=(extra={})=>mutate('edit',{title:state.row.title,description:state.row.description,completionCriteria:state.row.completionCriteria,verificationType:state.row.verificationType,displaySequence:state.row.displaySequence,...extra});
 return {state,service,mutate,main,student,edit};
}
test('request, duplicate prevention, return/resubmit and pending resolution preserve distinct notes/history',async()=>{
 const f=fixture();assert.equal((await f.mutate('request',{notes:'Student request'})).success,true);
 assert.equal((await f.mutate('request',{notes:'Duplicate'})).success,false);assert.equal(f.state.attempts.length,1);
 f.main();assert.equal((await f.mutate('return',{attemptId:1,expectedAttemptRevision:0,reason:'Complete the task first'})).success,true);
 assert.equal(f.state.attempts[0].resolvedBy,2);assert.ok(f.state.attempts[0].resolvedAt);f.student();
 assert.equal((await f.mutate('request',{notes:'Resubmission'})).success,true);f.main();
 assert.equal((await f.mutate('verify-manual',{verificationNotes:'Main confirms completion'})).success,true);
 assert.equal(f.state.attempts.length,2);assert.equal(f.state.attempts[1].notes,'Resubmission');assert.equal(f.state.attempts[1].verificationNotes,'Main confirms completion');
 assert.equal(f.state.attempts[1].state,'Resolved');assert.equal(f.state.row.currentManualAttemptId,2);
 const read=await f.service.read({paperId:10});assert.equal(view.milestoneCompleted(read.data.milestones[0]),true);
 assert.equal(view.milestoneOverdue(read.data.milestones[0],'2026-12-01'),true);
});
test('direct Main verification requires notes and does not invent a Student requester',async()=>{
 const f=fixture();f.main();assert.equal((await f.mutate('verify-manual',{verificationNotes:' '})).success,false);
 assert.equal((await f.mutate('verify-manual',{verificationNotes:'Observed completion'})).success,true);
 assert.equal(f.state.attempts[0].requestedBy,null);assert.equal(f.state.attempts[0].notes,'Observed completion');assert.equal(f.state.row.submissionId,null);
});
test('no-op and sequence edits preserve verification; substantive changes invalidate it',async()=>{
 const f=fixture();f.main();assert.equal((await f.mutate('verify-manual',{verificationNotes:'Verified'})).success,true);
 const verifiedAt=f.state.row.verifiedAt,revision=f.state.row.revision;
 assert.equal((await f.edit()).success,true);assert.equal(f.state.row.revision,revision);
 assert.equal((await f.edit({displaySequence:3})).success,true);assert.equal(f.state.row.verifiedAt,verifiedAt);assert.equal(f.state.row.currentManualAttemptId,1);
 assert.equal((await f.edit({completionCriteria:'Changed criteria'})).success,true);assert.equal(f.state.row.verifiedAt,null);assert.equal(f.state.row.currentManualAttemptId,null);assert.equal(f.state.attempts[0].state,'Resolved');
});
test('substantive edits supersede incompatible pending requests without deleting them',async()=>{
 const f=fixture();assert.equal((await f.mutate('request',{notes:'Original request'})).success,true);f.main();assert.equal((await f.edit({title:'Changed requirement'})).success,true);
 assert.equal(f.state.attempts[0].state,'Superseded');assert.equal(f.state.attempts[0].notes,'Original request');assert.equal(f.state.attempts[0].resolvedBy,2);
 f.student();assert.equal((await f.mutate('request',{notes:'New request'})).success,true);
});
test('same-paper Approved evidence and explicit replacement confirmation protect exact verification',async()=>{
 const f=fixture('manuscript');for(const submissionId of [2,3,999])assert.equal((await f.mutate('link',{submissionId})).success,false);
 assert.equal((await f.mutate('link',{submissionId:1})).success,true);f.main();assert.equal((await f.mutate('verify')).success,true);
 const verifiedAt=f.state.row.verifiedAt;f.state.evidence.push({id:5,paperId:10,version:'v5',status:'Submitted'});
 f.student();await f.mutate('link',{submissionId:1});assert.equal(f.state.row.verifiedAt,verifiedAt);
 assert.equal((await f.mutate('link',{submissionId:4})).success,false);assert.equal(f.state.row.submissionId,1);
 assert.equal((await f.mutate('link',{submissionId:4,confirmReplacement:true})).success,true);assert.equal(f.state.row.verifiedAt,null);
 f.main();await f.mutate('verify');const read=await f.service.read({paperId:10});assert.equal(view.milestoneCompleted(read.data.milestones[0]),true);
});
test('extensions retain original baseline, exact verification and pending requests',async()=>{
 const f=fixture();f.main();assert.equal((await f.mutate('verify-manual',{verificationNotes:'Verified'})).success,true);const at=f.state.row.verifiedAt;
 assert.equal((await f.mutate('extend',{dueDate:'2026-12-10',reason:'Approved extension'})).success,true);
 assert.equal(f.state.row.baselineDueDate,'2026-11-01');assert.equal(f.state.row.effectiveDueDate,'2026-12-10');assert.equal(f.state.row.verifiedAt,at);
 assert.equal((await f.mutate('extend',{dueDate:'2026-12-20',reason:'Further extension'})).success,true);assert.equal(f.state.row.baselineDueDate,'2026-11-01');
 assert.equal((await f.mutate('extend',{dueDate:'2026-12-15',reason:'Shorten'})).success,false);
 const pending=fixture();assert.equal((await pending.mutate('request',{notes:'Awaiting review'})).success,true);pending.main();
 const before=structuredClone(pending.state.attempts);
 assert.equal((await pending.mutate('extend',{dueDate:'2026-12-10',reason:'Preserve request'})).success,true);
 assert.deepEqual(pending.state.attempts,before);assert.equal(pending.state.row.baselineDueDate,'2026-11-01');
});
test('stale milestone/request revisions, missing reasons and incompatible types fail without mutation',async()=>{
 const f=fixture();await f.mutate('request',{notes:'Requested'});f.main();const before=JSON.stringify(f.state);
 for(const extra of [{attemptId:1,expectedAttemptRevision:99,reason:'Reason'},{attemptId:1,expectedAttemptRevision:0,reason:' '}])assert.equal((await f.mutate('return',extra)).success,false);
 assert.equal((await f.mutate('verify-manual',{verificationNotes:'Verified',expectedRevision:0})).success,false);
 assert.equal((await f.mutate('verify')).success,false);assert.equal(JSON.stringify(f.state),before);
});
test('current Main, active account, exact paper and Student membership are rechecked; archive is Main read-only',async()=>{
 const f=fixture();for(const actor of [null,{userId:2,roleId:1},{userId:2,roleId:4},{userId:9,roleId:2}]){f.state.actor=actor;assert.equal((await f.mutate('verify-manual',{verificationNotes:'Denied'})).success,false);}
 f.student();f.state.member=false;assert.equal((await f.mutate('request',{notes:'Denied'})).success,false);f.state.member=true;f.state.active=false;
 assert.equal((await f.service.read({paperId:10})).success,false);f.state.active=true;assert.equal((await f.service.read({paperId:11})).success,false);
 f.state.archived=true;assert.equal((await f.service.read({paperId:10})).success,false);f.main();const read=await f.service.read({paperId:10});
 assert.equal(read.success,true);assert.equal(read.data.canManage,false);assert.equal(read.data.milestones[0].canMutate,false);assert.equal((await f.edit({title:'Denied'})).success,false);
});
test('audit failures roll back request and verification attempts with safe uncertain-write guidance',async()=>{
 for(const operation of ['request','verify-manual']){const f=fixture();if(operation==='verify-manual')f.main();f.state.failLog=true;
 const result=await f.mutate(operation,operation==='request'?{notes:'Request'}:{verificationNotes:'Verify'});assert.equal(result.success,false);assert.match(result.message,/Reload and inspect/);assert.doesNotMatch(result.message,/PRIVATE/);assert.equal(f.state.attempts.length,0);assert.equal(f.state.row.revision,0);}
});
test('shared completion rejects foreign/unresolved references and incomplete or non-Approved evidence',()=>{
 const base={id:1,paperId:10,title:'M',dueDate:'2026-11-01',submissionId:null,verifiedBy:2,verifiedAt:'2026-12-01T00:00:00.000Z',revision:0,verificationType:'manual',currentManualAttemptId:4,
  manualAttempt:{id:4,milestoneId:1,state:'Resolved',resolvedBy:2,resolvedAt:'2026-12-01T00:00:00.000Z',verificationNotes:'Verified'}};
 assert.equal(view.milestoneCompleted(base),true);
 for(const patch of [{milestoneId:2},{state:'Pending'},{resolvedBy:9},{verificationNotes:' '},{resolvedAt:null}])assert.equal(view.milestoneCompleted({...base,manualAttempt:{...base.manualAttempt,...patch}}),false);
 const manuscript={...base,verificationType:'manuscript',currentManualAttemptId:null,submissionId:7,evidence:{id:7,paperId:10,status:'Approved'}};
 assert.equal(view.milestoneCompleted(manuscript),true);assert.equal(view.milestoneCompleted({...manuscript,evidence:{...manuscript.evidence,paperId:20}}),false);
 assert.equal(view.researchProgressSummary({milestones:[],today:'2026-12-01'}).percent,null);
 assert.equal(view.researchProgressSummary({milestones:[{...base,verifiedBy:null}],today:'2026-12-01'}).percent,0);
 assert.equal(view.milestoneOverdue({...base,effectiveDueDate:'2026-12-01'},'2026-12-01'),false);
});
test('cohort queries use group labels, bounded pages, active summaries and one repeatable snapshot (SQL double)',async()=>{
 const {drizzle}=require('drizzle-orm/pg-proxy'),schema=require('../db/schema/index.ts');const queries=[],txOptions=[];
 const db=drizzle(async(query,params)=>{queries.push({query,params});if(query.startsWith('select "id" from "users"'))return {rows:[[2]]};if(query.startsWith('select distinct'))return {rows:[['2026-2027','STEM','A']]};if(query.includes('count(distinct'))return {rows:[[3,2,4,3,2,1]]};return {rows:[]};},{schema});db.transaction=async(work,config)=>{txOptions.push(config);return work(db);};
 const guards=load('lib/repositories/research-supervision.repository.ts',{'@/lib/db':{db:{}},'./group-message-read-state.repository':{reconcileMessageReaders:async()=>{}}});
 const {sql}=require('drizzle-orm');
 const repo=load('lib/repositories/research-tracker.repository.ts',{'./research-supervision.repository':guards,
  './research-adviser.repository':{adviserGroupPredicate:()=>sql`true`,currentResearchAdviserPredicate:()=>sql`true`},
  './research-progress-predicate':load('lib/repositories/research-progress-predicate.ts',{})}).createResearchTrackerRepository(db);
 const data=await repo.read(2,2,{page:3,schoolYear:'2026-2027',strand:'STEM',section:'A',archived:true,view:'overview',sortBy:'verified',sortDirection:'desc',includeCohortOptions:true});
 assert.equal(data.summary.verified/data.summary.configured,.75);assert.equal(data.summary.unconfigured,1);assert.equal(queries.length,4);
 assert.deepEqual(data.filterOptions.cohorts,[{schoolYear:'2026-2027',strand:'STEM',section:'A'}]);
 assert.equal(txOptions[0].isolationLevel,'repeatable read');assert.equal(txOptions[0].accessMode,'read only');
 const list=queries.find(query=>query.query.includes('limit $'));assert.match(list.query,/limit \$\d+ offset \$\d+/);assert.ok(list.params.includes(26));assert.ok(list.params.includes(50));
 assert.ok(list.query.indexOf('order by')<list.query.indexOf(' limit '));assert.match(list.query,/desc/);
 for(const name of ['school_year','strand','section'])assert.match(list.query,new RegExp('"research_groups"\\."'+name+'" ='));
 const cohortQuery=queries.find(query=>query.query.startsWith('select distinct'));
 assert.match(cohortQuery.query,/select distinct/);assert.match(cohortQuery.query,/research_groups/);assert.ok(cohortQuery.params.includes(2));
 assert.doesNotMatch(list.query,/academic_sections|academic_section_id/);assert.ok(queries[1].params.includes('active'));assert.ok(list.params.includes('archived'));
});
test('navigation isolates Tracker to Student and current Main; responsive groups contain no mounted Tracker instances',()=>{
 const nav=require('../lib/constants/dashboard-navigation.ts');
 assert.ok(nav.dashboardLinks(3).some(l=>l.href==='/dashboard/student/tracker'));
 for(const role of [1,2,4])assert.ok(!nav.dashboardLinks(role).some(l=>l.href.includes('/tracker')));
 assert.ok(nav.withAdviserReports(nav.dashboardLinks(2),2,true).some(l=>l.href==='/dashboard/adviser/tracker'));
 assert.ok(!nav.withAdviserReports(nav.dashboardLinks(2),2,false).some(l=>l.href.includes('/tracker')));
 assert.doesNotMatch(fs.readFileSync('components/dashboard/adviser-groups.tsx','utf8'),/<ResearchProgress|setProgressPaper/);
});
