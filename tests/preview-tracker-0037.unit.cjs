/* eslint-disable @typescript-eslint/no-require-imports */
// Offline source/SQL-double checks only. No credentials or database connections.
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const source = require('../scripts/preview-tracker-source.ts'), policy = require('../scripts/preview-tracker.ts');
const exact = require('../scripts/preview-tracker-0037.ts'), execution = require('../scripts/preview-tracker-execution.ts');
const cli = require('../scripts/migrate-preview-tracker.ts');
const root = process.cwd(), pins = source.trackerSource('0037');
const hash = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const fp = rows => ({count: String(rows.length), hash: hash(rows.map(hash).sort())});
function state(n) {
 const ledger = pins.migrations.slice(0,n).map((m,i)=>({id:i+1,hash:m.hash,created_at:String(m.folderMillis)}));
 return {target:'a'.repeat(64),source:pins.hash,entries:n,ledger,ledgerSequence:{last_value:String(n),is_called:true},
  preservedData:'same',catalog:n===30?'before':'after',canonicalVerified:true,
  retirement:{coIds:[1],started:'100',input:'original',co:fp([{id:1}]),readers:fp([{id:2}]),...(n===38?{finished:'110'}:{})}};
}

test('0037 exact pins, predecessor/final manifests, arguments and historical refusals',()=>{
 assert.equal(pins.end,38); assert.equal(Object.keys(pins.snapshot.tables).length,43);
 for(const n of [30,38]) source.verifyTrackerLedger(state(n).ledger,n,'0037');
 for(const mutate of [s=>s.pop(),s=>s[4].hash='0'.repeat(64),s=>s[37].created_at='0',s=>s[3].id=s[2].id]) {
  const rows=state(38).ledger;mutate(rows);assert.throws(()=>source.verifyTrackerLedger(rows,38,'0037'));
 }
 assert.throws(()=>source.verifyTrackerLedger(state(34).ledger,34,'0037'));
 assert.throws(()=>source.trackerSource());assert.throws(()=>source.trackerSource('0033'));
 assert.equal(cli.trackerArguments(['--prepare','--through','0037']).prepare,true);
 assert.throws(()=>cli.trackerArguments(['--prepare','--through','0037','--through','0037']));
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'pr4-drift-'));
 try {fs.cpSync('db/migrations',path.join(temp,'db/migrations'),{recursive:true});process.chdir(temp);
  fs.appendFileSync('db/migrations/0036_research_adviser_foundation.sql','\n-- drift');assert.throws(()=>source.trackerSource('0037'));
 } finally {process.chdir(root);fs.rmSync(temp,{recursive:true,force:true});}
});

function catalog() {
 const expected=exact.routineContract0037();
 const functions=expected.functions.map((f,i)=>({oid:String(i+1),proname:f.name,prokind:'f',pronargs:0,trigger_return:true,
  proretset:false,prosecdef:false,proleakproof:false,proisstrict:false,provolatile:'v',proparallel:'u',proconfig:f.config,
  prosrc:f.body,lanname:'plpgsql',owned:true,restricted:true}));
 const triggers=expected.triggers.map(t=>({relname:t.table,tgname:t.name,function_oid:functions.find(f=>f.proname===t.functionName).oid,
  tgtype:t.type,tgenabled:'O',tgnargs:0,tgattr:'',no_when:true,args:'',no_constraint:true,tgdeferrable:false,tginitdeferred:false,tgoldtable:null,tgnewtable:null}));
 return {functions,triggers};
}
test('all 8 pinned function bodies/security properties and 24 exact trigger definitions are enforced',()=>{
 const good=catalog();exact.verify0037RoutineRows(good.functions,good.triggers);
 for(const mutate of [c=>c.functions[0].prosrc+=' ',c=>c.functions[0].prosecdef=true,c=>c.functions[0].proconfig=['search_path=public'],
  c=>c.functions[0].restricted=false,c=>c.functions[0].owned=false,c=>c.functions.push(c.functions[0]),c=>c.functions.pop(),
  c=>c.triggers[0].tgtype=0,c=>c.triggers[0].function_oid='wrong',c=>c.triggers[0].tgenabled='D',c=>c.triggers[0].no_when=false,
  c=>c.triggers[0].args='01',c=>c.triggers.pop(),c=>c.triggers.push(c.triggers[0])]) {
  const bad=structuredClone(good);mutate(bad);assert.throws(()=>exact.verify0037RoutineRows(bad.functions,bad.triggers));
 }
});

// Independent representative rows: one eligible closure, one immutable historical row,
// one continuing cursor and one obsolete cursor. Query doubles return no private data.
const initial={co:[{id:1,state:'open',created_at:90,closed_at:null,closed_by:null,closure_reason:null,history:'retained'},
 {id:2,state:'closed',created_at:80,closed_at:95,closed_by:7,closure_reason:'previous',history:'old'}],readers:[{id:1,cursor:9},{id:2,cursor:6}]};
