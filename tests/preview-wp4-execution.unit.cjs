/* eslint-disable @typescript-eslint/no-require-imports */
// Offline bounded executor/SQL contract tests; never connects, backs up or migrates a database.
const assert = require('node:assert/strict'), {test} = require('node:test');
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const source = require('../scripts/preview-migration-source.ts');
const op = require('../scripts/initialize-preview-database.ts');
const policy = require('../scripts/preview-wp4-execution.ts');
const wp4 = require('../scripts/preview-wp4.ts');
const cli = require('../scripts/migrate-preview-wp4.ts');
const ledger = n => source.wp4MigrationSource().migrations.slice(0,n).map((m,i)=>({id:i+1,hash:m.hash,created_at:String(m.folderMillis)}));
const state = n => ({empty:false,ledger:ledger(n),target:'a'.repeat(64),catalog:n===24?'before':'after',preservedData:'old-data',oldColumnAcl:'old-acl',source:source.WP4_SOURCE_DIGEST});
const approval = {execute:true,target:'a'.repeat(64),source:source.WP4_SOURCE_DIGEST};
const args = () => ['--execute','--profile',path.resolve('synthetic-profile.env'),'--confirm-target',approval.target,
    '--confirm-source',approval.source,'--confirm-data-api-disabled','yes','--confirm-quiet-window','yes',
    '--backup-evidence',path.resolve('synthetic-backup.json'),'--confirm-backup','b'.repeat(64)];

test('CLI requires exact execution confirmations and TTY; inspection cannot smuggle write options',()=>{
    assert.equal(cli.wp4Arguments(args(),true).execute,true);
    assert.throws(()=>cli.wp4Arguments(args(),false));
    for(const change of [a=>a.slice(0,-2),a=>a.map(x=>x==='yes'?'no':x),a=>[...a,'--repair','yes'],a=>[...a,'--profile',a[2]]])assert.throws(()=>cli.wp4Arguments(change(args()),true));
    assert.throws(()=>cli.wp4Arguments(['--inspect','--profile',args()[2],'--confirm-target',approval.target],true));
});

test('only exact 24/30 histories and source-derived grant names are accepted',()=>{
    source.verifyWp4Ledger(ledger(24),24);source.verifyWp4Ledger(ledger(30),30);
    for(const n of [0,23,25,26,27,28,29])assert.throws(()=>source.verifyWp4Ledger(ledger(n),n));
    const bad=ledger(30);bad[29].hash='foreign';assert.throws(()=>source.verifyWp4Ledger(bad,30));
    policy.verifyWp4GrantNames();const delta=source.wp4CatalogDelta();
    assert.deepEqual(delta.tables,['academic_sections','google_auth_attempts','group_message_read_states','group_messages']);
    assert.deepEqual(delta.columns.group_members,['can_manage_tasks','can_submit_pdfs','can_send_messages']);
    assert.ok(delta.constraints.includes('users_academic_section_student_check'));
});

