// Separate 30/31 contract. Historical reviewedSources is deliberately unchanged.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { readMigrationFiles } from "drizzle-orm/migrator";
export const TRACKER_SQL = "e10bbae7847f22894fc6552f1bf52f750757a61cb445958c465d2b5cf4e6e468";
export const TRACKER_SNAPSHOT = "b6678600701b2ebd62d0372ad618d86f98928fd130824770411b68f0613fa294";
export const TRACKER_JOURNAL = "1522633b7903c884f0e80d8cea0467ce997293bbefeb31534bdad1d2a3e02563";
export const TRACKER_ARTIFACTS = "850d185b017105c96041c2e2b364961ed57de8a2fd7af1fdc5cb02ecc262aa94";
export const TRACKER_SOURCE = "0e947b9be0e7f086f08d3d30ff7f549d55f650a76f02387e3b3fa934c20b8ff5";
export const trackerDigest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
export const trackerBytes = (value: Buffer | string) => createHash("sha256").update(value).digest("hex");
export const TRACKER_RIGHTS = {
    research_milestone_templates: ["SELECT", "INSERT", "UPDATE"],
    research_milestone_template_requirements: ["SELECT", "INSERT", "DELETE"],
    research_milestone_verification_attempts: ["SELECT", "INSERT", "UPDATE"],
} as const;
export const TRACKER_SEQUENCES = Object.keys(TRACKER_RIGHTS).map(name => `${name}_id_seq`);
export type TrackerLedger = { id: number; hash: string; created_at: string }[];
export type TrackerRange = "0030" | "0033" | "0037";
// Reviewed migration preparation, not a final application commit or permission to execute.
const RELEASE_ARTIFACTS = "b63cd012f315640d0a39edbc5c9aeb9810ea040167258ed06302ee656eb3f709";
const RELEASE_SOURCE = "67cbdf681e9e1d173cdf361c2289efc55295b0574d3fa65c315c14f405a30709";
export function trackerSource(range: TrackerRange = "0030") {
    assert(["0030", "0033", "0037"].includes(range));
    if (range === "0033" || range === "0037") return releaseSource(range);
    const journalBytes = readFileSync("db/migrations/meta/_journal.json"), journal = JSON.parse(journalBytes.toString("utf8"));
    assert.equal(trackerBytes(journalBytes), TRACKER_JOURNAL);
    assert.equal(journal.entries.length, 31);
    const paths = journal.entries.flatMap((e: { tag: string }, i: number) => [`db/migrations/${e.tag}.sql`, `db/migrations/meta/${String(i).padStart(4, "0")}_snapshot.json`]).concat(["db/migrations/meta/_journal.json"]).sort();
    assert.equal(trackerDigest(paths.map((path: string) => ({ path, sha256: trackerBytes(readFileSync(path)) }))), TRACKER_ARTIFACTS);
    assert.deepEqual(readdirSync("db/migrations").filter(n => n.endsWith(".sql")).sort(), journal.entries.map((e: { tag: string }) => `${e.tag}.sql`).sort());
    assert.equal(readdirSync("db/migrations/meta").filter(n => n.endsWith("_snapshot.json")).length, 31);
    const migrations = readMigrationFiles({ migrationsFolder: "db/migrations" });
    assert.equal(migrations.length, 31); assert.equal(migrations[30].hash, TRACKER_SQL);
    assert.equal(trackerBytes(readFileSync("db/migrations/meta/0030_snapshot.json")), TRACKER_SNAPSHOT);
    const before = JSON.parse(readFileSync("db/migrations/meta/0029_snapshot.json", "utf8"));
    const snapshot = JSON.parse(readFileSync("db/migrations/meta/0030_snapshot.json", "utf8"));
    assert.equal(snapshot.prevId, before.id);
    assert.equal(createHash("sha256").update(JSON.stringify(migrations.map(m => ({ hash: m.hash, when: m.folderMillis })))).update(readFileSync("db/migrations/meta/0030_snapshot.json")).update(journalBytes).digest("hex"), TRACKER_SOURCE);
    assert.equal(Object.keys(before.tables).length, 33); assert.equal(Object.keys(snapshot.tables).length, 36);
    return { migrations, before, snapshot, hash: TRACKER_SOURCE, end: 31 as const };
}
function releaseSource(range: "0033" | "0037") {
    const end = range === "0037" ? 38 : 34;
    const artifacts = range === "0037" ? "0f86563dab42c3a9808e2904c6d86a468c9c9e7ecac9ab36d18848272d8e0d0b" : RELEASE_ARTIFACTS;
    const hash = range === "0037" ? "f6b22539e2d08edbc5043c591c7a21b7422ff49d4070020109aac18d67f246c9" : RELEASE_SOURCE;
    const journalBytes = readFileSync("db/migrations/meta/_journal.json"), journal = JSON.parse(journalBytes.toString("utf8"));
    assert.equal(journal.entries.length, end, "Reconcile the future implementation delta before changing this contract");
    const paths = journal.entries.flatMap((e: { tag: string }, i: number) => [`db/migrations/${e.tag}.sql`, `db/migrations/meta/${String(i).padStart(4, "0")}_snapshot.json`]).concat(["db/migrations/meta/_journal.json"]).sort();
    assert.equal(trackerDigest(paths.map((path: string) => ({ path, sha256: trackerBytes(readFileSync(path)) }))), artifacts);
    assert.deepEqual(readdirSync("db/migrations").filter(n => n.endsWith('.sql')).sort(), journal.entries.map((e: {tag: string}) => `${e.tag}.sql`).sort());
    assert.equal(readdirSync("db/migrations/meta").filter(n => n.endsWith('_snapshot.json')).length, end);
    const migrations = readMigrationFiles({ migrationsFolder: "db/migrations" });
    assert.equal(migrations.length, end); assert.equal(migrations[30].hash, TRACKER_SQL);
    const before = JSON.parse(readFileSync("db/migrations/meta/0029_snapshot.json", "utf8"));
    let snapshot = before;
    for (let i = 30; i < end; i++) {
        const next = JSON.parse(readFileSync(`db/migrations/meta/${String(i).padStart(4, "0")}_snapshot.json`, "utf8"));
        assert.equal(next.prevId, snapshot.id); assert.equal(journal.entries[i].idx, i);
        assert(migrations[i].folderMillis > migrations[i - 1].folderMillis); snapshot = next;
    }
    assert.equal(createHash("sha256").update(JSON.stringify(migrations.map(m => ({hash: m.hash, when: m.folderMillis})))).update(readFileSync(`db/migrations/meta/${range}_snapshot.json`)).update(journalBytes).digest("hex"), hash);
    return {migrations, before, snapshot, hash, end: end as 34 | 38};
}
export function verifyTrackerLedger(ledger: TrackerLedger, entries: 30 | 31 | 34 | 38, range: TrackerRange = "0030") {
    const source = trackerSource(range); assert([30, source.end].includes(entries)); assert.equal(ledger.length, entries);
    for (let i = 0; i < entries; i++) {
        assert(Number.isSafeInteger(ledger[i].id) && ledger[i].id > 0);
        assert(i === 0 || ledger[i].id > ledger[i - 1].id); // Gaps after rollback are legitimate.
        assert.equal(ledger[i].hash, source.migrations[i].hash);
        assert.equal(ledger[i].created_at, String(source.migrations[i].folderMillis));
    }
}