const migrated=()=>({co:[{...initial.co[0],state:'closed',closed_at:105,closed_by:null,closure_reason:'rae-01-retired'},initial.co[1]],readers:[initial.readers[0]]});
function retirementSql(data) {
 const sql=async(parts,...v)=>{
  const q=parts.join('?');
  if(q.includes('as now'))return [{now:'110'}];
  if(q.includes("where state='open'"))return data.co.filter(r=>r.state==='open').map(r=>({id:r.id}));
  if(q.includes("'co:'"))return [{hash:hash(data)}];
  if(q.includes('bool_and')) {assert(q.includes('closure_reason is not null')&&q.includes('closed_at is not null'));const [start,end,ids]=v,rows=data.co.filter(r=>ids.includes(r.id));
   return [{count:rows.length,valid:rows.every(r=>r.state==='closed'&&r.closed_by===null&&r.closure_reason==='rae-01-retired'&&r.closed_at!==null&&r.closed_at>=Math.max(Number(start),r.created_at)&&r.closed_at<=Math.max(Number(end),r.created_at))}];
  }
  assert(q.includes('else to_jsonb(t) end'));const ids=v[0];
  return [fp(data.co.map(r=>{if(!ids.includes(r.id))return r;const copy={...r,state:'closed',closed_by:null,closure_reason:'rae-01-retired'};delete copy.closed_at;return copy;}))];
 };
 sql.unsafe=async q=>{
  const predicate=exact.readerRetirementPredicate0037();
  assert(q.includes('where true')||q.includes(`where NOT (${predicate})`));
  return [fp(q.includes('where true')?data.readers:data.readers.filter(r=>r.id===1))];
 };
 return sql;
}
test('exact retirement set, bounded closure time, history and exact surviving cursors; unrelated changes refused',async()=>{
 // The before-query time is 110; created_at may be later, as allowed by greatest().
 const before=await exact.inspectRetirement0037(retirementSql(initial));
 assert.deepEqual(before.coIds,[1]);
 const good=migrated();good.co[0].closed_at=110;
 const after=await exact.inspectRetirement0037(retirementSql(good),before);exact.verifyRetirement0037(before,after);
 for(const mutate of [d=>d.co.pop(),d=>d.co[0].history='lost',d=>d.co[1]={...d.co[1],closed_by:8},d=>d.co[0].closed_by=7,
  d=>d.co[0].closure_reason='wrong',d=>d.co[0].closure_reason=null,d=>d.co[0].closed_at=null,d=>d.co[0].closed_at=109,d=>d.co[0].closed_at=111,
  d=>d.readers=[],d=>d.readers.push(initial.readers[1]),d=>d.readers[0]={...d.readers[0],cursor:10},d=>d.co.push({...d.co[0],id:3})]) {
  const bad=structuredClone(good);mutate(bad);await assert.rejects(()=>exact.inspectRetirement0037(retirementSql(bad),before));
 }
 // Re-adding a formerly eligible cursor, changing a historical row or any surviving row is rejected.
 const changed=structuredClone(after);changed.input='other baseline';assert.throws(()=>exact.verifyRetirement0037(before,changed));
});