function rightsSql(change=()=>{}) {
    const calls=[];
    const sql=async(parts,...v)=>{
        const q=parts.join('?');calls.push(q);let r={};
        if(q.includes('from drizzle.__drizzle_migrations'))return ledger(30);
        if(q.includes('as allowed')) {
            const relation=v[1].replace('public.',''),privilege=v[2];
            r={allowed:wp4.WP4_SEQUENCES.includes(relation)?privilege==='USAGE':wp4.WP4_TABLE_RIGHTS[relation].includes(privilege),grantable:false};
        } else if(q.includes('as wide'))r={wide:false,extra:false};
        else if(q.includes('as extra'))r={extra:false};
        else if(q.includes('as exposed'))r={exposed:false};
        change(q,v,r);return [r];
    };sql.calls=calls;return sql;
}
test('minimum grants are exact and effective readback refuses widened/missing/grantable/exposed access',async()=>{
    const sql=rightsSql();await policy.grantWp4Runtime(sql);
    const grants=sql.calls.filter(q=>/^grant /i.test(q));assert.equal(grants.length,5);
    assert.match(grants.at(-1),/^grant update\(can_manage_tasks,can_submit_pdfs,can_send_messages\) on table public.group_members/);
    assert.ok(grants.every(q=>!(/\ball\b|create|ownership|truncate/i.test(q))));
    for(const change of [(q,v,r)=>{if(q.includes('as allowed')&&v[2]==='SELECT')r.allowed=false;},
        (q,v,r)=>{if(q.includes('as allowed')&&v[1]==='public.group_messages'&&v[2]==='UPDATE')r.allowed=true;},
        (q,v,r)=>{if(q.includes('as allowed'))r.grantable=true;},(q,v,r)=>{if(q.includes('as wide'))r.wide=true;},
        (q,v,r)=>{if(q.includes('as extra'))r.extra=true;},(q,v,r)=>{if(q.includes('as exposed'))r.exposed=true;}])await assert.rejects(()=>policy.verifyWp4Runtime(rightsSql(change)));
});

test('backup receipt rejects wrong scope/target/source/predecessor/ACL/archive/inventory and stale or future time',()=>{
    const archive=Buffer.concat([Buffer.from('PGDMP'),Buffer.alloc(1100)]),now=2e6,before=state(24);
    const good={version:1,scope:'preview-wp4-0024-0029-backup',projectRef:'cbkplqkkjuoglpimwmib',database:'postgres',databaseOid:'5',cluster:'7678069749886157684',
        source:approval.source,target:before.target,catalog:before.catalog,preservedData:before.preservedData,oldColumnAcl:before.oldColumnAcl,
        archiveSha256:crypto.createHash('sha256').update(archive).digest('hex'),verifiedAt:new Date(now).toISOString(),
        tables:Object.values(source.coEvaluationMigrationSource().snapshot.tables).map(t=>t.name),
        inventoryVerified:true,fullArchiveDecoded:true,privateStorageVerified:true,ledgerIncluded:true,sequencesIncluded:true,privilegesRecorded:true,ownershipVerified:true};
    policy.verifyWp4Backup(good,archive,before,now);
    for(const patch of [{scope:'preview-evaluation-0021-0023-backup'},{source:'wrong'},{target:'wrong'},{catalog:'wrong'},{oldColumnAcl:'wrong'},
        {preservedData:'wrong'},{archiveSha256:'wrong'},{tables:[]},{ownershipVerified:false},{fullArchiveDecoded:false},{ledgerIncluded:false},
        {sequencesIncluded:false},{privateStorageVerified:false},{privilegesRecorded:false},{inventoryVerified:false},
        {verifiedAt:new Date(now-900001).toISOString()},{verifiedAt:new Date(now+1).toISOString()}])assert.throws(()=>policy.verifyWp4Backup({...good,...patch},archive,before,now));
    assert.throws(()=>policy.verifyWp4Backup(good,archive,state(30),now));
    assert.throws(()=>policy.verifyWp4Backup(good,Buffer.from('invalid'),before,now));
});

