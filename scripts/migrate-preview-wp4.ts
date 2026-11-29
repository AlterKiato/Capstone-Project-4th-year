// Explicit guarded WP4 operator. Importing never loads credentials or opens a connection.
import { readFileSync, statSync } from "node:fs";
import { isAbsolute } from "node:path";
import { parse } from "dotenv";
import postgres from "postgres";
import { databaseConfiguration } from "@/lib/db/config";
import { privateFile } from "./upload-acceptance-safety";
import { coEvaluationMigrationSource, wp4MigrationSource, verifyWp4Ledger } from "./preview-migration-source";
import { verifyWp4Target } from "./preview-wp4";
import { applyPreviewMigrations } from "./initialize-preview-database";
import { inspectWp4State, grantWp4Runtime, verifyWp4Transition, readWp4Backup, upgradeWp4, verifyWp4Preservation } from "./preview-wp4-execution";
import { previewFailure } from "./preview-initialization";

export function wp4Arguments(args: string[], interactive = false) {
    const [mode, ...pairs] = args;
    if (!["--inspect", "--execute"].includes(mode) || pairs.length % 2) throw new Error("WP4 arguments refused.");
    const options = new Map<string, string>();
    const keys = ["--profile", "--confirm-target", "--confirm-source", "--confirm-data-api-disabled", "--confirm-quiet-window", "--backup-evidence", "--confirm-backup"];
    for (let i=0; i<pairs.length; i+=2) {
        if (!keys.includes(pairs[i]) || options.has(pairs[i]) || !pairs[i+1]) throw new Error("WP4 arguments refused.");
        options.set(pairs[i],pairs[i+1]);
    }
    if (!isAbsolute(options.get("--profile") ?? "")) throw new Error("WP4 private profile required.");
    if (mode === "--inspect" ? options.size !== 1 : options.size !== 7 || !interactive ||
        options.get("--confirm-data-api-disabled") !== "yes" || options.get("--confirm-quiet-window") !== "yes" ||
        !isAbsolute(options.get("--backup-evidence") ?? "") ||
        !["--confirm-target", "--confirm-source", "--confirm-backup"].every(k => /^[a-f0-9]{64}$/.test(options.get(k) ?? "")))
        throw new Error("WP4 execution approval refused.");
    return { execute: mode === "--execute", options };
}

export async function main(args = process.argv.slice(2)) {
    let stage = "arguments";
    let writer: postgres.Sql | undefined;
    let executionBegan = false;
    try {
        const { execute, options } = wp4Arguments(args, !!process.stdin.isTTY && !!process.stdout.isTTY);
        stage = "reviewed source";
        const source = wp4MigrationSource();
        if (execute && options.get("--confirm-source") !== source.hash) throw new Error("WP4 source refused.");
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
        const inspect = async () => {
            const reader = connect(true);
            try {
                return await reader.begin("isolation level repeatable read read only", async tx => {
                    await tx`set local search_path=pg_catalog,public`;
                    const [mode] = await tx`select current_setting('transaction_read_only') as read_only`;
                    if (mode.read_only !== "on") throw new Error("Read-only inspection required.");
                    return inspectWp4State(tx as unknown as postgres.Sql, config);
                });
            } finally { await reader.end({timeout:2}); }
        };
        if (!execute) {
            const state = await inspect();
            console.log(JSON.stringify({...state, pendingMigrations: state.ledger.length === 24 ? source.pendingTags : [], executionBegan:false}));
            return;
        }
        const result = await upgradeWp4({inspect, apply: async before => {
            stage = "private backup verification";
            readWp4Backup(options.get("--backup-evidence")!, options.get("--confirm-backup")!, before);
            writer = connect(false);
            return writer.begin(async tx => {
                await tx`set local search_path=public`;
                await tx`select pg_advisory_xact_lock(1296388937,15)`;
                await tx`lock table drizzle.__drizzle_migrations in share row exclusive mode`;
                const tables = Object.values(coEvaluationMigrationSource().snapshot.tables).map((t:unknown) => (t as {name:string}).name).sort();
                for (const table of tables) await tx`lock table ${tx(`public.${table}`)} in share mode`;
                const current = await inspectWp4State(tx as unknown as postgres.Sql, config);
                verifyWp4Ledger(current.ledger,24);
                if (current.target !== before.target || current.catalog !== before.catalog || current.preservedData !== before.preservedData || current.oldColumnAcl !== before.oldColumnAcl)
                    throw new Error("WP4 locked baseline changed.");
                readWp4Backup(options.get("--backup-evidence")!, options.get("--confirm-backup")!, current);
                executionBegan = true; stage = "migration transaction";
                await applyPreviewMigrations(tx, writer!.options, "wp4");
                await grantWp4Runtime(tx as unknown as postgres.Sql);
                await verifyWp4Transition(tx as unknown as postgres.Sql);
                const after = await inspectWp4State(tx as unknown as postgres.Sql, config);
                verifyWp4Preservation(before,after);
                stage = "commit and independent durable verification";
                return after;
            });
        }}, {execute:true, target:options.get("--confirm-target")!, source:options.get("--confirm-source")!});
        console.log(JSON.stringify({result,executionBegan,independentlyVerified:true}));
    } catch (error) {
        process.exitCode = 1;
        console.error(JSON.stringify({ stage, executionBegan, durableInspectionRequired:executionBegan, error: previewFailure(error) }));
    } finally {
        try { await writer?.end({timeout:2}); }
        catch { process.exitCode=1; console.error(JSON.stringify({stage:"connection close",executionBegan,durableInspectionRequired:executionBegan})); }
    }
}
if (process.argv[1]?.replaceAll("\\", "/").endsWith("/migrate-preview-wp4.ts")) void main();
