/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test'), assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { MessagingClient, mergeMessages, ownMessagingClient, clearMessagingSession } = require('../lib/messaging/messaging-client.ts');
const { dashboardLinks } = require('../lib/constants/dashboard-navigation.ts');
const flush = () => new Promise(resolve => setImmediate(resolve));
const message = (id, groupId=1, createdAt=`2026-11-24T01:00:00.${String(id).padStart(6,'0')}Z`) => ({id,groupId,senderId:2,senderName:'Synthetic Adviser',content:'Synthetic '+id,createdAt});
const group = groupId => ({groupId,name:'Group '+groupId,strand:'STEM',section:'A',canRead:true,canSend:true,sendDeniedReason:null});
function fixture(overrides={}) {
    const calls=[],timers=new Map();let next=0,now=100000;
    const actions={
        list:async input=>{calls.push(['list',input]);return {success:true,data:{conversations:[1,2].map(id=>({...group(id),latestMessage:null})),nextOffset:null}};},
        details:async()=>({success:true,data:group(1)}),
        recent:async input=>{calls.push(['recent',input]);return{success:true,data:{conversation:group(input.groupId),messages:[message(10,input.groupId)],hasOlder:true,olderCursor:{groupId:input.groupId,id:10,createdAt:'2026-11-24T01:00:00.000010Z'},updatesCursor:{groupId:input.groupId,afterId:10}}};},
        updates:async input=>{calls.push(['updates',structuredClone(input)]);return{success:true,data:{conversation:group(input.groupId),messages:[],hasMore:false,cursor:input.cursor}};},
        older:async input=>{calls.push(['older',input]);return{success:true,data:{conversation:group(input.groupId),messages:[message(1,input.groupId)],hasOlder:false,olderCursor:null}};},
        send:async input=>{calls.push(['send',input]);return{success:true,data:{...message(20,input.groupId),senderId:3,content:input.content}};},...overrides,
    };
    const client=new MessagingClient(3,10000000,actions,{now:()=>now,schedule:(work,delay)=>{assert.ok([5000,15000].includes(delay));timers.set(++next,work);return next;},cancel:id=>timers.delete(id),requestId:randomUUID});
    return {client,actions,calls,timers,advance:n=>{now+=n;},async start(){client.setActivity(true,true,true);await flush();}};
}
test('one active owner: closed/hidden idle, one timer, immediate resume, same cursor, logout and expiry purge',async()=>{
    const f=fixture();assert.equal(f.calls.length,0);f.client.setActivity(false,false,true);assert.equal(f.calls.length,0);
    await f.start();assert.equal(f.client.snapshot().phase,'ready');assert.equal(f.timers.size,1);
    f.client.setActivity(false,false,true);assert.equal(f.timers.size,0);const before=f.calls.length;await f.client.refresh();assert.equal(f.calls.length,before);
    f.client.setActivity(true,true,false);await flush();assert.equal(f.calls.length,before);
    f.client.setActivity(true,true,true);await flush();assert.equal(f.calls.at(-1)[0],'updates');assert.equal(f.calls.at(-1)[1].cursor.afterId,10);assert.equal(f.timers.size,1);
    f.client.draft('Private draft');const release=ownMessagingClient(f.client);clearMessagingSession();assert.equal(f.client.snapshot().messages.length,0);assert.equal(f.client.snapshot().draft,'');
    const count=f.calls.length;f.client.setActivity(true,true,true);await f.client.refresh();assert.equal(f.calls.length,count);release();
    const expired=fixture();await expired.start();expired.advance(10000000);await expired.client.refresh();assert.equal(expired.client.snapshot().phase,'denied');assert.equal(expired.timers.size,0);
});
test('incremental bursts drain fully; full-precision ordering and ID merge; send/older never advance update cursor',async()=>{
    const received=[];
    const f=fixture({updates:async input=>{received.push(structuredClone(input.cursor));const after=input.cursor.afterId;
        const messages=[message(11,1,'2026-11-24T00:00:00.123456Z'),message(12),message(13)].filter(m=>m.id>after).slice(0,2);
        return{success:true,data:{conversation:group(1),messages,hasMore:after<12,cursor:{groupId:1,afterId:messages.at(-1)?.id??after}}};}});
    await f.start();await f.client.refresh();assert.deepEqual(received.map(c=>c.afterId),[10,12]);
    assert.deepEqual(f.client.snapshot().messages.map(m=>m.id),[11,10,12,13]);
    f.client.draft('Same intentional text');await f.client.send();assert.equal(f.client.snapshot().draft,'');
    await flush();assert.equal(received.at(-1).afterId,13);assert.equal(f.client.snapshot().messages.filter(m=>m.id===20).length,1);
    await f.client.loadOlder();await flush();assert.equal(f.calls.find(c=>c[0]==='older')[1].before.createdAt,'2026-11-24T01:00:00.000010Z');assert.equal(received.at(-1).afterId,13);
    assert.equal(mergeMessages([message(1)],[message(1)]).length,1);f.client.dispose();
});
test('permission loss remains read-only; access denial purges data and ignores subsequent old history',async()=>{
    let deny=false;
    const f=fixture({updates:async input=>deny?{success:false,kind:'denied',message:'Denied'}:{success:true,data:{conversation:{...group(1),canSend:false},messages:[],hasMore:false,cursor:input.cursor}}});
    await f.start();await f.client.refresh();assert.equal(f.client.snapshot().conversation.canSend,false);assert.equal(f.client.snapshot().messages.length,1);
    f.client.draft('Not allowed');await f.client.send();assert.ok(!f.calls.some(c=>c[0]==='send'));
    deny=true;await f.client.refresh();assert.equal(f.client.snapshot().phase,'denied');assert.equal(f.client.snapshot().messages.length,0);assert.equal(f.client.snapshot().draft,'');assert.ok(!f.client.snapshot().conversations.some(c=>c.groupId===1));f.client.dispose();
});
test('temporary transport failure hides data, retains cursor and recovers without losing loaded history',async()=>{
    let fail=true,after;
    const f=fixture({updates:async input=>{after=input.cursor.afterId;if(fail)throw Error('synthetic transport');return{success:true,data:{conversation:group(1),messages:[message(11)],hasMore:false,cursor:{groupId:1,afterId:11}}};}});
    await f.start();await f.client.refresh();assert.equal(f.client.snapshot().phase,'error');assert.equal(f.client.snapshot().conversation,null);
    fail=false;await f.client.refresh();assert.equal(after,10);assert.equal(f.client.snapshot().phase,'ready');assert.deepEqual(f.client.snapshot().messages.map(m=>m.id),[10,11]);f.client.dispose();
});
test('group switch rejects stale reads and in-flight send cannot erase another draft',async()=>{
    let resolve;const f=fixture({send:input=>new Promise(r=>{resolve=()=>r({success:true,data:message(20,input.groupId)});})});
    await f.start();f.client.draft('Group one draft');const sending=f.client.send();await flush();
    f.client.select(2);f.client.draft('Group two draft');resolve();await sending;await flush();
    assert.equal(f.client.snapshot().selected,2);assert.equal(f.client.snapshot().draft,'Group two draft');assert.ok(f.client.snapshot().messages.every(m=>m.groupId===2));
    f.client.select(1);await flush();assert.equal(f.client.snapshot().draft,'Group one draft');assert.equal(f.client.snapshot().uncertain,true);f.client.dispose();
    let finish;const old=fixture({recent:input=>new Promise(r=>{finish=()=>r({success:true,data:{conversation:group(input.groupId),messages:[message(10,input.groupId)],hasOlder:false,olderCursor:null,updatesCursor:{groupId:input.groupId,afterId:10}}});})});
    old.client.setActivity(true,true,true);await flush();old.client.setActivity(false,false,true);finish();await flush();assert.equal(old.client.snapshot().messages.length,0);old.client.dispose();
});
test('ambiguous delivery preserves draft, never auto-resends, and requires explicit user recovery',async()=>{
    let sends=0;const f=fixture({send:async()=>{sends++;throw Error('transport after possible commit');}});await f.start();f.client.draft('Keep this draft');await f.client.send();await flush();
    assert.equal(f.client.snapshot().uncertain,true);assert.equal(f.client.snapshot().draft,'Keep this draft');await f.client.refresh();await f.client.send();assert.equal(sends,1);
    f.client.acknowledgeUncertain();await f.client.send();assert.equal(sends,2);f.client.dispose();
});
test('list-only mobile Adviser view never requests hidden conversation history; navigation excludes Admin/Panel',async()=>{
    const f=fixture();f.client.setActivity(true,false,true);await flush();assert.deepEqual(f.calls.map(c=>c[0]),['list']);f.client.dispose();
    for(const role of [2,3])assert.equal(dashboardLinks(role).filter(l=>l.label==='Messages').length,1);
    for(const role of [1,4])assert.equal(dashboardLinks(role).filter(l=>l.label==='Messages').length,0);
});

