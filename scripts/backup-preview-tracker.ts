// Preparation only until a separately authorized interactive --create invocation.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, existsSync, statSync, realpathSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { execFileSync } from "node:child_process";
import { parse } from "dotenv";
import postgres from "postgres";
import { databaseConfiguration } from "@/lib/db/config";
import { privateFile } from "./upload-acceptance-safety";
import { trackerSource, trackerBytes, type TrackerRange } from "./preview-tracker-source";
import { inspectTrackerState } from "./preview-tracker";
import { verifyTrackerArchive, readTrackerBackup } from "./preview-tracker-execution";
export async function main(args=process.argv.slice(2)) {
    let client:postgres.Sql|undefined;
    try {
        let range: TrackerRange = "0030";
        const through = args.indexOf("--through");
        if (through !== -1) { assert(through % 2 === 1 && ["0033", "0037"].includes(args[through + 1])); range = args[through + 1] as TrackerRange; args = [...args]; args.splice(through, 2); }
        assert(args[0]==="--create"&&process.stdin.isTTY&&process.stdout.isTTY);
        const keys=["--profile","--service-file","--password-file","--ca-file","--directory","--pg-bin","--confirm-target","--confirm-source","--confirm-quiet-window"];
        const opts=new Map<string,string>();assert.equal(args.length,1+keys.length*2);
        for(let i=1;i<args.length;i+=2){assert(keys.includes(args[i])&&!opts.has(args[i])&&args[i+1]);opts.set(args[i],args[i+1]);}
        assert.equal(opts.get("--confirm-source"),trackerSource(range).hash);assert.equal(opts.get("--confirm-quiet-window"),"yes");
        const profile=privateFile(opts.get("--profile")!),service=privateFile(opts.get("--service-file")!),password=privateFile(opts.get("--password-file")!),ca=privateFile(opts.get("--ca-file")!);
        assert(statSync(profile).size<=65536);const config=databaseConfiguration({...process.env,...parse(readFileSync(profile))},"operator");
        assert.equal(config.options.ssl&&typeof config.options.ssl==="object"?(config.options.ssl as {ca?:string}).ca:undefined,readFileSync(ca,"utf8"));
        const directory=opts.get("--directory")!;assert(isAbsolute(directory));privateFile(join(directory,"owner.json"));
        const marker=JSON.parse(readFileSync(join(directory,"owner.json"),"utf8"));assert.equal(marker.scope,`preview-tracker-${range}-backup`);assert.equal(marker.source,trackerSource(range).hash);assert.equal(marker.target,opts.get("--confirm-target"));
        const binary=realpathSync(opts.get("--pg-bin")!);assert(isAbsolute(binary));
        const dump=join(binary,process.platform==="win32"?"pg_dump.exe":"pg_dump"),restore=join(binary,process.platform==="win32"?"pg_restore.exe":"pg_restore");
        const env={NODE_ENV:process.env.NODE_ENV,PATH:process.env.PATH,SystemRoot:process.env.SystemRoot,TEMP:process.env.TEMP,PGSERVICEFILE:service,PGPASSFILE:password,PGSERVICE:"tracker-preview-operator",PGSSLMODE:"verify-full",PGSSLROOTCERT:ca};
        const run=(file:string,argv:string[])=>execFileSync(file,argv,{env,windowsHide:true,encoding:"utf8",timeout:60000,maxBuffer:16*1024*1024});
        assert.match(run(dump,["--version"]),/PostgreSQL\) 18\./);assert.match(run(restore,["--version"]),/PostgreSQL\) 18\./);
        const archive=join(directory,"tracker-0029.backup"),receipt=join(directory,"receipt.json");assert(!existsSync(archive)&&!existsSync(receipt));
        client=postgres(config.url,{...config.options,max:1,onnotice:()=>{},connection:{...config.options.connection,default_transaction_read_only:true,statement_timeout:10000,lock_timeout:3000}});
        const inspect=()=>client!.begin("isolation level repeatable read read only",tx=>inspectTrackerState(tx as unknown as postgres.Sql,config,false,range));
        const before=await inspect();assert.equal(before.entries,30);assert.equal(before.target,opts.get("--confirm-target"));
        writeFileSync(archive,"",{flag:"wx",mode:0o600});privateFile(archive);
        run(dump,[`--host=${config.endpoint.host}`,`--port=${config.endpoint.port}`,`--username=${config.endpoint.user}`,`--dbname=${config.endpoint.database}`,"--no-password","--schema=public","--schema=drizzle","--format=custom","--lock-wait-timeout=3s",`--file=${archive}`]);
        assert(statSync(archive).size<=64*1024*1024);
        verifyTrackerArchive(run(restore,["--list",archive]),run(restore,["--schema-only","--file=-",archive]),range);run(restore,["--file=NUL",archive]);
        const after=await inspect();assert.equal(after.catalog,before.catalog);assert.equal(after.preservedData,before.preservedData);assert.deepEqual(after.ledgerSequence,before.ledgerSequence);
        const record={scope:`preview-tracker-${range}-backup`,version:1,source:trackerSource(range).hash,target:before.target,catalog:before.catalog,preservedData:before.preservedData,
            projectRef:"cbkplqkkjuoglpimwmib",cluster:"7678069749886157684",database:"postgres",databaseOid:"5",archivePath:archive,archiveSha256:trackerBytes(readFileSync(archive)),
            pgRestorePath:restore,pgRestoreSha256:trackerBytes(readFileSync(restore)),ledger:before.ledger,ledgerSequence:before.ledgerSequence,tables:Object.values(trackerSource(range).before.tables).map(t=>(t as {name:string}).name).sort(),
            verifiedAt:new Date().toISOString(),inventoryVerified:true,fullArchiveDecoded:true,privateStorageVerified:true,ownershipVerified:true,privilegesRecorded:true,
            ledgerIncluded:true,sequencesIncluded:true,immutableTriggersVerified:true,noTruncateTriggersVerified:true,restoreTested:false};
        writeFileSync(receipt,JSON.stringify(record,null,2),{flag:"wx",mode:0o600});readTrackerBackup(receipt,record.archiveSha256,before,range);
        console.log(JSON.stringify({result:"backup-validated-not-restored",archiveSha256:record.archiveSha256,receipt,verifiedAt:record.verifiedAt}));
    } catch {process.exitCode=1;console.error("Tracker backup unconfirmed; retain private artifacts and inspect before any further operation.");}
    finally{await client?.end({timeout:2});}
}
if(process.argv[1]?.replaceAll("\\","/").endsWith("/backup-preview-tracker.ts"))void main();
