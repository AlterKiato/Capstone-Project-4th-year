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
export function trackerSource() {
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
    return { migrations, before, snapshot, hash: TRACKER_SOURCE };
}
export function verifyTrackerLedger(ledger: TrackerLedger, entries: 30 | 31) {
    assert([30, 31].includes(entries)); const source = trackerSource(); assert.equal(ledger.length, entries);
    for (let i = 0; i < entries; i++) {
        assert(Number.isSafeInteger(ledger[i].id) && ledger[i].id > 0);
        assert(i === 0 || ledger[i].id > ledger[i - 1].id); // Gaps after rollback are legitimate.
        assert.equal(ledger[i].hash, source.migrations[i].hash);
        assert.equal(ledger[i].created_at, String(source.migrations[i].folderMillis));
    }
}
