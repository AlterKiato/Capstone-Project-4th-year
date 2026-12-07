/* eslint-disable @typescript-eslint/no-require-imports */
// Focused offline batch authorization, transaction and modal checks; no live adapter.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const React=require('react');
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

const {bulkAssignResearchAdviserSchema}=require('../lib/validations/research-supervision.ts');
const helpers=require('../lib/research-adviser-assignment.ts');
function fixture({rows=[],authorized=true,failWrite=0}={}){
    const writes=[],events=[],reconciled=[];let transactions=0,attempts=0;
    const tx={select(){const q={from(){return q},where(){return q},orderBy(){return q},limit(){return q},for(mode){events.push('lock:'+mode);return q},then(ok,bad){assert(rows.length,'Unexpected select');return Promise.resolve(rows.shift()).then(ok,bad)}};return q},
        insert(table){return mutation(table)},update(table){return mutation(table)}};
    function mutation(table){const q={values(value){q.value=value;return q},set(value){q.value=value;return q},where(){return q},then(ok,bad){return Promise.resolve().then(()=>{if(++attempts===failWrite)throw Error('Synthetic write failure');writes.push({table:require('drizzle-orm').getTableName(table),value:q.value});return[]}).then(ok,bad)}};return q}
    const db={transaction:async work=>{transactions++;const saved=writes.length;try{return await work(tx)}catch(e){writes.splice(saved);throw e}}};
    const repo=load('lib/repositories/research-adviser.repository.ts',{'@/lib/db':{db},'./research-supervision.repository':{lockCurrentMainAdviser:async()=>{events.push('authority');return authorized?[{id:7,roleId:2,isActive:true},{id:8,roleId:2,isActive:true}]:null}},'./group-message-read-state.repository':{reconcileMessageReaders:async(_tx,ids)=>reconciled.push(ids)}});
    return{repo,writes,events,reconciled,get transactions(){return transactions}};
}
const batch={groups:[{groupId:12,expectedRevision:0},{groupId:13,expectedRevision:0}],designationId:5,confirmed:true};
const target=[{adviserId:8}];const designation=[{id:5,adviserId:8,revokedAt:null}];const groups=[{id:12,status:'active'},{id:13,status:'active'}];
test('strict bounded batch payload rejects duplicates, absent confirmation, empty and extra fields',()=>{
    assert(bulkAssignResearchAdviserSchema.safeParse(batch).success);
    for(const input of [{...batch,groups:[]},{...batch,groups:[batch.groups[0],batch.groups[0]]},{...batch,confirmed:false},{...batch,extra:1},{...batch,groups:[{groupId:12,expectedRevision:-1}]},{...batch,groups:Array.from({length:201},(_,i)=>({groupId:i+1,expectedRevision:0}))}])assert.equal(bulkAssignResearchAdviserSchema.safeParse(input).success,false);
});
test('one transaction assigns multiple groups in ID order with per-group audit and shared reader reconciliation',async()=>{
    const f=fixture({rows:[target,designation,groups,[],[]]});const result=await f.repo.assignGroupsResearchAdviser(7,{...batch,groups:[...batch.groups].reverse()});
    assert.equal(result.kind,'updated');assert.equal(result.changed,2);assert.equal(f.transactions,1);
    assert.deepEqual(f.writes.filter(w=>w.table==='research_group_adviser_assignments').map(w=>w.value.groupId),[12,13]);
    assert.equal(f.writes.filter(w=>w.table==='activity_logs').length,2);assert.deepEqual(Array.from(f.reconciled[0]),[12,13]);assert.equal(f.events[0],'authority');
});
test('invalid, archived, stale-later-row, revoked-target and unauthorized batches make no assignment/audit writes',async()=>{
    const cases=[{rows:[target,designation,[groups[0]]]}, {rows:[target,designation,[groups[0],{id:13,status:'archived'}]]},
        {rows:[target,designation,groups,[],[{id:9,designationId:6,endedAt:null}]]},{rows:[target,[{...designation[0],revokedAt:new Date()}]]},{rows:[target],authorized:false}];
    for(const c of cases){const f=fixture(c),result=await f.repo.assignGroupsResearchAdviser(7,batch);assert.notEqual(result.kind,'updated');assert.equal(f.writes.length,0);assert.equal(f.reconciled.length,0)}
});
test('direct MRA management ends current history, skips unchanged groups and keeps single-group assignment on the same guard',async()=>{
    const current={id:10,designationId:5,endedAt:null};const f=fixture({rows:[groups,[current],[]]});
    const result=await f.repo.assignGroupsResearchAdviser(7,{groups:[{groupId:12,expectedRevision:20},{groupId:13,expectedRevision:0}],designationId:null});
    assert.equal(result.changed,1);assert.equal(f.writes.filter(w=>w.table==='research_group_adviser_assignments').length,1);assert.equal(f.writes.filter(w=>w.table==='activity_logs').length,1);assert.deepEqual(Array.from(f.reconciled[0]),[12]);
    const unchanged=fixture({rows:[target,designation,groups,[current],[{...current,id:11}]]});assert.equal((await unchanged.repo.assignGroupsResearchAdviser(7,{...batch,groups:[{groupId:12,expectedRevision:20},{groupId:13,expectedRevision:22}]})).kind,'unchanged');assert.equal(unchanged.writes.length,0);
    const single=fixture({rows:[target,designation,[groups[0]],[]]});assert.equal((await single.repo.assignGroupResearchAdviser(7,{groupId:12,expectedRevision:0,designationId:5})).kind,'updated');assert.equal(single.transactions,1);
});
test('a mid-batch write failure propagates through the single transaction instead of committing a prefix',async()=>{
    const f=fixture({rows:[target,designation,groups,[],[]],failWrite:3});await assert.rejects(f.repo.assignGroupsResearchAdviser(7,batch),/Synthetic write failure/);assert.equal(f.writes.length,0);assert.equal(f.reconciled.length,0);assert.equal(f.transactions,1);
});
test('service denies non-MRA and invalid input before repository calls; uncertain result is not retried',async()=>{
    let actor=null,calls=0;const service=load('lib/services/research-supervision.service.ts',{'@/lib/auth/current-account':{},'@/lib/auth/main-adviser':{getCurrentMainAdviser:async()=>actor},'@/lib/auth/research-adviser':{},'@/lib/repositories/research-supervision.repository':{},'@/lib/repositories/research-adviser.repository':{assignGroupsResearchAdviser:async()=>{calls++;throw Error('Uncertain')}}});
    assert.equal((await service.bulkAssignResearchAdviser(batch)).success,false);assert.equal(calls,0);assert.equal(await service.getBulkResearchAdviserAssignments(),null);
    actor={userId:7};assert.equal((await service.bulkAssignResearchAdviser({...batch,confirmed:false})).success,false);assert.equal(calls,0);assert.equal((await service.bulkAssignResearchAdviser(batch)).uncertain,true);assert.equal(calls,1);
});
const data={groups:[{id:12,name:'Group A',schoolYear:'2026-2027',strand:'STEM',section:'A',designationId:null,revision:0},{id:13,name:'Group B',schoolYear:'2026-2027',strand:'HUMSS',section:'B',designationId:5,revision:20}],eligible:[{id:5,firstName:'Synthetic',lastName:'Adviser'}],catalog:[]};
function walk(element,predicate){if(!element||typeof element!=='object')return[];const result=predicate(element)?[element]:[];return result.concat(React.Children.toArray(element.props?.children).flatMap(child=>walk(child,predicate)))}
test('filters, select-all scope, filter-change clearing and no-effective-change submission behave in the actual modal',()=>{
    const state=[data,'',false,{schoolYear:'2026-2027',strand:'STEM',section:''},[],'5',false,false];let index=0;
    const component=load('components/dashboard/bulk-research-adviser-assignment.tsx',{
        react:{...React,useState:initial=>{const i=index++;if(!(i in state))state[i]=initial;return[state[i],next=>{state[i]=typeof next==='function'?next(state[i]):next}]},useEffect(){},useMemo:fn=>fn(),useRef:()=>({current:null})},
        'next/navigation':{useRouter:()=>({})},'./research-dialog':{default:()=>null},'@/lib/actions/research-supervision.action':{},'./bulk-research-adviser-assignment.module.css':{default:{}}}).AssignmentDialog;
    function render(){index=0;return component({onClose(){},onSaved(){}})}
    let tree=render();assert.equal(tree.props.submitDisabled,true);
    walk(tree,e=>e.type==='input'&&e.props.type==='checkbox')[0].props.onChange({target:{checked:true}});assert.deepEqual(Array.from(state[4]),[12]);
    state[6]=true;tree=render();assert.equal(tree.props.submitDisabled,false);
    const selects=walk(tree,e=>e.type==='select');selects[1].props.onChange({target:{value:'HUMSS'}});assert.equal(state[4].length,0);assert.equal(state[6],false);
    state[4]=[13];state[6]=true;tree=render();assert.equal(tree.props.submitDisabled,true);
    assert.equal(helpers.filterAssignmentGroups(data.groups,{schoolYear:'2026-2027',strand:'STEM',section:'A'}).length,1);assert.equal(helpers.defaultAssignmentYear(['2025-2026','2026-2027'],new Date('2026-12-05')), '2026-2027');
});
test('entry is MRA-only and dialog keeps independent keyboard-scrollable list and stacked viewport-bounded CSS',()=>{
    const source=fs.readFileSync('components/dashboard/adviser-groups.tsx','utf8');assert.match(source,/canManage && <div[^>]+><BulkResearchAdviserAssignment/);assert.match(source,/GroupResearchAdviser/);
    const css=fs.readFileSync('components/dashboard/bulk-research-adviser-assignment.module.css','utf8');assert.match(css,/1.85fr/);assert.match(css,/100dvh/);assert.match(css,/overflow-y: auto/);assert.match(css,/scrollbar-width: none/);assert.match(css,/max-width: 720px/);
    const modal=fs.readFileSync('components/dashboard/bulk-research-adviser-assignment.tsx','utf8');assert.match(modal,/aria-label="Filtered active research groups" tabIndex=\{0\}/);assert.match(modal,/Scroll to see more groups\./);assert.match(modal,/scrollContent/);
});