function unreadFixture(overrides={}) {
    let summary={groups:[{groupId:1,unreadCount:3},{groupId:2,unreadCount:2}],totalUnread:5};
    const f=fixture({unread:async()=>{f.calls.push(['unread']);return{success:true,data:structuredClone(summary)};},
        acknowledge:async input=>{f.calls.push(['ack',input]);summary.groups=summary.groups.map(g=>g.groupId===input.groupId?{...g,unreadCount:0}:g);summary.totalUnread=summary.groups.reduce((s,g)=>s+g.unreadCount,0);return{success:true,data:{groupId:input.groupId,lastReadMessageId:input.messageId}};},...overrides});
    return Object.assign(f,{setSummary:value=>{summary=value;}});
}
test('unread has one idle/active schedule; hidden pauses, resume refreshes and logout purges',async()=>{
    const f=unreadFixture();f.client.setActivity(false,false,true);await flush();assert.deepEqual(f.calls.map(c=>c[0]),['unread']);assert.equal(f.timers.size,1);
    assert.equal(f.client.snapshot().unread.totalUnread,5);f.client.setActivity(true,true,true);await flush();assert.equal(f.timers.size,1);assert(f.calls.some(c=>c[0]==='recent'));
    const n=f.calls.length;f.client.setActivity(false,false,false);await f.client.refresh();assert.equal(f.calls.length,n);assert.equal(f.timers.size,0);
    f.client.setActivity(false,false,true);await flush();assert.equal(f.calls.at(-1)[0],'unread');assert.equal(f.timers.size,1);f.client.dispose();assert.equal(f.client.snapshot().unread,null);assert.equal(f.timers.size,0);
});
test('only an explicitly displayed retrieved boundary acknowledges; sends/failures/hidden views do not',async()=>{
    const f=unreadFixture();await f.start();assert.equal(f.calls.filter(c=>c[0]==='ack').length,0);assert.equal(f.client.snapshot().ackBoundary,10);
    await f.client.acknowledgeDisplayed(2,10);await f.client.acknowledgeDisplayed(1,20);assert.equal(f.calls.filter(c=>c[0]==='ack').length,0);
    f.client.draft('Outgoing');await f.client.send();await flush();await f.client.acknowledgeDisplayed(1,20);assert.equal(f.calls.filter(c=>c[0]==='ack').length,0);
    f.client.setActivity(true,false,true);await flush();await f.client.acknowledgeDisplayed(1,10);assert.equal(f.calls.filter(c=>c[0]==='ack').length,0);
    f.client.setActivity(true,true,true);await flush();await f.client.acknowledgeDisplayed(1,10);await f.client.acknowledgeDisplayed(1,10);assert.equal(f.calls.filter(c=>c[0]==='ack').length,1);
    assert.equal(f.client.snapshot().unread.totalUnread,2);assert.equal(f.client.snapshot().unread.groups[1].unreadCount,2);f.client.dispose();
    const failed=unreadFixture({recent:async()=>({success:false,kind:'unavailable',message:'Synthetic failure'})});await failed.start();await failed.client.acknowledgeDisplayed(1,10);assert.equal(failed.calls.filter(c=>c[0]==='ack').length,0);failed.client.dispose();
});
test('continuation pages withhold acknowledgment until safely drained',async()=>{
    let finish;let page=0;const f=unreadFixture({updates:async()=>++page===1?{success:true,data:{conversation:group(1),messages:[message(11)],hasMore:true,cursor:{groupId:1,afterId:11}}}:new Promise(r=>{finish=()=>r({success:true,data:{conversation:group(1),messages:[message(12)],hasMore:false,cursor:{groupId:1,afterId:12}}});})});
    await f.start();const pending=f.client.refresh();await flush();assert.equal(f.client.snapshot().ackBoundary,null);await f.client.acknowledgeDisplayed(1,11);assert.equal(f.calls.filter(c=>c[0]==='ack').length,0);
    finish();await pending;assert.equal(f.client.snapshot().ackBoundary,12);await f.client.acknowledgeDisplayed(1,12);assert.equal(f.calls.filter(c=>c[0]==='ack').length,1);f.client.dispose();
});
test('older summary cannot restore counts after ack; post-boundary arrivals remain server authoritative',async()=>{
    const f=unreadFixture();await f.start();let resolveOld;const original=f.actions.unread;let first=true;
    f.actions.unread=()=>first?(first=false,new Promise(r=>{resolveOld=()=>r({success:true,data:{groups:[{groupId:1,unreadCount:3},{groupId:2,unreadCount:2}],totalUnread:5}});})):original({});
    const refresh=f.client.refresh();await flush();const ack=f.client.acknowledgeDisplayed(1,10);await flush();
    f.setSummary({groups:[{groupId:1,unreadCount:1},{groupId:2,unreadCount:2}],totalUnread:3});resolveOld();await Promise.all([refresh,ack]);await flush();
    assert.equal(f.client.snapshot().unread.totalUnread,3);assert.equal(f.client.snapshot().unread.groups[0].unreadCount,1);f.client.dispose();
});
test('transient summary/ack failures retain counts and allow bounded retry',async()=>{
    const f=unreadFixture();await f.start();f.actions.unread=async()=>{throw Error('Synthetic transport');};await f.client.refresh();assert.equal(f.client.snapshot().unread.totalUnread,5);
    f.actions.acknowledge=async()=>({success:false,kind:'unavailable',message:'Synthetic failure'});await f.client.acknowledgeDisplayed(1,10);assert.equal(f.client.snapshot().unread.totalUnread,5);assert.equal(f.client.snapshot().conversation.groupId,1);f.client.dispose();
});
test('authoritative group removal purges private selected state and cannot be revived by a stale response',async()=>{
    const f=unreadFixture();await f.start();f.client.draft('Private draft');f.setSummary({groups:[{groupId:2,unreadCount:2}],totalUnread:2});await f.client.refresh();
    assert.equal(f.client.snapshot().selected,null);assert.equal(f.client.snapshot().messages.length,0);assert.equal(f.client.snapshot().draft,'');assert.equal(f.client.snapshot().unread.totalUnread,2);f.client.dispose();
    let finish;const pending=unreadFixture({unread:()=>new Promise(r=>{finish=()=>r({success:true,data:{groups:[{groupId:1,unreadCount:8}],totalUnread:8}});})});pending.client.setActivity(false,false,true);await flush();pending.client.dispose();finish();await flush();assert.equal(pending.client.snapshot().unread,null);assert.equal(pending.timers.size,0);
});
test('summary authorization denial halts polling and session expiry rejects in-flight counts',async()=>{
    const f=unreadFixture({unread:async()=>({success:false,kind:'denied',message:'Denied'})});f.client.setActivity(false,false,true);await flush();assert.equal(f.client.snapshot().phase,'denied');assert.equal(f.timers.size,0);f.client.dispose();
    let finish;const expired=unreadFixture({unread:()=>new Promise(r=>{finish=()=>r({success:true,data:{groups:[],totalUnread:0}});})});expired.client.setActivity(false,false,true);await flush();expired.advance(10000000);finish();await flush();assert.equal(expired.client.snapshot().unread,null);assert.equal(expired.timers.size,0);expired.client.dispose();
});
test('stale list responses cannot restore a nonselected group after authoritative unread revocation',async()=>{
    const f=unreadFixture({list:async()=>({success:true,data:{conversations:[1,2].map(id=>({...group(id),latestMessage:null})),nextOffset:30}})});await f.start();
    let finishSummary,finishList;
    f.actions.unread=()=>new Promise(r=>{finishSummary=()=>r({success:true,data:{groups:[{groupId:1,unreadCount:3}],totalUnread:3}});});
    f.actions.list=()=>new Promise(r=>{finishList=()=>r({success:true,data:{conversations:[{...group(2),latestMessage:null}],nextOffset:null}});});
    const refresh=f.client.refresh();await flush();const list=f.client.moreConversations();await flush();finishSummary();await refresh;finishList();await list;
    assert.equal(f.client.snapshot().selected,1);assert.equal(f.client.snapshot().conversations.some(g=>g.groupId===2),false);assert.equal(f.client.snapshot().unread.totalUnread,3);f.client.dispose();
});
test('acknowledgment completing after a group switch reconciles counts without changing the selected conversation',async()=>{
    let finish;const f=unreadFixture({acknowledge:input=>new Promise(r=>{finish=()=>r({success:true,data:{groupId:input.groupId,lastReadMessageId:input.messageId}});})});await f.start();
    const ack=f.client.acknowledgeDisplayed(1,10);await flush();f.client.select(2);await flush();f.setSummary({groups:[{groupId:1,unreadCount:0},{groupId:2,unreadCount:2}],totalUnread:2});finish();await ack;
    assert.equal(f.client.snapshot().selected,2);assert.equal(f.client.snapshot().conversation.groupId,2);assert.equal(f.client.snapshot().unread.totalUnread,2);f.client.dispose();
});
test('a fresh authorized conversation list can discover new access before its next unread summary',async()=>{
    const f=unreadFixture({list:async()=>({success:true,data:{conversations:[{...group(1),latestMessage:null}],nextOffset:null}})});
    f.setSummary({groups:[{groupId:1,unreadCount:0}],totalUnread:0});await f.start();
    f.actions.list=async()=>({success:true,data:{conversations:[1,2].map(id=>({...group(id),latestMessage:null})),nextOffset:null}});
    f.setSummary({groups:[{groupId:1,unreadCount:0},{groupId:2,unreadCount:2}],totalUnread:2});f.advance(31000);await f.client.refresh();
    assert.equal(f.client.snapshot().conversations.length,2);assert.equal(f.client.snapshot().unread.totalUnread,2);f.client.dispose();
});
