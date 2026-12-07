// Explicit guarded Tracker operator. Importing never loads credentials or opens a connection.
import { readFileSync, statSync } from "node:fs";
import { isAbsolute } from "node:path";
import { parse } from "dotenv";
import postgres from "postgres";
import { databaseConfiguration } from "@/lib/db/config";
import { privateFile } from "./upload-acceptance-safety";
import { trackerSource, verifyTrackerLedger, type TrackerRange } from "./preview-tracker-source";
import { verifyWp4Target } from "./preview-wp4";
import { applyTrackerMigration, readTrackerBackup, upgradeTracker } from "./preview-tracker-execution";
import { inspectTrackerState, grantTrackerRuntime, verifyTrackerTransition, verifyTrackerPreservation } from "./preview-tracker";
import { previewFailure } from "./preview-initialization";

export function trackerArguments(args: string[], interactive = false) {
    const [mode, ...pairs] = args;
    let range: TrackerRange = "0030";
    const through = pairs.indexOf("--through");
    if (through !== -1) {
        if (through % 2 || !["0033", "0037"].includes(pairs[through + 1])) throw new Error("Tracker range refused.");
        range = pairs[through + 1] as TrackerRange; pairs.splice(through, 2);
    }
    if (mode === "--prepare" && range !== "0030" && !pairs.length) return {execute: false, prepare: true, range, options: new Map<string, string>()};
    if (!["--inspect", "--execute"].includes(mode) || pairs.length % 2) throw new Error("Tracker arguments refused.");
    const options = new Map<string, string>();
    const keys = ["--profile", "--confirm-target", "--confirm-source", "--confirm-data-api-disabled", "--confirm-quiet-window", "--backup-evidence", "--confirm-backup", "--confirm-older-writers-excluded"];
    for (let i=0; i<pairs.length; i+=2) {
        if (!keys.includes(pairs[i]) || options.has(pairs[i]) || !pairs[i+1]) throw new Error("Tracker arguments refused.");
        options.set(pairs[i],pairs[i+1]);
    }
    if (!isAbsolute(options.get("--profile") ?? "")) throw new Error("Tracker private profile required.");
    if (mode === "--inspect" ? options.size !== 1 : options.size !== 8 || !interactive ||
        options.get("--confirm-data-api-disabled") !== "yes" || options.get("--confirm-quiet-window") !== "yes" || options.get("--confirm-older-writers-excluded") !== "yes" ||
        !isAbsolute(options.get("--backup-evidence") ?? "") ||
        !["--confirm-target", "--confirm-source", "--confirm-backup"].every(k => /^[a-f0-9]{64}$/.test(options.get(k) ?? "")))
        throw new Error("Tracker execution approval refused.");
    return { execute: mode === "--execute", prepare: false, range, options };
}

export async function main(args = process.argv.slice(2)) {
    let stage = "arguments";
    let writer: postgres.Sql | undefined;
    let executionBegan = false;
    try {
        const { execute, prepare, range, options } = trackerArguments(args, !!process.stdin.isTTY && !!process.stdout.isTTY);
        stage = "reviewed source";
        const source = trackerSource(range);
        if (prepare) {
            console.log(JSON.stringify({mode: "offline-preparation-only", range, predecessorEntries: 30, expectedEntries: source.end, source: source.hash,
                pendingMigrations: source.migrations.slice(30).map((m, i) => ({index: i + 30, hash: m.hash, timestamp: m.folderMillis})),
                finalReleasePin: false, executionBegan: false})); return;
        }
        if (execute && options.get("--confirm-source") !== source.hash) throw new Error("Tracker source refused.");
        stage = "private configuration";
        const profile = privateFile(options.get("--profile")!);
        if (statSync(profile).size > 65536) throw new Error("Profile refused.");
        const config = databaseConfiguration({ ...process.env, ...parse(readFileSync(profile)) }, "operator");
        verifyWp4Target(config);
        stage = "read-only inspection";
        const connect = (readOnly: boolean) => postgres(config.url, {
            ...config.options, max: 1, onnotice: () => {},
            connection: { ...config.options.connection, ...(readOnly ? {default_transaction_read_only: true} : {}),
                statement_timeout: 10000, lock_timeout: 3000, idle_in_transaction_session_timeout: 30000 },
        });
        const inspect = async (reference?: Awaited<ReturnType<typeof inspectTrackerState>>) => {
            const reader = connect(true);
            try {
                return await reader.begin("isolation level repeatable read read only", async tx => {
                    await tx`set local search_path=pg_catalog,public`;
                    const [mode] = await tx`select current_setting('transaction_read_only') as read_only`;
                    if (mode.read_only !== "on") throw new Error("Read-only inspection required.");
                    return inspectTrackerState(tx as unknown as postgres.Sql, config, false, range, reference?.retirement);
                });
            } finally { await reader.end({timeout:2}); }
        };
        if (!execute) {
            const state = await inspect();
            console.log(JSON.stringify({...state, pendingMigrations: state.ledger.length === 30 ? source.migrations.slice(30).map((_, i) => i + 30) : [], executionBegan:false, requiresCommittedCatalogReceipt:!state.canonicalVerified}));
            return;
        }
        const result = await upgradeTracker({inspect, apply: async before => {
            stage = "private backup verification";
            readTrackerBackup(options.get("--backup-evidence")!, options.get("--confirm-backup")!, before, range);
            writer = connect(false);
            return writer.begin(async tx => {
                await tx`set local search_path=public`;
                await tx`select pg_advisory_xact_lock(1296388937,15)`;
                await tx`lock table drizzle.__drizzle_migrations in share row exclusive mode`;
                const tables = Object.values(source.before.tables).map((t:unknown) => (t as {name:string}).name).sort();
                for (const table of tables) await tx`lock table ${tx(`public.${table}`)} in share mode`;
                const current = await inspectTrackerState(tx as unknown as postgres.Sql, config, false, range);
                verifyTrackerLedger(current.ledger,30,range);
                if (current.target !== before.target || current.catalog !== before.catalog || current.preservedData !== before.preservedData)
                    throw new Error("Tracker locked baseline changed.");
                readTrackerBackup(options.get("--backup-evidence")!, options.get("--confirm-backup")!, current, range);
                executionBegan = true; stage = "migration transaction";
                await applyTrackerMigration(tx, writer!.options, range);
                await grantTrackerRuntime(tx as unknown as postgres.Sql, undefined, range);
                await verifyTrackerTransition(tx as unknown as postgres.Sql, range);
                const after = await inspectTrackerState(tx as unknown as postgres.Sql, config, true, range, before.retirement);
                verifyTrackerPreservation(before,after,range);
                stage = "commit and independent durable verification";
                return after;
            });
        }}, {execute:true, target:options.get("--confirm-target")!, source:options.get("--confirm-source")!}, range);
        console.log(JSON.stringify({...result,executionBegan,independentlyVerified:true}));
    } catch (error) {
        process.exitCode = 1;
        console.error(JSON.stringify({ stage, executionBegan, durableInspectionRequired:executionBegan, error: previewFailure(error) }));
    } finally {
        try { await writer?.end({timeout:2}); }
        catch { process.exitCode=1; console.error(JSON.stringify({stage:"connection close",executionBegan,durableInspectionRequired:executionBegan})); }
    }
}
if (process.argv[1]?.replaceAll("\\", "/").endsWith("/migrate-preview-tracker.ts")) void main();
