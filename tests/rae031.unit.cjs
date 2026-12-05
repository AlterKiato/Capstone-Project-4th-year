/* eslint-disable @typescript-eslint/no-require-imports */
// RAE-03.1 adapter checks: real Drizzle savepoints and repository SQL, fake clients only.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),ts=require('typescript');
const {drizzle}=require('drizzle-orm/postgres-js');
const {rollbackAnnouncementClient}=require('./helpers/rollback-announcement-client.cjs');
function fixture(){
    const queries=[],options={parsers:{},serializers:{}};let base=700000000;
    function client(depth=0){return {options,savepoint(...args){const work=args.at(-1);return work(client(depth+1))},unsafe(query,params){queries.push({query,params,depth});const result=Promise.resolve([]);result.values=()=>Promise.resolve([]);return result}}}
    const raw=client();
    const wrapped=rollbackAnnouncementClient(raw,options,()=>{const allocation={base,capacity:100};base+=100;return allocation});
    return{raw,wrapped,queries,db:drizzle(wrapped)};
}
function repository(db){
    const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/repositories/announcement.repository.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require(id){
        if(id==='server-only'||id==='./research-adviser.repository')return{};
        if(id==='@/lib/db')return{db};
        return require(id.startsWith('@/')?path.resolve(id.slice(2)):id);
    }});return exports;
}
test('real Drizzle begin and nested savepoints keep explicit notification IDs and original recipient SQL',async()=>{
    const f=fixture();
    await repository(f.db).announcementTransaction(7,store=>store.notify(9));
    await f.db.transaction(tx=>repository(tx).announcementTransaction(7,store=>store.notify(10)));
    assert.deepEqual(f.queries.map(q=>q.depth),[1,2]);
    for(const [i,{query,params}]of f.queries.entries()){
        assert.match(query,/insert into "notifications" \(id, announcement_id, user_id, title, message\)/);
        assert.ok(query.includes(String(700000000+i*100)));
        assert.match(query,/case when row_number\(\) over \(\) <= 100/);
        assert.match(query,/end\)::integer, \$1,/);assert.equal(params[0],9+i);
        assert.match(query,/gm.group_id=t.group_id/);assert.match(query,/rg.status='active'/);
        assert.match(query,/on conflict \(announcement_id, user_id\) do nothing/);
        assert.doesNotMatch(query,/nextval|setval/i);
    }
});
test('named savepoints retain adapter and notification reservations cannot exceed integer ID range',async()=>{
    const f=fixture(),query='insert into "notifications" (announcement_id, user_id, title, message) select $1, u.id, $2, $3 from users u';
    await f.wrapped.savepoint('synthetic',inner=>inner.savepoint(inner2=>inner2.unsafe(query,[9,'Title','Message'])));
    assert.equal(f.queries[0].depth,2);assert.match(f.queries[0].query,/\(id, announcement_id/);
    const bad=rollbackAnnouncementClient({unsafe(){throw Error('SQL must not execute')}},{},()=>({base:2147483640,capacity:100}));
    assert.throws(()=>bad.unsafe(query,[]),assert.AssertionError);
});
test('unreviewed notification insert shapes fail before SQL; unrelated reads pass through unchanged',async()=>{
    const f=fixture();
    assert.throws(()=>f.wrapped.unsafe('insert into notifications (user_id) values ($1)',[3]),/Unreviewed notification INSERT/);
    assert.throws(()=>f.wrapped.unsafe('insert into "notifications" (announcement_id, user_id, title, message) values ($1,$2,$3,$4)',[]),/Unreviewed notification SELECT/);
    assert.equal(f.queries.length,0);await f.wrapped.unsafe('select 1',[]);assert.equal(f.queries[0].query,'select 1');
});
test('regression fixture reproduces the old savepoint escape while the corrected adapter covers that exact path',async()=>{
    const old=fixture();
    const legacy=new Proxy(old.raw,{get(target,key){
        if(key==='begin')return target.savepoint.bind(target);
        const value=Reflect.get(target,key);return typeof value==='function'?value.bind(target):value;
    }});
    await repository(drizzle(legacy)).announcementTransaction(7,store=>store.notify(9));
    assert.match(old.queries[0].query,/"notifications" \(announcement_id,/);
    const fixed=fixture();await repository(fixed.db).announcementTransaction(7,store=>store.notify(9));
    assert.match(fixed.queries[0].query,/"notifications" \(id, announcement_id,/);
});
