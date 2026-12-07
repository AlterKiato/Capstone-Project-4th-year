import assert from "node:assert/strict";
import type postgres from "postgres";
import { readFileSync, statSync, realpathSync, lstatSync } from "node:fs";
import { isAbsolute } from "node:path";
import { execFileSync } from "node:child_process";
import { drizzle } from "drizzle-orm/postgres-js";
import { PgDialect } from "drizzle-orm/pg-core";
import { privateFile } from "./upload-acceptance-safety";
import { trackerSource, trackerBytes, verifyTrackerLedger, type TrackerRange } from "./preview-tracker-source";
import { verifyTrackerPreservation, type TrackerState } from "./preview-tracker";

export async function applyTrackerMigration(tx: postgres.TransactionSql, options: postgres.Sql["options"], range: TrackerRange = "0030") {
    const source = trackerSource(range);
    verifyTrackerLedger(await tx`select id,hash,created_at::text as created_at from drizzle.__drizzle_migrations order by created_at,id`,30,range);
    const nested = new Proxy(tx,{get(target,key){if(key==="options")return options;return key==="begin"?target.savepoint.bind(target):Reflect.get(target,key);}});
    const database=drizzle(nested as unknown as postgres.Sql);
    const session=database._.session as unknown as Parameters<PgDialect["migrate"]>[1];
    await new PgDialect().migrate(source.migrations.slice(30,source.end),session,{migrationsFolder:"db/migrations"});
}
export function verifyTrackerBackup(record: unknown, archive: Buffer, before: TrackerState, now=Date.now(), range: TrackerRange = "0030") {
    verifyTrackerLedger(before.ledger,30,range); const r=record as Record<string,unknown>;
    const when=typeof r?.verifiedAt==="string"?Date.parse(r.verifiedAt):NaN;
    assert(r&&r.scope===`preview-tracker-${range}-backup`&&r.version===1);
    assert.equal(r.source,trackerSource(range).hash);assert.equal(r.target,before.target);assert.equal(r.catalog,before.catalog);assert.equal(r.preservedData,before.preservedData);
    assert.equal(r.projectRef,"cbkplqkkjuoglpimwmib");assert.equal(r.cluster,"7678069749886157684");assert.equal(r.database,"postgres");assert.equal(r.databaseOid,"5");
    assert.equal(r.archiveSha256,trackerBytes(archive));assert(archive.length>1024&&archive.length<=64*1024*1024&&archive.subarray(0,5).toString()==="PGDMP");
    assert(Number.isFinite(when)&&when<=now&&now-when<=900000);
    assert.deepEqual(r.ledger,before.ledger);assert.deepEqual(r.ledgerSequence,before.ledgerSequence);
    assert.deepEqual(r.tables,Object.values(trackerSource(range).before.tables).map(t=>(t as {name:string}).name).sort());
    for(const key of ["inventoryVerified","fullArchiveDecoded","privateStorageVerified","ownershipVerified","privilegesRecorded","ledgerIncluded","sequencesIncluded","immutableTriggersVerified","noTruncateTriggersVerified"])assert.equal(r[key],true);
    assert.equal(r.restoreTested,false);return trackerBytes(archive);
}
export function verifyTrackerArchive(inventory:string,schema:string, range: TrackerRange = "0030") {
    const before=trackerSource(range).before;
    const tables=[...Object.values(before.tables).map(t=>`public ${(t as {name:string}).name}`),"drizzle __drizzle_migrations"];
    const sequences=[...Object.values(before.tables).flatMap(t=>{const row=t as {name:string;columns:Record<string,{type:string}>};return Object.entries(row.columns).filter(([,c])=>c.type==="serial").map(([c])=>`public ${row.name}_${c}_seq`);}),"drizzle __drizzle_migrations_id_seq"];
    for(const name of tables)for(const kind of ["TABLE","TABLE DATA"])assert(new RegExp(`\\b${kind} ${name}\\b`).test(inventory),`${kind} ${name}`);
    for(const name of sequences)for(const kind of ["SEQUENCE","SEQUENCE SET"])assert(new RegExp(`\\b${kind} ${name}\\b`).test(inventory),`${kind} ${name}`);
    const expected=new Set([...tables.map(n=>"TABLE:"+n.replace(" ",".")),...sequences.map(n=>"SEQUENCE:"+n.replace(" ","."))]),seen=new Set<string>();
    for(const line of schema.split(/\r?\n/).filter(l=>/\bOWNER\s+TO\b/i.test(l))){
        const m=/^ALTER (TABLE|SEQUENCE) ([a-z_][a-z0-9_]*|"[a-z_][a-z0-9_]*")\.([a-z_][a-z0-9_]*|"[a-z_][a-z0-9_]*") OWNER TO (?:thesishs_preview_operator|"thesishs_preview_operator");$/.exec(line.trim());
        // Immutable function ownership is also expected, independently verified by source catalog.
        if(/^ALTER FUNCTION public\.prevent_submission_evaluation_mutation\(\) OWNER TO (?:thesishs_preview_operator|"thesishs_preview_operator");$/.test(line.trim()))continue;
        if (/^ALTER SCHEMA public OWNER TO (?:pg_database_owner|postgres|thesishs_preview_operator);$/.test(line.trim()) || /^ALTER SCHEMA drizzle OWNER TO thesishs_preview_operator;$/.test(line.trim())) continue;
        assert(m,"Unexpected backup ownership");const name=m[1]+":"+m[2].replaceAll('"','')+"."+m[3].replaceAll('"','');assert(expected.has(name)&&!seen.has(name));seen.add(name);
    }
    assert.equal(seen.size,expected.size);
    // Exact names/definitions are verified against source by the catalog gate;
    // require every source-defined immutable/no-truncate trigger in archive SQL too.
    const migration=trackerSource(range).migrations[22].sql.join("\n")+trackerSource(range).migrations[23].sql.join("\n");
    const expectedTriggers=Array.from(migration.matchAll(/CREATE TRIGGER\s+"?([a-z_][a-z0-9_]*)"?/gi),m=>m[1]).sort();
    const archivedTriggers=Array.from(schema.matchAll(/CREATE TRIGGER\s+"?([a-z_][a-z0-9_]*)"?/gi),m=>m[1]).sort();
    assert.equal(expectedTriggers.length,6);assert.deepEqual(archivedTriggers,expectedTriggers);
    assert(/GRANT |REVOKE /.test(schema),"Backup must retain ACL statements");
    return {tables:tables.length,sequences:sequences.length};
}
export function readTrackerBackup(path:string,hash:string,before:TrackerState, range: TrackerRange = "0030") {
    const file=privateFile(path);assert(statSync(file).size<=65536);const record=JSON.parse(readFileSync(file,"utf8"));
    const archive=privateFile(record.archivePath);assert(statSync(archive).size<=64*1024*1024);const bytes=readFileSync(archive);
    assert.equal(verifyTrackerBackup(record,bytes,before,Date.now(),range),hash);
    assert(isAbsolute(record.pgRestorePath));const restore=realpathSync(record.pgRestorePath);
    assert(!lstatSync(record.pgRestorePath).isSymbolicLink()&&statSync(restore).isFile()&&/pg_restore(?:\.exe)?$/i.test(restore));
    assert.equal(trackerBytes(readFileSync(restore)),record.pgRestoreSha256);
    const run=(args:string[])=>execFileSync(restore,args,{encoding:"utf8",windowsHide:true,timeout:60000,maxBuffer:16*1024*1024});
    const inventory=run(["--list",archive]),schema=run(["--schema-only","--file=-",archive]);
    run(["--file=NUL",archive]); // decode all payloads, no connection and no restore
    verifyTrackerArchive(inventory,schema,range);return hash;
}
export async function upgradeTracker(io:{inspect(reference?:TrackerState):Promise<TrackerState>;apply(before:TrackerState):Promise<TrackerState>},approval:{execute:boolean;target:string;source:string}, range: TrackerRange = "0030") {
    assert(approval.execute);assert.equal(approval.source,trackerSource(range).hash);
    const before=await io.inspect();verifyTrackerLedger(before.ledger,30,range);assert(before.canonicalVerified);assert.equal(before.target,approval.target);
    let committed:TrackerState;
    try{committed=await io.apply(before);assert(committed.canonicalVerified);verifyTrackerPreservation(before,committed,range);}
    catch{try{await io.inspect();}catch{/* one independent inspection, never replay */}throw new Error("Tracker execution unconfirmed; inspect durable state before any further operation.");}
    let durable:TrackerState;
    try {durable=await io.inspect(committed);verifyTrackerPreservation(before,durable,range);assert.equal(durable.catalog,committed.catalog);}
    catch {throw new Error("Tracker execution unconfirmed; inspect durable state before any further operation.");}
    return {result:`upgraded-tracker-${range}-confirmed`,before,after:durable};
}
