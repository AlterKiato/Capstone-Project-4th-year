/* eslint-disable @typescript-eslint/no-require-imports */
// Actual services/repositories, existing guarded R2 cluster, new disposable DB only.
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const { randomUUID, createHash } = require('node:crypto'), { AsyncLocalStorage } = require('node:async_hooks');
const Module = require('node:module'), postgres = require('postgres');
const { drizzle } = require('drizzle-orm/postgres-js'), { migrate } = require('drizzle-orm/postgres-js/migrator');
const { sql: query } = require('drizzle-orm');
const target = { host: '127.0.0.1', port: 55439, username: 'r2_disposable', database: 'postgres', max: 1, onnotice() {},
    connection: { application_name: 'wp2b2_disposable_tests', statement_timeout: 10000, lock_timeout: 5000 } };
async function verify(sql) {
    const [i] = await sql`select current_user as actor,host(inet_server_addr()) as address,inet_server_port() as port,current_setting('data_directory') as directory,current_setting('listen_addresses') as listen`;
    assert.equal(i.actor, 'r2_disposable'); assert.equal(i.address, '127.0.0.1'); assert.equal(i.port, 55439); assert.equal(i.listen, '127.0.0.1');
    assert.equal(path.resolve(i.directory).toLowerCase(), path.resolve('test-results/r2/pgdata').toLowerCase());
}
function deferred() { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; }
async function main() {
    const root = postgres(target), identity = new AsyncLocalStorage(), checks = [], name = 'wp2b2_' + randomUUID().replaceAll('-', '');
    let sql, runtime, original;
    const check = async (label, work) => { await work(); checks.push(label); console.log('PASS ' + label); };
    try {
        await verify(root); await root`create database ${root(name)}`;
        sql = postgres({ ...target, database: name }); await verify(sql);
        assert.equal((await sql`select current_database() as name`)[0].name, name);
        assert.equal((await sql`select count(*)::int as n from pg_tables where schemaname='public'`)[0].n, 0);
        require('../scripts/migrate-local-message-read-states.cjs').pending();
        await migrate(drizzle(sql), { migrationsFolder: 'db/migrations' });
        assert.equal((await sql`select count(*)::int as n from drizzle.__drizzle_migrations`)[0].n, 27);
        await sql`insert into role(id,name) values(1,'Admin'),(2,'Adviser'),(3,'Student'),(4,'Panel')`;
        for (const role of [1,2,3,2,3,3,3,4,2,3,3,3,3,2,3]) await sql`insert into users(first_name,last_name,email,password,role_id,is_active)
            values('Synthetic','Disposable',${randomUUID()+'@example.invalid'},'not-a-login-hash',${role},true)`;
        await sql`update users set is_active=false where id=12`;
        await sql`update users set email_verification_required=true,email_verified_at=null where id=13`;
        await sql`update main_adviser_designation set main_adviser_id=2,updated_by=1,revision=revision+1 where id=1`;
        for (const mode of ['leader_managed','legacy','leader_managed','leader_managed','legacy','leader_managed'])
            await sql`insert into research_groups(group_name,strand,section,school_year,adviser_id,permission_mode)
                values('Synthetic conversation','STEM','A','2026',9,${mode})`;
        for (const [group,user] of [[1,3],[1,5],[1,6],[1,12],[1,13],[2,10],[3,11],[5,15],[6,7]])
            await sql`insert into group_members(group_id,user_id) values(${group},${user})`;
        await sql`update research_groups set leader_member_id=1 where id=1`;
        await sql`update research_groups set status='archived' where id=5`;
        await sql`update group_members set can_send_messages=true where id in (2,7)`;
        for (const group of [1,1,2]) await sql`insert into research_papers(group_id,title,abstract) values(${group},'Synthetic','Fictional')`;
        for (const paper of [1,2,3]) await sql`insert into submissions(paper_id,submitted_by,version,file_url) values(${paper},3,'v1','synthetic-not-storage')`;
        for (const submission of [1,2]) await sql`insert into co_adviser_review_assignments(submission_id,co_adviser_id,assigned_by) values(${submission},4,2)`;
        runtime = postgres({ ...target, database: name, max: 6 }); await verify(runtime);
        const realDb = drizzle(runtime), db = Object.create(realDb);
        db.transaction = (work, config) => realDb.transaction(async tx => {
            const pause = identity.getStore()?.pause;
            if (pause) { await tx.execute(query`select now()`); pause.ready.resolve(); await pause.release.promise; }
            return work(tx);
        }, config);
        original = Module._load;
        Module._load = function(id, ...args) {
            if (id === 'server-only') return {};
            if (id === '@/lib/db') return { db };
            if (id === '@/lib/auth/session') return { getSession: async () => identity.getStore() ?? null };
            return original.call(this, id, ...args);
        };
        const service = require('../lib/services/group-message.service.ts'), repository = require('../lib/repositories/group-message.repository.ts');
        const leadership = require('../lib/services/group-leadership.service.ts');
        const { withGroupLeadershipScope } = require('../lib/repositories/group-leadership.repository.ts');
        const { withMainDelegationScope } = require('../lib/repositories/co-adviser.repository.ts');
        const { replaceMainAdviserDesignation } = require('../lib/repositories/research-supervision.repository.ts');
        const { consumeAuthBuckets } = require('../lib/repositories/auth-rate-limit.repository.ts');
        const as = (userId, roleId, work, pause) => identity.run({ userId, roleId, email: 'synthetic@example.invalid', pause }, work);
        const details = (id, role, groupId=1) => as(id,role,()=>service.getMessageConversation({groupId}));
        const send = (id, role, content='Private synthetic B2 text', groupId=1, pause) => as(id,role,()=>service.sendGroupMessage({groupId,requestId:randomUUID(),content}),pause);
        const recent = (id=2,role=2,groupId=1,limit=30) => as(id,role,()=>service.getRecentGroupMessages({groupId,limit}));
        const updates = (cursor,limit=30) => as(2,2,()=>service.getGroupMessageUpdates({groupId:cursor.groupId,cursor,limit}));
        const blocked = async () => {
            for (let n=0;n<75;n++) { if ((await sql`select count(*)::int as n from pg_stat_activity where datname=${name} and cardinality(pg_blocking_pids(pid))>0`)[0].n) return;
                await new Promise(r=>setTimeout(r,20)); }
            assert.fail('Expected a real PostgreSQL lock wait');
        };

        await check('current Main, assigned Co, leader and delegate read/send; ordinary member reads only', async () => {
            for (const [id,role] of [[2,2],[4,2],[3,3],[5,3]]) {
                const view=await details(id,role); assert.equal(view.success,true); assert.equal(view.data.canSend,true);
                const result=await send(id,role); assert.equal(result.success,true,JSON.stringify(result)); assert.equal(result.data.senderId,id); assert.equal(result.data.groupId,1);
                assert.match(result.data.createdAt,/\.\d{6}Z$/); assert.deepEqual(Object.keys(result.data).sort(),['content','createdAt','groupId','id','senderId','senderName']);
            }
            assert.equal((await details(6,3)).data.canSend,false); assert.equal((await send(6,3)).kind,'denied');
            assert.equal((await sql`select count(*)::int as n from group_messages`)[0].n,4);
        });
        await check('Legacy/vacancy read-only; inactive/pending, unrelated, historical Adviser, Admin/Panel denied', async () => {
            for (const [id,group] of [[10,2],[11,3]]) { const result=await details(id,3,group); assert.equal(result.success,true); assert.equal(result.data.canSend,false); assert.equal((await send(id,3,'No',group)).kind,'denied'); }
            for (const [id,role] of [[1,1],[8,4],[9,2],[7,3],[12,3],[13,3]]) {
                assert.equal((await details(id,role)).kind,'denied'); assert.equal((await recent(id,role)).kind,'denied'); assert.equal((await send(id,role)).kind,'denied');
                const listing=await as(id,role,()=>service.listMessageConversations({}));
                if (listing.success) assert.ok(!listing.data.conversations.some(row=>row.groupId===1));
            }
            assert.equal((await details(2,2,5)).kind,'denied');
            assert.equal((await as(3,2,()=>service.getMessageConversation({groupId:1}))).kind,'denied');
        });
        await check('bounded conversation listing deduplicates assignments, includes no-message groups, and scopes previews', async () => {
            const co=await as(4,2,()=>service.listMessageConversations({})); assert.equal(co.success,true); assert.deepEqual(co.data.conversations.map(r=>r.groupId),[1]);
            const student=await as(6,3,()=>service.listMessageConversations({})); assert.deepEqual(student.data.conversations.map(r=>r.groupId),[1]);
            const main=await as(2,2,()=>service.listMessageConversations({limit:2})); assert.equal(main.success,true); assert.equal(main.data.conversations[0].groupId,1); assert.equal(main.data.nextOffset,2);
            const rest=await as(2,2,()=>service.listMessageConversations({limit:50})); assert.equal(rest.data.conversations.length,5); assert.equal(rest.data.conversations.find(r=>r.groupId===4).latestMessage,null);
            const encoded=JSON.stringify(rest); for (const field of ['email','password','emailVerified','delegations']) assert.ok(!encoded.includes(field));
            assert.equal((await as(7,3,()=>service.listMessageConversations({}))).data.conversations[0].latestMessage,null);
        });
        await check('Unicode content, blank/oversize/identity validation and escaped-text contract preserve exact storage', async () => {
            const text='  😀\n<script>text only</script>  '; const result=await send(3,3,text); assert.equal(result.success,true);
            assert.equal((await sql`select content from group_messages where id=${result.data.id}`)[0].content,text);
            assert.equal((await send(3,3,'😀'.repeat(2000))).success,true);
            for (const text of [' \n\t','a'.repeat(2001),'😀'.repeat(2001),'\u0000']) assert.equal((await send(3,3,text)).kind,'invalid');
            assert.equal((await as(3,3,()=>service.sendGroupMessage({groupId:1,requestId:randomUUID(),content:'No',senderId:2}))).kind,'invalid');
        });
        await check('microsecond and identical-timestamp history pages have no gaps/duplicates; cursor is group-bound', async () => {
            for(let n=0;n<67;n++) await sql`insert into group_messages(group_id,sender_id,content,created_at) values(4,2,${'Synthetic history '+n},${n<40?'2026-11-24T00:00:00.123456Z':'2026-11-24T00:00:00.123457Z'})`;
            const expected=(await sql`select id from group_messages where group_id=4 order by created_at,id`).map(r=>r.id);
            let page=(await recent(2,2,4)).data, seen=[...page.messages.map(r=>r.id)]; assert.equal(page.messages.length,30);
            assert.match(page.olderCursor.createdAt,/123456Z$/);
            while(page.hasOlder) { const result=await as(2,2,()=>service.getOlderGroupMessages({groupId:4,before:page.olderCursor})); assert.equal(result.success,true); page=result.data; seen=[...page.messages.map(r=>r.id),...seen]; }
            assert.deepEqual(seen,expected); assert.equal(new Set(seen).size,67);
            assert.equal((await as(2,2,()=>service.getOlderGroupMessages({groupId:1,before:{groupId:4,id:1,createdAt:'2026-11-24T00:00:00.123456Z'}}))).kind,'invalid');
        });
        await check('late transaction commits with an older timestamp but a higher serialized ID and is reconciled', async () => {
            const initial=(await recent()).data, pause={ready:deferred(),release:deferred()};
            const earlier=send(3,3,'Earlier transaction, later commit',1,pause); await pause.ready.promise;
            let later;
            try { later=await send(2,2,'Later transaction, earlier commit'); assert.equal(later.success,true);
                const poll=await updates(initial.updatesCursor); assert.equal(poll.success,true); assert.ok(poll.data.messages.some(r=>r.id===later.data.id));
                initial.updatesCursor=poll.data.cursor;
            } finally { pause.release.resolve(); }
            const delayed=await earlier; assert.equal(delayed.success,true,JSON.stringify(delayed)); assert.ok(delayed.data.createdAt<later.data.createdAt); assert.ok(delayed.data.id>later.data.id);
            const next=await updates(initial.updatesCursor); assert.ok(next.data.messages.some(r=>r.id===delayed.data.id));
            const sorted=[...next.data.messages,later.data].sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a.id-b.id); assert.equal(sorted[0].id,delayed.data.id);
        });
        await check('uncommitted writer blocks poll watermark; bursts drain multiple bounded ID pages', async () => {
            const initial=(await recent()).data, ready=deferred(),release=deferred();
            const pending=repository.persistGroupMessage({userId:3,roleId:3},1,'Held before insert',async()=>{ready.resolve();await release.promise;return true;});
            await ready.promise; const polling=updates(initial.updatesCursor);
            try { await blocked(); } finally { release.resolve(); }
            const saved=await pending, polled=await polling; assert.equal(saved.kind,'saved'); assert.ok(polled.data.messages.some(r=>r.id===saved.message.id));
            const start=polled.data.cursor;
            for(let n=0;n<7;n++) assert.equal((await send(2,2,'Burst '+n)).success,true);
            let cursor=start, ids=[], more=true;
            while(more){const result=await updates(cursor,2); assert.equal(result.success,true); ids.push(...result.data.messages.map(r=>r.id)); cursor=result.data.cursor;more=result.data.hasMore;}
            assert.equal(ids.length,7);assert.equal(new Set(ids).size,7);
            assert.equal((await updates(cursor)).data.messages.length,0);
        });
        await check('committed delegation revocation wins over blocked send; active send commits before later revocation', async () => {
            const ready=deferred(),release=deferred();
            const revoke=withGroupLeadershipScope(2,1,async scope=>{await scope.permission(2,'can_send_messages',false);ready.resolve();await release.promise;}); await ready.promise;
            const sending=send(5,3,'Must be denied'); try{await blocked();}finally{release.resolve();} await revoke; assert.equal((await sending).kind,'denied');
            assert.equal((await as(2,2,()=>leadership.delegateGroupPermission({groupId:1,memberId:2,permission:'can_send_messages',granted:true}))).success,true);
            const entered=deferred(),finish=deferred();
            const saving=repository.persistGroupMessage({userId:5,roleId:3},1,'Authorized before revocation',async()=>{entered.resolve();await finish.promise;return true;});await entered.promise;
            const later=as(2,2,()=>leadership.delegateGroupPermission({groupId:1,memberId:2,permission:'can_send_messages',granted:false}));
            try{await blocked();}finally{finish.resolve();}assert.equal((await saving).kind,'saved');assert.equal((await later).success,true);assert.equal((await send(5,3)).kind,'denied');
        });
        await check('leadership replacement/vacancy reuse existing grants without changing task/PDF flags', async () => {
            assert.equal((await as(2,2,()=>leadership.appointGroupLeader({groupId:1,memberId:3}))).success,true);
            assert.equal((await details(3,3)).data.canSend,false);assert.equal((await details(6,3)).data.canSend,true);
            assert.equal((await as(2,2,()=>leadership.revokeGroupLeader({groupId:1}))).success,true);
            assert.equal((await details(6,3)).data.canSend,false); assert.equal((await recent(3,3)).success,true);
            assert.equal((await as(2,2,()=>leadership.appointGroupLeader({groupId:1,memberId:1}))).success,true);
            const [flags]=await sql`select can_manage_tasks,can_submit_pdfs from group_members where id=2`;assert.equal(flags.can_manage_tasks,false);assert.equal(flags.can_submit_pdfs,false);
        });
        await check('Co assignment cancellation serializes with sending and final assignment loss revokes history', async () => {
            const ready=deferred(),release=deferred();
            const saving=repository.persistGroupMessage({userId:4,roleId:2},1,'Co before cancellation',async()=>{ready.resolve();await release.promise;return true;});await ready.promise;
            const cancel=withMainDelegationScope(2,1,[],scope=>scope.cancel(1));try{await blocked();}finally{release.resolve();}
            assert.equal((await saving).kind,'saved');await cancel;assert.equal((await details(4,2)).success,true);
            await withMainDelegationScope(2,2,[],scope=>scope.cancel(2));assert.equal((await details(4,2)).kind,'denied');assert.equal((await send(4,2)).kind,'denied');assert.equal((await recent(4,2)).kind,'denied');
            assert.equal((await recent()).success,true);
        });
        await check('member removal and Main reassignment revoke access while retaining existing message history', async () => {
            const members=require('../lib/services/group-member.services.ts');
            const count=(await sql`select count(*)::int as n from group_messages`)[0].n;
            assert.equal((await as(2,2,()=>members.removeGroupMember(1,3))).success,true);
            assert.equal((await details(3,3)).kind,'denied');assert.equal((await recent(3,3)).kind,'denied');assert.equal((await send(3,3)).kind,'denied');
            const revision=(await sql`select revision from main_adviser_designation`)[0].revision;
            assert.equal((await replaceMainAdviserDesignation(1,14,revision)).kind,'updated');
            assert.equal((await details(2,2)).kind,'denied');assert.equal((await details(14,2)).data.canSend,true);
            assert.equal((await recent(14,2)).success,true);assert.equal((await sql`select count(*)::int as n from group_messages`)[0].n,count);
            assert.equal((await replaceMainAdviserDesignation(1,2,revision+1)).kind,'updated');
        });
        await check('database sender bucket enforces concurrent requests across groups without new infrastructure', async () => {
            const keyDigest=createHash('sha256').update('thesishs-group-message-send-v1:2').digest('hex');
            // Synthetic bucket close to its limit; never touch application data.
            await sql`insert into auth_rate_limit_buckets(key_digest,window_start,expires_at,hit_count)
                values(${keyDigest},to_timestamp(floor(extract(epoch from clock_timestamp())/900)*900),to_timestamp(floor(extract(epoch from clock_timestamp())/900)*900)+interval '75 minutes',119)
                on conflict(key_digest,window_start) do update set hit_count=119`;
            const results=await Promise.all([1,4].map(group=>repository.persistGroupMessage({userId:2,roleId:2},group,'Rate concurrency',()=>consumeAuthBuckets({keyDigest,limit:120},[]))));
            assert.equal(results.filter(r=>r?.kind==='saved').length,1);assert.equal(results.filter(r=>r?.kind==='limited').length,1);
            assert.equal((await send(2,2,'Over limit')).kind,'limited');
        });
        await check('private message content is absent from Admin audit records; history remains immutable through API', async () => {
            assert.equal((await sql`select count(*)::int as n from activity_logs where description like '%Private synthetic B2 text%'`)[0].n,0);
            for(const operation of ['editGroupMessage','deleteGroupMessage']) assert.equal(service[operation],undefined);
            const result=await recent(6,3);assert.equal(result.success,true);assert.ok(result.data.messages.some(row=>row.senderId===3));
        });
        fs.writeFileSync('test-results/r2/wp2b2-result.json',JSON.stringify({result:'PASS',database:name,port:55439,disposable:true,realPostgres:true,checks},null,2));
        console.log('PASS '+checks.length+' real PostgreSQL scenarios; disposable database '+name);
    }finally{if(original)Module._load=original;await runtime?.end({timeout:2});await sql?.end({timeout:2});await root.end({timeout:2});}
}
main().catch(error=>{console.error(JSON.stringify({result:'FAIL',code:error.code||error.name,message:error.message?.slice(0,500)}));process.exitCode=1;});