test('backup ownership requires exact 30-table/22-sequence bindings and accepts supported quoting only',()=>{
    const tables=Object.values(source.coEvaluationMigrationSource().snapshot.tables);
    const bindings=[['TABLE','drizzle','__drizzle_migrations'],['SEQUENCE','drizzle','__drizzle_migrations_id_seq'],
        ...tables.flatMap(t=>[['TABLE','public',t.name],...Object.values(t.columns).filter(c=>c.type==='serial').map(c=>['SEQUENCE','public',`${t.name}_${c.name}_seq`])])];
    const plain=bindings.map(([kind,schema,name])=>`ALTER ${kind} ${schema}.${name} OWNER TO thesishs_preview_operator;`);
    assert.deepEqual(policy.verifyWp4BackupOwnership(plain.join('\n')),{tables:30,sequences:22,exactBindings:52});
    policy.verifyWp4BackupOwnership(bindings.map(([kind,schema,name])=>`ALTER ${kind} "${schema}"."${name}" OWNER TO "thesishs_preview_operator";`).join('\n'));
    policy.verifyWp4BackupOwnership(plain.join('\n').toUpperCase());
    for(const bad of [plain.slice(1).join('\n'),[...plain,plain[0]].join('\n'),plain.join('\n').replace('public.users','public.stranger'),
        plain.join('\n').replace('OWNER TO thesishs_preview_operator','OWNER TO postgres'),plain.join('\n').replace('public.users','"PUBLIC".users'),
        plain.join('\n').replace('OWNER TO thesishs_preview_operator','OWNER TO "THESISHS_PREVIEW_OPERATOR"'),plain.join('\n')+'\nALTER TABLE public.extra OWNER TO thesishs_preview_operator;',
        plain.join('\n').replace(plain[0],plain[0]+' SELECT 1;')])assert.throws(()=>policy.verifyWp4BackupOwnership(bad));
});

function transitionSql(fault) {
    const calls=[];const sql=(parts)=>{
        if(typeof parts==='string')return parts;
        const q=parts.join('?');calls.push(q);
        if(q.includes('groups_changed')){const r={groups_changed:false,grants_changed:false,users_changed:false,unexpected_data:false,unexpected_cursor:false};if(fault in r)r[fault]=true;return Promise.resolve([r]);}
        if(q.includes('last_value'))return Promise.resolve([{value:fault==='sequence'?'2':'1',is_called:false}]);
        return Promise.resolve([]);
    };
    sql.unsafe=async q=>{calls.push(q);return[{changed:fault==='backfill'}];};sql.calls=calls;return sql;
}
test('transition checks all legacy defaults/new emptiness, exact source reader backfill and unused sequences',async()=>{
    const sql=transitionSql();await policy.verifyWp4Transition(sql);
    const cte=sql.calls.find(q=>q.startsWith('with expected'));assert.ok(cte);assert.match(cte,/SELECT recipient.id/);assert.match(cte,/except select/);assert.doesNotMatch(cte,/INSERT INTO/);
    for(const fault of ['groups_changed','grants_changed','users_changed','unexpected_data','unexpected_cursor','backfill','sequence'])await assert.rejects(()=>policy.verifyWp4Transition(transitionSql(fault)));
});

test('single-attempt upgrade preserves original ledger IDs/data/ACL and independently verifies committed catalog',async()=>{
    let reads=0,writes=0;
    assert.equal(await policy.upgradeWp4({inspect:async()=>state(++reads===1?24:30),apply:async()=>{writes++;return state(30);}},approval),'upgraded-wp4-0024-0029-confirmed');
    assert.equal(reads,2);assert.equal(writes,1);
    for(const patch of [{execute:false},{target:'wrong'},{source:'wrong'}]){let n=0;await assert.rejects(()=>policy.upgradeWp4({inspect:async()=>state(24),apply:async()=>{n++;return state(30);}},{...approval,...patch}));assert.equal(n,0);}
    for(const name of ['target','preservedData','oldColumnAcl']){const after=state(30);after[name]='changed';assert.throws(()=>policy.verifyWp4Preservation(state(24),after));}
    const after=state(30);after.ledger[0].id=99;assert.throws(()=>policy.verifyWp4Preservation(state(24),after));
    let n=0;await assert.rejects(()=>policy.upgradeWp4({inspect:async()=>{n++;return state(24);},apply:async()=>{throw Error('uncertain');}},approval),/unconfirmed/);assert.equal(n,2);
    let reads2=0;await assert.rejects(()=>policy.upgradeWp4({inspect:async()=>{const r=state(++reads2===1?24:30);if(reads2>1)r.catalog='changed';return r;},apply:async()=>state(30)},approval));
});

