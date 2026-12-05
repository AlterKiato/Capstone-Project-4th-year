/* eslint-disable @typescript-eslint/no-require-imports */
// RAE-03 focused offline checks; no live adapter or PostgreSQL connection.
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const { PgDialect } = require('drizzle-orm/pg-core');
const { drizzle } = require('drizzle-orm/pg-proxy');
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

const validation = require('../lib/validations/announcement.ts');
const requestId = '11111111-1111-4111-8111-111111111111';
const input = audience => ({title:'Notice',message:'Synthetic notice',requestId,audience});
function fixture({roleId=2,isMain=false,isResearch=true,assigned=[12],active=true,authorId=7,mode='groups',targets=[12]}={}) {
    let writes=0, checks=[];
    const record={id:9,authorId,audienceMode:mode,archivedAt:null,revision:0};
    const store={actor:async()=>({id:7,roleId,isMain,isResearch,isActive:active,emailVerificationRequired:false}),
        catalog:async()=>[{id:1,schoolYear:'2026-2027',strand:'STEM'}],groups:async()=>assigned.map(id=>({id,name:'Group'})),
        authorizeGroups:async(ids,restricted)=>{checks.push([...ids]);return ids.length>0 && ids.every(id=>[12,13].includes(id)&&(!restricted||assigned.includes(id)))},
        find:async()=>record,targets:async()=>targets.map(groupId=>({groupId})),
        publish:async()=>{writes++;return record},addTargets:async()=>{},notify:async()=>{},audit:async()=>{},update:async()=>{writes++}};
    const service=load('lib/services/announcement.service.ts',{'@/lib/auth/session':{getSession:async()=>({userId:7,roleId})},
        '@/lib/repositories/announcement.repository':{announcementTransaction:async(id,work)=>work(store)}});
    return{service,get writes(){return writes},checks};
}
test('strict group audience accepts multiple IDs and rejects duplicates, empty, mixed payload shapes and edit retargeting',()=>{
    assert.equal(validation.publishAnnouncementSchema.safeParse(input({mode:'groups',groupIds:[12,13]})).success,true);
    for(const audience of [{mode:'groups',groupIds:[]},{mode:'groups',groupIds:[12,12]},{mode:'groups',groupIds:[-1]},{mode:'groups',groupIds:[12],roleIds:[3]}])
        assert.equal(validation.publishAnnouncementSchema.safeParse(input(audience)).success,false);
    assert.equal(validation.editAnnouncementSchema.safeParse({id:9,revision:0,title:'Notice',message:'Text',audience:{mode:'groups',groupIds:[13]}}).success,false);
});
test('Admin and Main preserve all institutional audiences and can target active groups',async()=>{
    for(const actor of [{roleId:1,isMain:false,isResearch:false},{roleId:2,isMain:true,isResearch:false}]) {
        const f=fixture(actor);
        for(const audience of [{mode:'everyone'},{mode:'roles',roleIds:[3]},{mode:'strands',schoolYear:'2026-2027',strands:['STEM']},{mode:'sections',schoolYear:'2026-2027',sectionIds:[1]},{mode:'groups',groupIds:[12,13]}])
            assert.equal((await f.service.mutateAnnouncement('publish',input(audience))).success,true);
        assert.equal(f.writes,5);
    }
});
test('RA publishes only assigned groups; arbitrary, mixed, institution-wide, empty scope and revoked accounts write nothing',async()=>{
    const allowed=fixture({assigned:[12,13]});assert.equal((await allowed.service.mutateAnnouncement('publish',input({mode:'groups',groupIds:[12,13]}))).success,true);assert.equal(allowed.writes,1);
    for(const audience of [{mode:'everyone'},{mode:'roles',roleIds:[3]},{mode:'sections',schoolYear:'2026-2027',sectionIds:[1]},{mode:'groups',groupIds:[13]},{mode:'groups',groupIds:[12,13]},{mode:'groups',groupIds:[999]}]) {
        const f=fixture();assert.equal((await f.service.mutateAnnouncement('publish',input(audience))).success,false);assert.equal(f.writes,0);
    }
    for(const options of [{assigned:[]},{isResearch:false},{active:false}]){const f=fixture(options);assert.equal((await f.service.mutateAnnouncement('publish',input({mode:'groups',groupIds:[12]}))).success,false);assert.equal(f.writes,0)}
});
test('edit/archive recheck all original group targets and authorship; reassigned, revoked and institutional scope deny RA management',async()=>{
    for(const kind of ['edit','archive']) {
        const data={id:9,revision:0,...(kind==='edit'?{title:'Updated',message:'Updated text'}:{})};
        const allowed=fixture();assert.equal((await allowed.service.mutateAnnouncement(kind,data)).success,true);assert.equal(allowed.writes,1);
        for(const options of [{assigned:[]},{assigned:[13]},{targets:[12,13]},{isResearch:false},{authorId:8},{mode:'everyone',targets:[]}]) {
            const f=fixture(options);assert.equal((await f.service.mutateAnnouncement(kind,data)).success,false);assert.equal(f.writes,0);
        }
        const admin=fixture({roleId:1,isResearch:false,authorId:8});assert.equal((await admin.service.mutateAnnouncement(kind,data)).success,true);
    }
});
function repositoryFixture(responses=[]) {
    const queries=[];
    const db=drizzle(async(query,params)=>{queries.push({query,params});return{rows:responses.shift()??[]}});
    db.transaction=work=>work(db);
    const authority=load('lib/repositories/research-adviser.repository.ts',{'@/lib/db':{db},'./research-supervision.repository':{},'./group-message-read-state.repository':{}});
    const repository=load('lib/repositories/announcement.repository.ts',{'@/lib/db':{db},'./research-adviser.repository':authority});
    return {repository,queries};
}
test('actual generated recipient SQL shares current membership rule across feed/direct/notifications and deduplicates delivery',async()=>{
    const f=repositoryFixture();
    await f.repository.announcementTransaction(7,async store=>{
        await store.list({manager:false,admin:false,research:false,archived:false,search:'',page:1,id:9});await store.notify(9);await store.addTargets(9,{mode:'groups',groupIds:[12,13]});
    });
    for(const {query} of f.queries.slice(0,2)){assert.match(query,/gm.user_id="users"."id"/);assert.match(query,/gm.group_id=t.group_id/);assert.match(query,/rg.status='active'/);assert.match(query,/"users"."role_id" = 3/)}
    assert.match(f.queries[0].query,/"announcements"."id" =/);
    assert.match(f.queries[1].query,/"users"."is_active" = true/);assert.match(f.queries[1].query,/"users"."email_verified_at" is not null/);
    assert.match(f.queries[1].query,/on conflict \(announcement_id, user_id\) do nothing/);
    assert.match(f.queries[2].query,/insert into "announcement_targets"/);assert.match(f.queries[2].query,/"group_id"/);
    assert.ok(f.queries[2].params.includes(12));assert.ok(f.queries[2].params.includes(13));
    const management=new PgDialect().sqlToQuery(f.repository.researchAnnouncementManagement(7));
    assert.match(management.sql,/not exists/);assert.match(management.sql,/ga.group_id=t.group_id/);assert.match(management.sql,/ra.revoked_at is null/);assert.match(management.sql,/ga.ended_at is null/);
});
test('repository takes account/singleton/designation locks before sorted group locks and denies missing scope',async()=>{
    const f=repositoryFixture([[[7,2,true,false,null]],[[8]],[[5]],[[12]],[[1]],[[13]],[]]);
    await f.repository.announcementTransaction(7,async store=>{assert.equal((await store.actor()).isResearch,true);assert.equal(await store.authorizeGroups([13,12],true),false)});
    assert.match(f.queries[0].query,/from "users".*for share/);assert.match(f.queries[1].query,/main_adviser_designation.*for share/);assert.match(f.queries[2].query,/research_adviser_designations[\s\S]*for share/);
    assert.deepEqual(f.queries.filter(q=>q.query.includes('from "research_groups"')).map(q=>q.params[0]),[12,13]);
});
test('RA composer exposes only group audience, preserves editable preset choices and disables creation without assignments',()=>{
    const Component=load('components/dashboard/announcement-controls.tsx',{'next/navigation':{useRouter:()=>({})},'./research-dialog':{default:()=>null},'./navigation-icon':{default:()=>null},'@/lib/actions/announcement.actions':{},'./announcements.module.css':{default:{}}}).default;
    const empty=renderToStaticMarkup(React.createElement(Component,{groupOnly:true,groups:[]}));assert.match(empty,/disabled/);
    const source=fs.readFileSync('components/dashboard/announcement-controls.tsx','utf8');
    assert.match(source,/!groupOnly &&/);assert.match(source,/mode === "groups" \? \{ mode, groupIds:/);assert.match(source,/The audience stays the same/);
    const templates=require('../lib/announcement-templates.ts');assert.ok(templates.announcementTemplates.length>=6);
    assert.equal(templates.announcementTemplateNeedsConfirmation({title:'Custom',message:'Text'},templates.announcementTemplates[0]),true);
});
test('0037 adds only group targeting and preserves old audience shapes and existing records',()=>{
    const migration=fs.readFileSync('db/migrations/0037_announcement_group_targets.sql','utf8');
    assert.doesNotMatch(migration,/DROP TABLE|DELETE FROM|(?:^|\n)UPDATE |TRUNCATE|DROP COLUMN/i);
    assert.match(migration,/ADD COLUMN "group_id" integer/);assert.match(migration,/ON DELETE restrict/);assert.match(migration,/'everyone','roles','groups'/);assert.match(migration,/'strands','sections'/);
    const journal=JSON.parse(fs.readFileSync('db/migrations/meta/_journal.json'));assert.equal(journal.entries.length,38);assert.equal(journal.entries.at(-1).tag,'0037_announcement_group_targets');
});
