/* eslint-disable @typescript-eslint/no-require-imports */
// RAE-02 focused offline checks. Database, provider and cookie evidence are separate.
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const { PgDialect } = require('drizzle-orm/pg-core');
const React = require('react'), {renderToStaticMarkup} = require('react-dom/server');
function load(file, mocks = {}) {
    const exports = {};
    vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText, { exports, require(id) {
        if (id === 'server-only') return {};
        if (Object.hasOwn(mocks, id)) return mocks[id];
        if (id === '@/lib/db' || /postgres|dotenv/.test(id)) throw Error('Live adapter forbidden');
        return require(id.startsWith('@/') ? path.resolve(id.slice(2)) : id);
    } });
    return exports;
}

const dialect = new PgDialect();
function authorityFixture(main, rows) {
    const locks=[],predicates=[];
    const tx={select(){const value=rows.shift();assert(value);const q={from(){return q},innerJoin(){return q},where(predicate){predicates.push(dialect.sqlToQuery(predicate));return q},for(mode){locks.push(mode);return q},then(ok,bad){return Promise.resolve(value).then(ok,bad)}};return q}};
    const repository=load('lib/repositories/research-adviser.repository.ts',{
        '@/lib/db':{db:{}}, './research-supervision.repository':{lockCurrentMainAdviser:async()=>main,currentMainAdviserPredicate:()=>require('drizzle-orm').sql`main_scope`},
        './group-message-read-state.repository':{},
    });
    return{repository,tx,locks,predicates};
}
test('combined scope reuses live RA exact-group policy and never historical delegation',()=>{
    const{repository}=authorityFixture(null,[]);
    const query=dialect.sqlToQuery(repository.adviserGroupPredicate(3,require('drizzle-orm').sql`research_groups.id`));
    assert.match(query.sql,/main_scope or/);assert.match(query.sql,/ga.group_id=research_groups.id/);assert.match(query.sql,/ra_group.status='active'/);assert.doesNotMatch(query.sql,/co_adviser/);
});
test('transaction guard distinguishes Main, assigned RA, missing assignment and revoked designation',async()=>{
    for(const[main,rows,expected,lockCount]of [[[],[[{status:'active'}]],'main',1],[null,[[{id:9}],[{status:'active'}],[{id:20}]],'research',3],[null,[[{id:9}],[{status:'active'}],[]],null,3],[null,[[]],null,1],[null,[[{id:9}],[{status:'archived'}]],null,2]]){
        const f=authorityFixture(main,rows);assert.equal(await f.repository.lockGroupReviewAdviser(f.tx,3,12),expected);assert.equal(f.locks.length,lockCount);
    }
    // No assignment row for the requested foreign group; actual guard SQL must bind that exact group and actor.
    const foreign=authorityFixture(null,[[{id:9}],[{status:'active'}],[]]);
    assert.equal(await foreign.repository.lockGroupReviewAdviser(foreign.tx,3,13),null);
    const scope=foreign.predicates.at(-1);
    assert.match(scope.sql,/"research_group_adviser_assignments"\."group_id" =/);
    assert.deepEqual(scope.params,[13,3]);
    assert.match(scope.sql,/"ended_at" is null/);assert.match(scope.sql,/"revoked_at" is null/);
});
test('RA verification records its actual actor while definitions and deadline changes stay reserved',async()=>{
    const row={id:1,paperId:12,revision:0,verificationType:'manuscript',submissionId:40,verifiedAt:null};let writes=0,logged=0,saved;
    const scope={canManage:true,canConfigure:false,readOnly:false,templateAssigned:true,milestone:async()=>row,evidence:async()=>({id:40,paperId:12,status:'Approved'}),patch:async(r,changes)=>{writes++;saved={...r,...changes,revision:1};return saved},log:async()=>{logged++}};
    const service=load('lib/services/research-progress.service.ts',{'@/lib/db':{db:{}},'@/lib/auth/current-account':{},'@/lib/repositories/research-progress.repository':{createResearchProgressRepository:()=>({})}}).createResearchProgressService({withPaper:async(a,r,p,work)=>work(scope)},async()=>({userId:3,roleId:2}));
    const inputs=[{operation:'create',paperId:12,title:'Requirement',dueDate:'2026-12-20'},
        {operation:'edit',paperId:12,milestoneId:1,expectedRevision:0,title:'Changed'},
        {operation:'extend',paperId:12,milestoneId:1,expectedRevision:0,dueDate:'2026-12-21',reason:'Synthetic extension'}];
    for(const input of inputs)assert.equal((await service.mutate(input)).success,false);
    assert.equal(writes,0);assert.equal((await service.mutate({operation:'verify',paperId:12,milestoneId:1,expectedRevision:0})).success,true);assert.equal(saved.verifiedBy,3);assert.equal(logged,1);
});
test('private PDF access uses exact group scope before and after signing, retaining the review TTL',async()=>{
    let allowed=true,signed=0,ttl;const mocks={
        '@/lib/auth/research-adviser':{getGroupReviewAdviser:async(group,id)=>allowed&&group===12&&id===3?{userId:3}:null},
        '@/lib/repositories/user.repository':{findUserById:async()=>({id:3,isActive:true,roleId:2})},
        '@/lib/repositories/submission.repository':{findSubmissionById:async()=>({id:40,paperId:20,version:'v1',fileUrl:'research/20/v1/synthetic.pdf'})},
        '@/lib/repositories/research-paper.repository':{findResearchPaperById:async()=>({id:20,groupId:12})},
        '@/lib/repositories/research-group.repository':{findResearchGroupById:async()=>({id:12})},'@/lib/repositories/group-member.repository':{},
        '@/lib/services/storage.service':{createResearchDocumentSignedUrl:async(p,t)=>{signed++;ttl=t;return'synthetic-capability'}},
    };
    const service=load('lib/services/submission-document.service.ts',mocks);
    assert.equal(await service.createSubmissionDocumentUrl(40,3,'adviser-review'),'synthetic-capability');assert.equal(ttl,1800);allowed=false;assert.equal(await service.createSubmissionDocumentUrl(40,3,'adviser-review'),null);assert.equal(signed,1);assert.equal(await service.createDelegatedSubmissionDocumentUrl(1,40,3),null);
});
test('assigned RA synthetic AI availability has a distinct recovery context and live processing stays off',async()=>{
    const actor={userId:3,roleId:2};const service=load('lib/services/adviser-research-assistant.service.ts',{
        '@/lib/auth/main-adviser':{getCurrentMainAdviser:async()=>null},'@/lib/auth/research-adviser':{getCurrentReviewAdviser:async()=>actor},'@/lib/auth/current-account':{getCurrentAccount:async()=>actor},
        '@/lib/repositories/adviser-submission.repository':{canAccessResearchDemoSubmission:async()=>true,findResearchDemoSubmissionVersion:async()=> 'v1'},
    });
    const result=await service.getResearchDemoAvailability({submissionId:40});assert.equal(result.success,true);assert.equal(result.recoveryContext.authority,'research');assert.equal(result.liveResearchEnabled,false);assert.equal((await service.getResearchDemoAvailability({submissionId:40,assignmentId:1})).success,false);
});
test('RA directory presentation omits creation, membership and assignment controls while Main retains them',()=>{
    const Component=load('components/dashboard/adviser-groups.tsx',{
        react:{...React,useEffect(){}},'next/navigation':{useRouter:()=>({refresh(){}})},'next/link':{default:p=>React.createElement('a',p,p.children)},
        './create-research-group-dialog':{default:()=>null},'@/lib/actions/group-member.action':{},'@/lib/actions/group-leadership.action':{},
        './bulk-research-adviser-assignment':{default:()=>React.createElement('span',null,'BULK_ASSIGN_RA')},
        './research-adviser-controls':{GroupResearchAdviser:()=>React.createElement('span',null,'ASSIGN_RA'),GroupNameControl:()=>React.createElement('span',null,'EDIT_NAME')},
        './adviser-groups.module.css':{default:{}},'./student-ui.module.css':{default:{}},'./project-archive-control':{default:()=>null},'./navigation-icon':{default:()=>null},
    }).default;
    const group={id:12,groupName:'Synthetic',strand:'STEM',section:'A',schoolYear:'2026-2027',status:'active',permissionMode:'leader_managed',leaderName:null,researchAdviserName:'RA',members:[],projects:[]};
    const ra=renderToStaticMarkup(React.createElement(Component,{groups:[group],canManage:false})),main=renderToStaticMarkup(React.createElement(Component,{groups:[group],canManage:true}));
    assert.doesNotMatch(ra,/New Group|ASSIGN_RA|Members for/);assert.match(ra,/EDIT_NAME/);assert.match(main,/New Group/);assert.match(main,/ASSIGN_RA/);assert.match(main,/Members for/);
});