function migrationTx(fail=false) {
    const calls=[],outcomes=[];const tx=()=>Promise.resolve(ledger(24));tx.options={parsers:{},serializers:{}};
    tx.unsafe=(query,params=[])=>{const work=()=>{calls.push({query,params});if(fail&&query.includes('CREATE TABLE "google_auth_attempts"'))throw Error('synthetic suffix failure');return /order by created_at desc limit 1/.test(query)?[ledger(24).at(-1)]:[];};return{then:(yes,no)=>Promise.resolve().then(work).then(yes,no),values:()=>Promise.resolve().then(work)};};
    tx.savepoint=async work=>{try{const r=await work(tx);outcomes.push('released');return r;}catch(e){outcomes.push('rolled back');throw e;}};return{tx,calls,outcomes};
}
test('installed Drizzle receives only 0024–0029; suffix SQL failure rejects its savepoint',async()=>{
    const f=migrationTx();await op.applyPreviewMigrations(f.tx,f.tx.options,'wp4');assert.deepEqual(f.outcomes,['released']);
    assert.deepEqual(f.calls.filter(c=>/insert into "drizzle"\."__drizzle_migrations"/.test(c.query)).map(c=>c.params[0]),source.wp4MigrationSource().migrations.slice(24).map(m=>m.hash));
    const bad=migrationTx(true);await assert.rejects(()=>op.applyPreviewMigrations(bad.tx,bad.tx.options,'wp4'));assert.deepEqual(bad.outcomes,['rolled back']);
});

test('installed catalog contracts cover all new CHECK/default/index expressions and reject unsupported variants',()=>{
    const contracts=require('../scripts/preview-catalog-contract.ts'),snapshot=source.wp4MigrationSource().snapshot;
    for(const t of Object.values(snapshot.tables))for(const c of Object.values(t.checkConstraints))assert.equal(typeof contracts.catalogCheck(c.name),'string');
    assert.match(contracts.catalogCheck('google_auth_attempt_scope_check'),/IS TRUE/);
    assert.match(contracts.catalogCheck('academic_sections_year_check'),/ELSE false/);
    assert.equal(contracts.catalogDefault({type:'timestamp with time zone',default:'clock_timestamp()'}),'clock_timestamp()');
    const item=snapshot.tables['public.academic_sections'].indexes.academic_sections_cohort_unique;
    assert.equal(contracts.catalogIndex('academic_sections',item),'CREATE UNIQUE INDEX academic_sections_cohort_unique ON public.academic_sections USING btree (school_year, lower((strand)::text), lower((section)::text))');
    const bad=structuredClone(item);bad.columns[1].expression='lower("school_year")';assert.throws(()=>contracts.catalogIndex('academic_sections',bad));
    assert.throws(()=>contracts.catalogCheck('unknown'));assert.throws(()=>contracts.catalogDefault({type:'text',default:'clock_timestamp()'}));
});

