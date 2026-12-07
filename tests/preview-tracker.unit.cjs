/* eslint-disable @typescript-eslint/no-require-imports */
// Offline only: SQL doubles and source fixtures; never opens a database connection.
const assert=require('node:assert/strict'),{test,after:cleanup}=require('node:test'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),vm=require('node:vm'),ts=require('typescript');
const source=require('../scripts/preview-tracker-source.ts'),policy=require('../scripts/preview-tracker.ts'),execution=require('../scripts/preview-tracker-execution.ts'),cli=require('../scripts/migrate-preview-tracker.ts'),historical=require('../scripts/preview-migration-source.ts');
const root=process.cwd(),fixture=fs.mkdtempSync(path.join(os.tmpdir(),'tracker-reviewed-'));
fs.cpSync(path.join(root,'db/migrations'),path.join(fixture,'db/migrations'),{recursive:true});
const journal=JSON.parse(fs.readFileSync(path.join(fixture,'db/migrations/meta/_journal.json'),'utf8'));
for(const entry of journal.entries.slice(31)) {
 fs.unlinkSync(path.join(fixture,'db/migrations',entry.tag+'.sql'));
 fs.unlinkSync(path.join(fixture,'db/migrations/meta',String(entry.idx).padStart(4,'0')+'_snapshot.json'));
}
journal.entries=journal.entries.slice(0,31);fs.writeFileSync(path.join(fixture,'db/migrations/meta/_journal.json'),JSON.stringify(journal,null,2));
const releaseFixture=fs.mkdtempSync(path.join(os.tmpdir(),'tracker-0033-'));
fs.cpSync(path.join(root,'db/migrations'),path.join(releaseFixture,'db/migrations'),{recursive:true});
const releaseJournal=JSON.parse(fs.readFileSync(path.join(releaseFixture,'db/migrations/meta/_journal.json')));
for(const entry of releaseJournal.entries.slice(34)){fs.unlinkSync(path.join(releaseFixture,'db/migrations',entry.tag+'.sql'));fs.unlinkSync(path.join(releaseFixture,'db/migrations/meta',String(entry.idx).padStart(4,'0')+'_snapshot.json'));}
releaseJournal.entries=releaseJournal.entries.slice(0,34);fs.writeFileSync(path.join(releaseFixture,'db/migrations/meta/_journal.json'),JSON.stringify(releaseJournal,null,2));
process.chdir(fixture);
cleanup(()=>{process.chdir(root);fs.rmSync(fixture,{recursive:true,force:true});fs.rmSync(releaseFixture,{recursive:true,force:true});});
const pins=source.trackerSource(),ledger=n=>pins.migrations.slice(0,n).map((m,i)=>({id:i*2+1,hash:m.hash,created_at:String(m.folderMillis)}));
const state=n=>({target:'a'.repeat(64),source:pins.hash,entries:n,ledger:ledger(n),ledgerSequence:{last_value:n===30?'64':'65',is_called:true},preservedData:'preserved',catalog:n===30?'before':'after',canonicalVerified:true});
function after(){const s=state(31);s.ledger[30].id=65;return s;}
const approval={execute:true,target:'a'.repeat(64),source:pins.hash};
const args=()=>['--execute','--profile',path.resolve('synthetic.env'),'--confirm-target',approval.target,'--confirm-source',approval.source,'--confirm-data-api-disabled','yes','--confirm-quiet-window','yes','--backup-evidence',path.resolve('receipt.json'),'--confirm-backup','b'.repeat(64),'--confirm-older-writers-excluded','yes'];
test('source pins, exact predecessor and rollback gaps; historical recognition stays closed',()=>{
 assert.equal(pins.migrations.length,31);assert.equal(pins.migrations[30].hash,source.TRACKER_SQL);assert.equal(Object.keys(pins.before.tables).length,33);assert.equal(Object.keys(pins.snapshot.tables).length,36);
 source.verifyTrackerLedger(ledger(30),30);source.verifyTrackerLedger(ledger(31),31);assert.throws(()=>historical.wp4MigrationSource());
 for(const change of [s=>s.pop(),s=>s[0].hash='wrong',s=>s[1].id=s[0].id,s=>s[0].created_at='0']){const s=ledger(30);change(s);assert.throws(()=>source.verifyTrackerLedger(s,30));}
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'rtc-source-'));try{fs.cpSync(path.join(root,'db/migrations'),path.join(temp,'db/migrations'),{recursive:true});process.chdir(temp);fs.appendFileSync('db/migrations/0030_thin_deathstrike.sql','\n-- unreviewed');assert.throws(()=>source.trackerSource());}finally{process.chdir(fixture);fs.rmSync(temp,{recursive:true,force:true});}
});
test('CLI refuses absent writer exclusion, noninteractive writes, duplicate and inspect write flags',()=>{
 assert(cli.trackerArguments(args(),true).execute);assert.throws(()=>cli.trackerArguments(args(),false));
 for(const a of [args().slice(0,-2),[...args(),'--profile',path.resolve('other.env')],args().map(v=>v==='yes'?'no':v),['--inspect','--profile',path.resolve('x.env'),'--confirm-target',approval.target]])assert.throws(()=>cli.trackerArguments(a,true));
 assert.equal(cli.trackerArguments(['--inspect','--profile',path.resolve('x.env')]).execute,false);
});
function rights(change=()=>{}){const calls=[];const sql=async(parts,...v)=>{const q=parts.join('?');calls.push(q);if(q.includes('from drizzle.__drizzle_migrations'))return after().ledger;let r={};
 if(q.includes('as elevated'))r={elevated:false};else if(q.includes('as readable'))r={readable:true,lockable:true};else if(q.includes('as insertable'))r={insertable:true,usable:true};else if(q.includes('as invalid'))r={invalid:false};else if(q.includes('as allowed')){const name=v[1]?.replace('public.','');r={allowed:q.includes('has_column_privilege')?true:source.TRACKER_SEQUENCES.includes(name)?v[2]==='USAGE':source.TRACKER_RIGHTS[name].includes(v[2]),grantable:false};}change(q,v,r);return [r];};sql.unsafe=async q=>{calls.push(q);return [];};sql.calls=calls;return sql;}
