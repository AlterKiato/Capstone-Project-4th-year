/* eslint-disable @typescript-eslint/no-require-imports */
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function harness(refresh=()=>{},canRefresh=()=>true,last=0,initial=0){
    let now=initial,next=0;const timers=new Map(),listeners={focus:new Set(),visibilitychange:new Set()};
    const document={hidden:false,addEventListener:(n,f)=>listeners[n].add(f),removeEventListener:(n,f)=>listeners[n].delete(f)};
    const window={setTimeout:(f,ms)=>{const id=++next;timers.set(id,{f,at:now+ms});return id;},clearTimeout:id=>timers.delete(id),
        addEventListener:(n,f)=>listeners[n].add(f),removeEventListener:(n,f)=>listeners[n].delete(f)};
    const exports={};class Clock extends Date{static now(){return now;}}
    vm.runInNewContext(ts.transpileModule(fs.readFileSync('lib/page-refresh.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,document,window,Date:Clock});
    const attempts=[];const stop=exports.schedulePageRefresh(refresh,canRefresh,last,at=>attempts.push(at));
    const flush=async()=>{for(let i=0;i<5;i++)await Promise.resolve();};
    return {policy:exports,attempts,stop,timers,listeners,flush,
        focus(){for(const f of listeners.focus)f();},
        hidden(value){document.hidden=value;for(const f of listeners.visibilitychange)f();},
        async advance(ms){const target=now+ms;while(true){const entry=[...timers.entries()].sort((a,b)=>a[1].at-b[1].at)[0];if(!entry||entry[1].at>target)break;
            now=entry[1].at;timers.delete(entry[0]);entry[1].f();await flush();}now=target;await flush();}};
}
test('no mount request; 60-second visible cadence and fresh focus/visibility events do not burst',async()=>{
    let calls=0;const h=harness(()=>{calls++;});
    await h.advance(59999);assert.equal(calls,0);await h.advance(1);assert.equal(calls,1);
    h.focus();h.hidden(false);h.focus();await h.flush();assert.equal(calls,1);
    await h.advance(60000);assert.equal(calls,2);h.stop();
});
test('hidden documents stop timers; a stale return refreshes once without catch-up traffic',async()=>{
    let calls=0;const h=harness(()=>{calls++;});await h.advance(30000);h.hidden(true);
    assert.equal(h.timers.size,0);await h.advance(300000);h.focus();assert.equal(calls,0);
    h.hidden(false);h.focus();await h.flush();assert.equal(calls,1);assert.equal(h.attempts.length,1);h.stop();
});
test('slow async refresh never overlaps; unmount removes listeners/timers even while pending',async()=>{
    let calls=0,finish;const h=harness(()=>{calls++;return new Promise(resolve=>{finish=resolve;});});
    await h.advance(60000);await h.advance(180000);h.focus();await h.flush();assert.equal(calls,1);
    h.stop();finish();await h.flush();assert.equal(h.timers.size,0);assert.equal(h.listeners.focus.size,0);assert.equal(h.listeners.visibilitychange.size,0);
    await h.advance(300000);assert.equal(calls,1);
});
test('busy work blocks polling; cached stale visit refreshes immediately; failures use the next normal interval',async()=>{
    let calls=0,busy=true;const h=harness(()=>{calls++;throw Error('offline');},()=>!busy);
    await h.advance(60000);assert.equal(calls,0);busy=false;h.focus();await h.flush();assert.equal(calls,1);
    await h.advance(59999);assert.equal(calls,1);await h.advance(1);assert.equal(calls,2);h.stop();
    let returned=0;const cached=harness(()=>{returned++;},()=>true,0,120000);await cached.flush();assert.equal(returned,1);cached.stop();
});
test('route policy includes information listings and excludes forms, review, AI, Tracker detail and existing pollers',()=>{
    const h=harness();
    for(const path of ['/dashboard/student','/dashboard/student/group','/dashboard/adviser','/dashboard/admin','/dashboard/adviser/groups','/dashboard/admin/groups',
        '/dashboard/student/submissions','/dashboard/adviser/submissions','/dashboard/announcements'])assert.equal(h.policy.automaticallyRefreshRoute(path),true,path);
    for(const path of ['/dashboard/student/workspace','/dashboard/adviser/submissions/10','/dashboard/admin/users','/dashboard/admin/reports',
        '/dashboard/adviser/messages','/dashboard/student/notifications','/dashboard/settings','/dashboard/adviser/tracker','/dashboard/student/tracker'])
        assert.equal(h.policy.automaticallyRefreshRoute(path),false,path);
    h.stop();
});