function cliDouble(fault) {
    const output=[],connections=[],events=[];let entries=24,writes=0,backups=0;
    const config={environment:'preview',purpose:'operator',mode:'session',endpoint:{host:'aws-0-ap-southeast-1.pooler.supabase.com',port:5432,database:'postgres',user:'thesishs_preview_operator.cbkplqkkjuoglpimwmib'},observed:{provider:'supabase',projectRef:'cbkplqkkjuoglpimwmib',databaseOid:'5',cluster:'7678069749886157684',runtimeRole:'thesishs_preview_runtime',operatorRole:'thesishs_preview_operator'},options:{ssl:{rejectUnauthorized:true,ca:'synthetic-ca'}}};
    const engine={...policy,inspectWp4State:async()=>{const s=state(entries);if(fault==='locked drift'&&connections.length===2)s.catalog='drift';if(fault==='durable drift'&&connections.length>=3)s.oldColumnAcl='drift';return s;},
        readWp4Backup:()=>{backups++;events.push('backup');if(fault==='backup'||fault==='locked backup'&&backups===2)throw Error('PRIVATE_BACKUP');},
        grantWp4Runtime:async()=>{events.push('grants');},verifyWp4Transition:async()=>{events.push('transition');if(fault==='transition')throw Error('PRIVATE_TRANSITION');}};
    const driver=(_url,options)=>{const c={options,closed:false};connections.push(c);const tx=(parts,...values)=>{if(typeof parts==='string')return{identifier:parts};const q=parts.join('?');events.push(q.startsWith('lock table')?'lock:'+values[0]?.identifier:q);return Promise.resolve(q.includes('transaction_read_only')?[{read_only:'on'}]:[]);};
        c.begin=async(mode,callback)=>{if(typeof mode==='function'){callback=mode;mode='write';}const old=entries;try{const r=await callback(tx);if(mode==='write'&&fault==='uncertain')throw Error('PRIVATE_COMMIT');return r;}catch(e){if(fault!=='uncertain')entries=old;throw e;}};c.end=async()=>{c.closed=true;};return c;};
    const exports={},processDouble={argv:['node','offline-unit'],env:{},stdin:{isTTY:true},stdout:{isTTY:true},exitCode:0};
    const ts=require('typescript');const code=ts.transpileModule(fs.readFileSync('scripts/migrate-preview-wp4.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
    require('node:vm').runInNewContext(code,{exports,process:processDouble,console:{log:x=>output.push(x),error:x=>output.push(x)},require(name){
        if(name==='postgres')return driver;if(name==='node:fs')return{readFileSync:()=>Buffer.from('synthetic profile'),statSync:()=>({size:10})};
        if(name==='dotenv')return{parse:()=>({})};if(name==='@/lib/db/config')return{databaseConfiguration:()=>config};if(name==='./upload-acceptance-safety')return{privateFile:p=>p};
        if(name==='./preview-wp4-execution')return engine;
        if(name==='./initialize-preview-database')return{applyPreviewMigrations:async(_tx,_options,mode)=>{assert.equal(mode,'wp4');assert.equal(backups,2);writes++;events.push('apply');if(fault==='SQL')throw Error('PRIVATE_SQL');entries=30;}};
        if(name.startsWith('./'))return require('../scripts/'+name.slice(2)+'.ts');return require(name);
    }});
    return{run:()=>exports.main(args()),output,events,connections,status:()=>({entries,writes,backups,exitCode:processDouble.exitCode})};
}
test('CLI composes locked backup binding, sorted old-table locks, one suffix/grant transaction and separate durable connection',async()=>{
    const f=cliDouble();await f.run();assert.equal(f.status().exitCode,0);assert.equal(f.status().writes,1);assert.equal(f.status().backups,2);
    assert.equal(f.connections.length,3);assert.ok(f.connections.every(c=>c.closed));
    assert.equal(f.connections[0].options.connection.default_transaction_read_only,true);assert.equal(f.connections[2].options.connection.default_transaction_read_only,true);
    const locks=f.events.filter(e=>e.startsWith('lock:public.'));assert.deepEqual(locks,[...locks].sort());assert.equal(locks.length,29);
    assert.ok(f.events.indexOf('apply')>f.events.lastIndexOf('backup'));assert.ok(f.events.indexOf('grants')>f.events.indexOf('apply'));
    assert.equal(JSON.parse(f.output.at(-1)).independentlyVerified,true);
});
test('CLI backup/drift/SQL/transition/uncertain/durable failures never replay and close every owned connection',async()=>{
    for(const fault of ['backup','locked backup','locked drift','SQL','transition','uncertain','durable drift']){
        const f=cliDouble(fault);await f.run();assert.equal(f.status().exitCode,1,fault);assert.equal(f.status().writes,['backup','locked backup','locked drift'].includes(fault)?0:1,fault);
        assert.ok(f.connections.every(c=>c.closed),fault);assert.doesNotMatch(f.output.join(''),/PRIVATE_|synthetic profile/);
        if(fault==='SQL'||fault==='transition')assert.equal(f.status().entries,24);if(fault==='uncertain')assert.equal(f.status().entries,30);
    }
});