test('minimum grants and effective privileges reject DDL, widened rights, grant option and exposure',async()=>{
 const sql=rights();await policy.grantTrackerRuntime(sql);const grants=sql.calls.filter(q=>q.startsWith('grant '));assert.equal(grants.length,6);assert.match(grants[1],/select,insert,delete/i);assert(grants.every(q=>!(/\ball\b|create|truncate/i.test(q))));
 for(const change of [(q,v,r)=>{if(q.includes('as elevated'))r.elevated=true;},(q,v,r)=>{if(q.includes('as invalid'))r.invalid=true;},(q,v,r)=>{if(q.includes('as allowed')&&v[2]==='TRUNCATE')r.allowed=true;},(q,v,r)=>{if(q.includes('as allowed'))r.grantable=true;},(q,v,r)=>{if(q.includes('as readable'))r.lockable=false;},(q,v,r)=>{if(q.includes('has_column_privilege')&&q.includes('as allowed'))r.allowed=false;}])await assert.rejects(()=>policy.verifyTrackerRuntime(rights(change),true));
 await assert.rejects(()=>policy.grantTrackerRuntime(rights(),'postgres'));
});
test('preservation excludes only reviewed CHECK replacement and source-added constraints',()=>{
 const changed='research_milestones_verification_check',next=pins.snapshot.tables['public.research_milestones'],old=pins.before.tables['public.research_milestones'];const added=Object.keys(next.checkConstraints).find(k=>!old.checkConstraints[k]);assert(added);
 const kept={relname:'research_milestones',conname:'unrelated_constraint',contype:'c'},rows=[kept,{relname:'research_milestones',conname:changed,contype:'c'},{relname:'research_milestones',conname:added,contype:'c'},{relname:'research_papers',conname:changed,contype:'c'}];assert.deepEqual(policy.preservedTrackerConstraints(rows),[kept,rows[3]]);
 policy.verifyTrackerPreservation(state(30),after());for(const change of [s=>s.target='foreign',s=>s.preservedData='lost',s=>s.ledger[30].id=66,s=>s.ledgerSequence.last_value='66']){const s=after();change(s);assert.throws(()=>policy.verifyTrackerPreservation(state(30),s));}
});
function backup(){const bytes=Buffer.concat([Buffer.from('PGDMP'),Buffer.alloc(1100)]),before=state(30),now=2e6;return {bytes,before,now,record:{scope:'preview-tracker-0030-backup',version:1,source:pins.hash,target:before.target,catalog:before.catalog,preservedData:before.preservedData,projectRef:'cbkplqkkjuoglpimwmib',cluster:'7678069749886157684',database:'postgres',databaseOid:'5',archiveSha256:source.trackerBytes(bytes),verifiedAt:new Date(now).toISOString(),ledger:before.ledger,ledgerSequence:before.ledgerSequence,tables:Object.values(pins.before.tables).map(t=>t.name).sort(),inventoryVerified:true,fullArchiveDecoded:true,privateStorageVerified:true,ownershipVerified:true,privilegesRecorded:true,ledgerIncluded:true,sequencesIncluded:true,immutableTriggersVerified:true,noTruncateTriggersVerified:true,restoreTested:false}};}
test('backup binds target/source/state/archive/coverage and fresh time; decoding is not restore proof',()=>{const b=backup();execution.verifyTrackerBackup(b.record,b.bytes,b.before,b.now);for(const change of [r=>r.target='foreign',r=>r.source='wrong',r=>r.catalog='drift',r=>r.ledger=[],r=>r.ownershipVerified=false,r=>r.fullArchiveDecoded=false,r=>r.immutableTriggersVerified=false,r=>r.archiveSha256='wrong',r=>r.verifiedAt=new Date(b.now-900001).toISOString(),r=>r.verifiedAt=new Date(b.now+1).toISOString(),r=>r.restoreTested=true]){const r=structuredClone(b.record);change(r);assert.throws(()=>execution.verifyTrackerBackup(r,b.bytes,b.before,b.now));}});
test('archive inventory requires every table/data, sequence/set, ownership, ACL and immutable trigger',()=>{
 const tables=[...Object.values(pins.before.tables).map(t=>'public '+t.name),'drizzle __drizzle_migrations'];const seq=[...Object.values(pins.before.tables).flatMap(t=>Object.entries(t.columns).filter(([,c])=>c.type==='serial').map(([c])=>'public '+t.name+'_'+c+'_seq')),'drizzle __drizzle_migrations_id_seq'];
 const inventory=[...tables.flatMap(n=>['TABLE','TABLE DATA'].map(k=>k+' '+n)),...seq.flatMap(n=>['SEQUENCE','SEQUENCE SET'].map(k=>k+' '+n))].join('\n');const triggers=(pins.migrations[22].sql.join('\n')+pins.migrations[23].sql.join('\n')).matchAll(/CREATE TRIGGER\s+"?([a-z_][a-z0-9_]*)"?/gi);
 const schema=[...tables.map(n=>'ALTER TABLE '+n.replace(' ','.')+' OWNER TO thesishs_preview_operator;'),...seq.map(n=>'ALTER SEQUENCE '+n.replace(' ','.')+' OWNER TO thesishs_preview_operator;'),...Array.from(triggers,m=>'CREATE TRIGGER '+m[1]+' BEFORE INSERT;'),'GRANT SELECT ON public.users TO thesishs_preview_runtime;'].join('\n');assert.deepEqual(execution.verifyTrackerArchive(inventory,schema),{tables:34,sequences:24});assert.throws(()=>execution.verifyTrackerArchive(inventory.replace('TABLE DATA public users','MISSING'),schema));assert.throws(()=>execution.verifyTrackerArchive(inventory,schema.replaceAll('thesishs_preview_operator','wrong')));assert.throws(()=>execution.verifyTrackerArchive(inventory,schema.replaceAll('CREATE TRIGGER','MISSING')));
});
test('only the reviewed suffix reaches Drizzle using the existing transaction savepoint',async()=>{
 const exports={},seen=[];vm.runInNewContext(ts.transpileModule(fs.readFileSync(path.join(root,'scripts/preview-tracker-execution.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,{exports,Buffer,Date,require(id){if(id==='drizzle-orm/postgres-js')return {drizzle:n=>({_: {session:n}})};if(id==='drizzle-orm/pg-core')return {PgDialect:class{async migrate(m,session){seen.push(m);assert.equal(session.options.marker,1);await session.begin(()=>{});}}};if(id==='./preview-tracker-source')return source;if(id==='./preview-tracker')return policy;if(id==='./upload-acceptance-safety')return {};return require(id);}});
 const tx=async()=>ledger(30);tx.savepoint=async callback=>{seen.push('savepoint');return callback();};await exports.applyTrackerMigration(tx,{marker:1});assert.equal(seen[0].length,1);assert.equal(seen[0][0].hash,source.TRACKER_SQL);assert.equal(seen[1],'savepoint');
 await releaseCheck(async pins=>{seen.length=0;const tx=async()=>releaseState(pins,30).ledger;tx.savepoint=async callback=>{seen.push('savepoint');return callback();};await exports.applyTrackerMigration(tx,{marker:1},'0033');assert.deepEqual(seen[0].map(m=>m.hash),pins.migrations.slice(30).map(m=>m.hash));assert.equal(seen[1],'savepoint');});
});
test('wrong approvals stop writes; aborted or uncertain writes never retry and need independent readback',async()=>{
 let writes=0,reads=0;const io={inspect:async()=>{reads++;return reads===1?state(30):after();},apply:async()=>{writes++;return after();}};assert.equal((await execution.upgradeTracker(io,approval)).result,'upgraded-tracker-0030-confirmed');assert.equal(writes,1);assert.equal(reads,2);
 for(const bad of [{...approval,source:'wrong'},{...approval,target:'wrong'},{...approval,execute:false}]){writes=0;reads=0;await assert.rejects(()=>execution.upgradeTracker(io,bad));assert.equal(writes,0);}
 writes=0;reads=0;await assert.rejects(()=>execution.upgradeTracker({...io,apply:async()=>{writes++;throw Error('transport');}},approval),/unconfirmed/);assert.equal(writes,1);assert.equal(reads,2);
 reads=0;await assert.rejects(()=>execution.upgradeTracker({...io,inspect:async()=>{reads++;const s=reads===1?state(30):after();if(reads>1)s.catalog='drift';return s;}},approval),/unconfirmed/);
});
test('historical WP4 focused protections pass in a temporary exact-30 source fixture',()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'rtc-wp4-'));try{fs.cpSync(path.join(root,'db/migrations'),path.join(temp,'db/migrations'),{recursive:true});const journal=JSON.parse(fs.readFileSync(path.join(temp,'db/migrations/meta/_journal.json')));journal.entries=journal.entries.slice(0,30);fs.writeFileSync(path.join(temp,'db/migrations/meta/_journal.json'),JSON.stringify(journal,null,2));fs.mkdirSync(path.join(temp,'scripts'));fs.copyFileSync(path.join(root,'scripts/migrate-preview-wp4.ts'),path.join(temp,'scripts/migrate-preview-wp4.ts'));const env={...process.env,TSX_TSCONFIG_PATH:path.join(root,'tsconfig.json')};delete env.NODE_TEST_CONTEXT;const r=cp.spawnSync(process.execPath,['--import',require('node:url').pathToFileURL(path.join(root,'node_modules/tsx/dist/loader.mjs')).href,'--test','--test-reporter=tap',path.join(root,'tests/preview-wp4.unit.cjs'),path.join(root,'tests/preview-wp4-execution.unit.cjs')],{cwd:temp,env,encoding:'utf8',timeout:60000,windowsHide:true});assert.equal(r.status,0,r.stdout+r.stderr);assert.match(r.stdout,/# tests [1-9][0-9]*/);console.log(r.stdout.match(/# tests \d+|# pass \d+|# fail \d+/g)?.join('; '));}finally{fs.rmSync(temp,{recursive:true,force:true});}
});


async function releaseCheck(check) { process.chdir(releaseFixture); try { await check(source.trackerSource('0033')); } finally { process.chdir(fixture); } }
function releaseState(pins,n) {
 const rows=pins.migrations.slice(0,n).map((m,i)=>({id:i<30?i*2+1:65+i-30,hash:m.hash,created_at:String(m.folderMillis)}));
 return {...state(30),source:pins.hash,entries:n,ledger:rows,ledgerSequence:{last_value:n===30?'64':'68',is_called:true},catalog:n===30?'before':'after'};
}
test('explicit 0033 preparation binds all artifacts, order, ledger and future drift without credentials',()=>releaseCheck(pins=>{
 assert.equal(pins.end,34);assert.equal(Object.keys(pins.snapshot.tables).length,39);
 assert.throws(()=>source.trackerSource());
 for(const n of [30,34])source.verifyTrackerLedger(releaseState(pins,n).ledger,n,'0033');
 assert.throws(()=>source.verifyTrackerLedger(releaseState(pins,31).ledger,31,'0033'));
 const parsed=cli.trackerArguments(['--prepare','--through','0033']);assert.equal(parsed.prepare,true);assert.equal(parsed.execute,false);
 assert.equal(cli.trackerArguments([...args(),'--through','0033'],true).range,'0033');
 assert.throws(()=>cli.trackerArguments([...args(),'--through','0033'],false));
 for(const a of [['--prepare'],['--prepare','--through','0034'],['--prepare','--through','0033','--through','0033']])assert.throws(()=>cli.trackerArguments(a));
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'release-drift-'));
 try { fs.cpSync(path.join(releaseFixture,'db/migrations'),path.join(temp,'db/migrations'),{recursive:true});process.chdir(temp);fs.appendFileSync('db/migrations/0033_group_project_archive.sql','\n-- drift');assert.throws(()=>source.trackerSource('0033')); }
 finally {process.chdir(root);fs.rmSync(temp,{recursive:true,force:true});}
}));
test('0033 grants retain column-only announcement edits and reject immutable updates or widened response rights',()=>releaseCheck(async pins=>{
 function sqlDouble(change=()=>{}) {
  const calls=[];
  const sql=async(parts,...v)=>{
   const q=parts.join('?');calls.push(q);
   if(q.includes('from drizzle.__drizzle_migrations'))return releaseState(pins,34).ledger;
   if(q.includes('select attname from pg_attribute'))return Object.keys(pins.snapshot.tables['public.announcements'].columns).map(attname=>({attname}));
   let r={};
   if(q.includes('as elevated'))r={elevated:false};else if(q.includes('as readable'))r={readable:true,lockable:true};
   else if(q.includes('as insertable'))r={insertable:true,usable:true};else if(q.includes('as invalid'))r={invalid:false};
   else if(q.includes('as allowed')) {
    const name=v[1]?.replace('public.','');
    const allowed=q.includes('has_column_privilege')&&v.length===3&&name==='announcements'?policy.ANNOUNCEMENT_UPDATES.includes(v[2]):q.includes('has_column_privilege')?true:policy.runtimeSequences('0033').includes(name)?v[2]==='USAGE':policy.runtimeRights('0033')[name].includes(v[2]);
    r={allowed,grantable:false};
   }
   change(q,v,r);return [r];
  };
  sql.unsafe=async q=>{calls.push(q);return [];};sql.calls=calls;return sql;
 }
 const sql=sqlDouble();await policy.grantTrackerRuntime(sql,undefined,'0033');
 const grants=sql.calls.filter(q=>q.startsWith('grant '));assert.equal(grants.length,13);
 assert(grants.includes('grant update (title,message,updated_at,revision,archived_at) on table public.announcements to thesishs_preview_runtime'));
 assert(grants.includes('grant SELECT,INSERT,UPDATE on table public.revision_group_responses to thesishs_preview_runtime'));
 for(const change of [(q,v,r)=>{if(v[1]==='public.announcements'&&v[2]==='author_id')r.allowed=true;},(q,v,r)=>{if(v[1]==='public.revision_group_responses'&&v[2]==='DELETE')r.allowed=true;},(q,v,r)=>{if(q.includes('as invalid'))r.invalid=true;}])await assert.rejects(()=>policy.verifyTrackerRuntime(sqlDouble(change),true,undefined,'0033'));
}));
test('0033 backup and preservation bind the reviewed range and independent readback never retries',()=>releaseCheck(async pins=>{
 const before=releaseState(pins,30),after=releaseState(pins,34),b=backup();
 const record={...b.record,scope:'preview-tracker-0033-backup',source:pins.hash,ledger:before.ledger};
 execution.verifyTrackerBackup(record,b.bytes,before,b.now,'0033');
 assert.throws(()=>execution.verifyTrackerBackup({...record,scope:'preview-tracker-0030-backup'},b.bytes,before,b.now,'0033'));
 policy.verifyTrackerPreservation(before,after,'0033');
 const lost=structuredClone(after);lost.preservedData='lost';assert.throws(()=>policy.verifyTrackerPreservation(before,lost,'0033'));
 let reads=0,writes=0;const approval={execute:true,source:pins.hash,target:before.target};
 const io={inspect:async()=>++reads===1?before:after,apply:async()=>{writes++;return after;}};
 assert.equal((await execution.upgradeTracker(io,approval,'0033')).after.entries,34);assert.equal(reads,2);assert.equal(writes,1);
 reads=0;writes=0;await assert.rejects(()=>execution.upgradeTracker({...io,apply:async()=>{writes++;throw Error('uncertain');}},approval,'0033'),/unconfirmed/);assert.equal(reads,2);assert.equal(writes,1);
}));
