/* eslint-disable @typescript-eslint/no-require-imports */
// Actual services/repositories, existing guarded R2 cluster, new disposable DB only.
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const { randomUUID } = require('node:crypto'), { AsyncLocalStorage } = require('node:async_hooks');
const Module = require('node:module'), postgres = require('postgres');
const { drizzle } = require('drizzle-orm/postgres-js'), { migrate } = require('drizzle-orm/postgres-js/migrator');
const { sql: query } = require('drizzle-orm');
const target = { host: '127.0.0.1', port: 55439, username: 'r2_disposable', database: 'postgres', max: 1, onnotice() {},
    connection: { application_name: 'wp2b32a_disposable_tests', statement_timeout: 10000, lock_timeout: 5000 } };
async function verify(sql) {
    const [i] = await sql`select current_user as actor,host(inet_server_addr()) as address,inet_server_port() as port,current_setting('data_directory') as directory,current_setting('listen_addresses') as listen`;
    assert.equal(i.actor, 'r2_disposable'); assert.equal(i.address, '127.0.0.1'); assert.equal(i.port, 55439); assert.equal(i.listen, '127.0.0.1');
    assert.equal(path.resolve(i.directory).toLowerCase(), path.resolve('test-results/r2/pgdata').toLowerCase());
}
function deferred() { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; }
async function main() {
    const root = postgres(target), identity = new AsyncLocalStorage(), checks = [], name = 'wp2b32a_' + randomUUID().replaceAll('-', '');
    let sql, runtime, original;
    const check = async (label, work) => { await work(); checks.push(label); console.log('PASS ' + label); };
    try {
        await verify(root); await root`create database ${root(name)}`;
        sql = postgres({ ...target, database: name }); await verify(sql);
        assert.equal((await sql`select current_database() as name`)[0].name, name);
        assert.equal((await sql`select count(*)::int as n from pg_tables where schemaname='public'`)[0].n, 0);
        require('../scripts/migrate-local-message-read-states.cjs').pending();
        await new (require('drizzle-orm/pg-core').PgDialect)().migrate(require('../scripts/migrate-local-message-read-states.cjs').pending().slice(0,26),drizzle(sql)._.session,{migrationsFolder:'db/migrations'});
        assert.equal((await sql`select count(*)::int as n from drizzle.__drizzle_migrations`)[0].n, 26);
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
        await sql`insert into group_messages(group_id,sender_id,content) values(1,2,'Historical synthetic'),(1,3,'Historical own'),(2,2,'Historical legacy')`;
        await migrate(drizzle(sql),{migrationsFolder:'db/migrations'});
        assert.equal((await sql`select count(*)::int as n from drizzle.__drizzle_migrations`)[0].n,27);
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
        const service = require('../lib/services/group-message.service.ts');
        const leadership = require('../lib/services/group-leadership.service.ts');
        const { replaceMainAdviserDesignation } = require('../lib/repositories/research-supervision.repository.ts');
        const as = (userId, roleId, work, pause) => identity.run({ userId, roleId, email: 'synthetic@example.invalid', pause }, work);
        const send = (id, role, content='Private synthetic B2 text', groupId=1, pause) => as(id,role,()=>service.sendGroupMessage({groupId,requestId:randomUUID(),content}),pause);
        const recent = (id=2,role=2,groupId=1,limit=30) => as(id,role,()=>service.getRecentGroupMessages({groupId,limit}));
        const blocked = async () => {
            for (let n=0;n<75;n++) { if ((await sql`select count(*)::int as n from pg_stat_activity where datname=${name} and cardinality(pg_blocking_pids(pid))>0`)[0].n) return;
                await new Promise(r=>setTimeout(r,20)); }
            assert.fail('Expected a real PostgreSQL lock wait');
        };

        const unread=(id=6,role=3)=>as(id,role,()=>service.getGroupMessageUnreadSummary({}));
        const ack=(id,messageId,groupId=1,role=3)=>as(id,role,()=>service.acknowledgeGroupMessageRead({groupId,messageId}));
        const count=async(id=6,groupId=1,role=3)=>{const r=await unread(id,role);assert.equal(r.success,true);return r.data.groups.find(g=>g.groupId===groupId)?.unreadCount;};
        const memberService=require('../lib/services/group-member.services.ts');
        const co=require('../lib/repositories/co-adviser.repository.ts');
        const {updateManagedUserForAdmin}=require('../lib/repositories/user.repository.ts');
        const {updateResearchGroupStatusForAdmin}=require('../lib/repositories/research-group.repository.ts');
        let incoming,own,newer,other;
        await check('fixed rollout acknowledges prior history, deduplicates Co paths and supports empty groups',async()=>{
            for(const [id,role] of [[2,2],[4,2],[3,3],[6,3],[10,3],[7,3]])assert.equal((await unread(id,role)).data.totalUnread,0);
            assert.equal((await sql`select count(*)::int as n from group_message_read_states where user_id=4 and group_id=1`)[0].n,1);
            assert.equal((await sql`select last_read_message_id as id from group_message_read_states where user_id=2 and group_id=4`)[0].id,null);
            await require('../scripts/migrate-local-message-read-states.cjs').verifyBaseline(sql);
        });
        await check('incoming counts exclude own sends and ordinary/Legacy/vacant members can read',async()=>{
            incoming=(await send(2,2,'Incoming')).data;own=(await send(3,3,'Own leader message')).data;
            assert.equal(await count(6),2);assert.equal(await count(3),1);assert.equal(await count(2,1,2),1);assert.equal((await send(6,3)).kind,'denied');
            other=(await send(2,2,'Other group',2)).data;assert.equal(await count(10,2),1);
            await send(2,2,'Vacant group',6);assert.equal(await count(7,6),1);
        });
        await check('strict recipient identity, unauthorized roles and invalid/cross-group/future positions fail safely',async()=>{
            for(const [id,role] of [[1,1],[8,4],[9,2],[11,3],[12,3],[13,3]]){
                if(id===11){assert.equal((await ack(id,incoming.id)).kind,'denied');continue;}
                const r=await unread(id,role);assert(!r.success||r.data.groups.every(g=>g.groupId!==1));
            }
            for(const messageId of [2147483647,other.id])assert.equal((await ack(6,messageId)).kind,'invalid');
            for(const input of [{groupId:1,messageId:-1},{groupId:1,messageId:incoming.id,userId:3}])assert.equal((await as(6,3,()=>service.acknowledgeGroupMessageRead(input))).kind,'invalid');
            assert.equal((await as(6,3,()=>service.getGroupMessageUnreadSummary({userId:3}))).kind,'invalid');
        });
        await check('acknowledgment is group-scoped and only the submitted position advances',async()=>{
            assert.equal((await ack(6,incoming.id)).success,true);assert.equal(await count(6),1);assert.equal(await count(10,2),1);
            newer=(await send(2,2,'Arrived after visible boundary')).data;
            assert.equal((await ack(6,own.id)).data.lastReadMessageId,own.id);assert.equal(await count(6),1);
            // Fetching summaries and ordinary history never acknowledges.
            await recent(6,3);await unread(6);assert.equal(await count(6),1);
        });
        await check('concurrent/out-of-order sessions are monotonic and independently durable',async()=>{
            const results=await Promise.all([newer.id,incoming.id,own.id,newer.id,0].map(id=>ack(6,id)));assert(results.every(r=>r.success));assert.equal(await count(6),0);
            const separate=postgres({...target,database:name});try{const [r]=await separate`select last_read_message_id as id from group_message_read_states where user_id=6 and group_id=1`;assert.equal(r.id,newer.id);}finally{await separate.end();}
        });
        await check('new membership baseline is established at authorization, not the first summary',async()=>{
            assert.equal((await as(2,2,()=>memberService.addGroupMember(1,15))).success,true);
            await send(2,2,'After membership begins');assert.equal(await count(15),1);
            assert.equal((await as(2,2,()=>memberService.removeGroupMember(1,15))).success,true);
            assert.equal(await count(15),undefined);assert.equal((await ack(15,newer.id)).kind,'denied');
            await send(2,2,'During absence');assert.equal((await as(2,2,()=>memberService.addGroupMember(1,15))).success,true);
            await send(2,2,'After rejoin');assert.equal(await count(15),1);
        });
        await check('overlapping Co assignments preserve state; last removal and re-assignment reset at grant',async()=>{
            const before=await count(4,1,2);assert(before>0);
            await co.withMainDelegationScope(2,1,[4],scope=>scope.cancel(scope.assignments.find(a=>a.coAdviserId===4&&a.state==='open').id));
            assert.equal(await count(4,1,2),before);
            await co.withMainDelegationScope(2,2,[4],scope=>scope.cancel(scope.assignments.find(a=>a.coAdviserId===4&&a.state==='open').id));
            assert.equal(await count(4,1,2),undefined);
            await send(2,2,'While Co absent');await co.withMainDelegationScope(2,1,[4],scope=>scope.create(4));
            await send(2,2,'After Co grant');assert.equal(await count(4,1,2),1);
        });
        await check('Co completion drops only the last eligible path, and official closure reconciles recipients',async()=>{
            const [row]=await sql`select id from co_adviser_review_assignments where co_adviser_id=4 and state='open'`;
            await co.withCoRecommendationScope(4,1,row.id,scope=>scope.complete('Synthetic recommendation'));
            assert.equal(await count(4,1,2),undefined);
            await co.withMainDelegationScope(2,1,[4],scope=>scope.create(4));
            await realDb.transaction(async tx=>{await require('../lib/repositories/research-supervision.repository.ts').lockCurrentMainAdviser(tx,2);await tx.execute(query`select id from submissions where id=1 for update`);await co.closeOpenDelegationsForDecision(tx,1,2);});
            assert.equal(await count(4,1,2),undefined);
        });
        await check('account activation and group archival reset only genuine access interruptions',async()=>{
            assert.equal((await updateManagedUserForAdmin(1,6,{isActive:false})).kind,'updated');assert.equal((await unread(6)).kind,'denied');
            await send(2,2,'During account inactivity');assert.equal((await updateManagedUserForAdmin(1,6,{isActive:true})).kind,'updated');
            await send(2,2,'After reactivation');assert.equal(await count(6),1);
            await updateResearchGroupStatusForAdmin(1,1,'archived');assert.equal(await count(6),undefined);
            await updateResearchGroupStatusForAdmin(1,1,'active');await send(2,2,'After unarchive');assert.equal(await count(6),1);
        });
        await check('Main replacement establishes new baselines and retains continuous Co reading authority',async()=>{
            await co.withMainDelegationScope(2,1,[4],scope=>scope.create(4));await send(2,2,'Before designation');const before=await count(4,1,2);
            let revision=(await sql`select revision from main_adviser_designation`)[0].revision;
            assert.equal((await replaceMainAdviserDesignation(1,4,revision)).kind,'updated');assert.equal(await count(4,1,2),before);
            assert.equal(await count(2,1,2),undefined);
            assert.equal((await replaceMainAdviserDesignation(1,2,revision+1)).kind,'updated');assert.equal(await count(2,1,2),0);
        });
        await check('leadership and send-delegation changes preserve independent read positions',async()=>{
            const before=await count(6);await as(2,2,()=>leadership.appointGroupLeader({groupId:1,memberId:2}));
            assert.equal((await as(2,2,()=>leadership.delegateGroupPermission({groupId:1,memberId:3,permission:"can_send_messages",granted:true}))).success,true);
            assert.equal(await count(6),before);
        });
        await check('composite FK rejects nonexistent/cross-group positions and metadata is disposable',async()=>{
            const op=require('../scripts/migrate-local-message-read-states.cjs');op.verifyNew(await require('../scripts/migrate-local-submission-evaluations.cjs').catalog(sql),'r2_disposable');
            await assert.rejects(sql`update group_message_read_states set last_read_message_id=${other.id} where user_id=6 and group_id=1`,e=>e.code==='23503');
            await assert.rejects(sql`update group_message_read_states set last_read_message_id=2147483647 where user_id=6 and group_id=1`,e=>e.code==='23503');
            await assert.rejects(sql`insert into group_message_read_states(user_id,group_id) values(6,1)`,e=>e.code==='23505');
            assert.equal((await sql`select count(*)::int as n from activity_logs where description like '%Arrived after visible boundary%'`)[0].n,0);
        });
        await check('new access serializes with concurrent sending and failed grants roll back baseline metadata',async()=>{
            assert.equal((await as(2,2,()=>memberService.removeGroupMember(3,11))).success,true);
            await send(2,2,'Before concurrent grant',4);
            const ready=deferred(),release=deferred();
            const grant=require('../lib/repositories/group-member.repository.ts').withMainGroupMemberScope(2,4,11,async scope=>{
                await scope.add();ready.resolve();await release.promise;
            });
            await ready.promise;const delivery=send(2,2,'After grant commits',4);try{await blocked();}finally{release.resolve();}
            await grant;const attempted=await delivery;assert.equal(attempted.kind,'denied'); // B2 rejects stale account hints after waiting for a new member.
            assert.equal((await send(2,2,'Fresh authorized send after grant',4)).success,true);assert.equal(await count(11,4),1);
            const before=(await sql`select count(*)::int as n from group_message_read_states`)[0].n;
            await assert.rejects(require('../lib/repositories/group-member.repository.ts').withMainGroupMemberScope(2,4,13,async scope=>{await scope.add();throw Error('Synthetic rollback');}));
            assert.equal((await sql`select count(*)::int as n from group_members where user_id=13 and group_id=4`)[0].n,0);
            assert.equal((await sql`select count(*)::int as n from group_message_read_states`)[0].n,before);
        });
        await check('newly created managed groups initialize their current Main reader immediately',async()=>{
            const group=await require('../lib/repositories/research-group.repository.ts').createResearchGroupForMainAdviser({groupName:'Synthetic new group',strand:'STEM',section:'A',schoolYear:'2026'},2);
            assert(group);const [state]=await sql`select last_read_message_id as id from group_message_read_states where user_id=2 and group_id=${group.id}`;
            assert(state);assert.equal(state.id,null);assert.equal((await as(2,2,()=>service.acknowledgeGroupMessageRead({groupId:group.id,messageId:0}))).data.lastReadMessageId,0);
        });
        fs.writeFileSync('test-results/r2/wp2b32a-result.json',JSON.stringify({result:'PASS',checks,disposable:true,realPostgres:true},null,2));
        console.log('PASS '+checks.length+' real PostgreSQL unread scenarios');
    }finally{if(original)Module._load=original;await runtime?.end({timeout:2});await sql?.end({timeout:2});await root.end({timeout:2});}
}
main().catch(error=>{console.error(JSON.stringify({result:'FAIL',code:error.code||error.name,message:error.message?.slice(0,500),at:error.stack?.split('\n').find(line=>line.includes(__filename))}));process.exitCode=1;});