function grantsSql(change=()=>{}) {
 const calls=[],rights=policy.runtimeRights('0037'),updates=policy.runtimeColumnUpdates('0037');
 const sql=async(parts,...v)=>{const q=parts.join('?');calls.push(q);
  if(q.includes('from drizzle.__drizzle_migrations'))return state(38).ledger;
  if(q.includes('select attname'))return Object.keys(pins.snapshot.tables[v[0]].columns).map(attname=>({attname}));
  let r={};const table=typeof v[1]==='string'?v[1].replace('public.',''):undefined;
  if(q.includes('as elevated'))r={elevated:false};else if(q.includes('as invalid'))r={invalid:false};
  else if(q.includes('as readable'))r={readable:true,lockable:true};else if(q.includes('as insertable'))r={insertable:true,usable:true};
  else if(q.includes('as allowed'))r={allowed:q.includes('has_column_privilege')?(v.length===3?updates[table].includes(v[2]):true):
   policy.runtimeSequences('0037').includes(table)?v[2]==='USAGE':rights[table].includes(v[2]),grantable:false};
  change(q,v,r);return [r];};
 sql.unsafe=async q=>{calls.push(q);return [];};sql.calls=calls;return sql;
}
test('minimum table, column and sequence grants; no immutable UPDATE, target DELETE, DDL or grant option',async()=>{
 const sql=grantsSql();await policy.grantTrackerRuntime(sql,undefined,'0037');const grants=sql.calls.filter(q=>q.startsWith('grant '));
 assert(grants.includes('grant SELECT,INSERT,UPDATE,DELETE on table public.research_milestone_templates to thesishs_preview_runtime'));
 assert(grants.includes('grant update (invalidated_at,invalidation_reason) on table public.research_clearances to thesishs_preview_runtime'));
 assert(grants.includes('grant update (revoked_by,revoked_at) on table public.research_adviser_designations to thesishs_preview_runtime'));
 assert(grants.includes('grant update (ended_by,ended_at) on table public.research_group_adviser_assignments to thesishs_preview_runtime'));
 assert(grants.every(q=>!(/\bALL\b|TRUNCATE|WITH GRANT OPTION/i.test(q))));
 for(const change of [(q,v,r)=>{if(v[1]==='public.academic_evaluation_results'&&v[2]==='UPDATE')r.allowed=true;},
  (q,v,r)=>{if(v[1]==='public.research_clearances'&&v[2]==='remarks')r.allowed=true;},
  (q,v,r)=>{if(v[1]==='public.research_adviser_designations'&&v[2]==='adviser_id')r.allowed=true;},
  (q,v,r)=>{if(v[1]==='public.announcement_targets'&&v[2]==='DELETE')r.allowed=true;},
  (q,v,r)=>{if(q.includes('as elevated'))r.elevated=true;},(q,v,r)=>{if(q.includes('as allowed'))r.grantable=true;}])
  await assert.rejects(()=>policy.verifyTrackerRuntime(grantsSql(change),true,undefined,'0037'));
 // Table DELETE is not a Draft policy. Both application guards and reference checks remain unchanged.
 const repo=fs.readFileSync('lib/repositories/research-milestone-template.repository.ts','utf8');
 const service=fs.readFileSync('lib/services/research-milestone-template.service.ts','utf8');
 assert(repo.includes('currentMainAdviserPredicate'));assert(repo.includes('row.lifecycleState !== "Draft"'));
 assert(repo.includes('if (paper || milestone)'));assert(repo.includes('tx.delete(templates)'));
 assert(service.includes('repository.withOwner'));assert(service.includes('row.lifecycleState !== "Draft"'));
});

test('0037 preservation, backup binding and independent readback reject data, sequence and catalog drift',async()=>{
 const before=state(30),after=state(38);policy.verifyTrackerPreservation(before,after,'0037');
 for(const change of [s=>s.preservedData='unexpected sequence/data/catalog change',s=>s.ledgerSequence.last_value='39',s=>s.ledger[30].id=99,
  s=>s.retirement.coIds=[],s=>s.retirement.readers.hash='lost',s=>s.retirement.co.hash='changed',s=>s.retirement.input='changed']) {
  const bad=structuredClone(after);change(bad);assert.throws(()=>policy.verifyTrackerPreservation(before,bad,'0037'));
 }
 let reads=0,writes=0;const approval={execute:true,source:pins.hash,target:before.target};
 const io={inspect:async reference=>{if(reads++)assert.equal(reference,after);return reads===1?before:after;},apply:async()=>{writes++;return after;}};
 assert.equal((await execution.upgradeTracker(io,approval,'0037')).after.entries,38);assert.equal(writes,1);assert.equal(reads,2);
 reads=0;writes=0;await assert.rejects(()=>execution.upgradeTracker({...io,apply:async()=>{writes++;throw Error('uncertain');}},approval,'0037'),/unconfirmed/);assert.equal(writes,1);assert.equal(reads,2);
 const archive=Buffer.concat([Buffer.from('PGDMP'),Buffer.alloc(1100)]),now=2e6;
 const record={scope:'preview-tracker-0037-backup',version:1,source:pins.hash,target:before.target,catalog:before.catalog,preservedData:before.preservedData,
  projectRef:'cbkplqkkjuoglpimwmib',cluster:'7678069749886157684',database:'postgres',databaseOid:'5',archiveSha256:source.trackerBytes(archive),
  verifiedAt:new Date(now).toISOString(),ledger:before.ledger,ledgerSequence:before.ledgerSequence,tables:Object.values(pins.before.tables).map(t=>t.name).sort(),
  inventoryVerified:true,fullArchiveDecoded:true,privateStorageVerified:true,ownershipVerified:true,privilegesRecorded:true,ledgerIncluded:true,sequencesIncluded:true,
  immutableTriggersVerified:true,noTruncateTriggersVerified:true,restoreTested:false};
 execution.verifyTrackerBackup(record,archive,before,now,'0037');
 for(const change of [r=>r.scope='preview-tracker-0033-backup',r=>r.preservedData='different retirement input',r=>r.source='wrong',r=>r.fullArchiveDecoded=false]) {
  const bad=structuredClone(record);change(bad);assert.throws(()=>execution.verifyTrackerBackup(bad,archive,before,now,'0037'));
 }
});
