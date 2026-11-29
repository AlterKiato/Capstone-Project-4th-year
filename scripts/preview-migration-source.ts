import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { readMigrationFiles } from "drizzle-orm/migrator";

// Keep the exact reviewed 0000-0015 identity for legacy initialization/recovery.
// The workspace source is separately pinned; source readiness never implies database application.
export const PREVIEW_SOURCE_DIGEST = "37824a5d2df42e54df9e50ee115c6eb7d6c42a94864c99aedfb1d63b4dbf51e0";
export const WORKSPACE_SOURCE_DIGEST = "66ae30ee48e5aef8497b11015acbeb81fc339f9799eea6fe619361319385ffbc";
export const SUPERVISION_SOURCE_DIGEST = "2e914ebc46baa807051618a2dc6542ec3f859b166bf4a759fca6f7a56a35ef40";

export const PROGRESS_SOURCE_DIGEST = "9cc94f061162696564eada77af9f67f1887f57b21c3df26ec595b60eafd07001";
export const REVISION_SOURCE_DIGEST = "cb722c3a6e278f30255ae2ba6eed528cf47da9cb73692d24eec287a459480a0c";
export const EMAIL_OTP_SOURCE_DIGEST = "a23b05a91f7941d7b319bb34d8662d282116132ce9ae97c62e68c1b65f223f30";
export const EVALUATION_TEMPLATE_SOURCE_DIGEST = "d560ec745f5fdd4786f43c94f0bce456a4e7e7728f7aff206fd7b2642c7c780c";

export const SUBMISSION_EVALUATION_SOURCE_DIGEST = "43ee2f88850c7b5f360bd9f49565f5107da5fd1ab55734abd92e4718f9706c52";
export const CO_EVALUATION_SOURCE_DIGEST = "f0140057433afdfb912e6da5d785086d16872eb2197de084b7e5e6ed49379f16";
export const WP4_SOURCE_DIGEST = "40507033e232ffc0bc76ffa657ba97aac5d382a57fa0a13466cb2d4abc677ac9";
// These intermediate artifacts are source pins, not permission to inspect/execute partial upgrades.
const WP4_ARTIFACTS = [
    ["0024_group_leadership", "fc52e22d85591afbba214d013c63194302cc3d6a7b0cf8797e5188cec7d11bbd", "5fb38a8a6e77394c496b8053b0c719ac727b8ed2fae69c11962f878bcac0a416"],
    ["0025_group_messages", "396a4e834f22f79203c30c44737a7874f0cf654854970913c959f0f30b93f4f3", "ab06e2f2b1c1496172bbded4baece21d9f6703ff5d16bea9c0dca5f289828759"],
    ["0026_group_message_read_states", "23ede5ac127ff0f6e3a91cfce73f9161cde921b1419b77008c362d08804d8af9", "0c92f9219b8511d092c50eb664a288d5bd31d151d4b04c54ed332f7459e6ee56"],
    ["0027_google_auth", "41e04fb53445c5cde83454038a596fe6b97f95a46a7493e96f516bdc6b5781e9", "1af9eb3b344485ddb3113d50c06ef29555be79443630aa61c807a036992a8f0c"],
    ["0028_student_institution_confirmation", "c472445bb5e3c2e58d22c49fc3abfa91b912b361efb54d439756304827726b9e", "e48c204dfae9f2cdd1c9feedfcd9e9e254747b676a817359aa09e2e534f79212"],
    ["0029_academic_sections", "d3e8a6c3fd3fc055795d6af6b29c476a6abe68292c926310aea79798d9ff493a", "9e7422648ac7ddb3d1de6ef0a9d9c4ba06b72ba8dc8670e131fd7c7c1ee76b13"],
] as const;

function reviewedSources() {
    const migrations = readMigrationFiles({ migrationsFolder: "db/migrations" });
    const baselineSnapshot = readFileSync("db/migrations/meta/0015_snapshot.json");
    const workspaceSnapshot = readFileSync("db/migrations/meta/0016_snapshot.json");
    const progressSnapshot = readFileSync("db/migrations/meta/0018_snapshot.json");
    const revisionSnapshot = readFileSync("db/migrations/meta/0019_snapshot.json");
    const otpSnapshot = readFileSync("db/migrations/meta/0020_snapshot.json");
    const evaluationSnapshot = readFileSync("db/migrations/meta/0022_snapshot.json");
    const coEvaluationSnapshot = readFileSync("db/migrations/meta/0023_snapshot.json");
    const templateSnapshot = readFileSync("db/migrations/meta/0021_snapshot.json");
    const supervisionSnapshot = readFileSync("db/migrations/meta/0017_snapshot.json");
    const journalBytes = readFileSync("db/migrations/meta/_journal.json");
    const journal = JSON.parse(journalBytes.toString("utf8"));
    const coEvaluationJournal = Buffer.from(JSON.stringify({ ...journal, entries: journal.entries.slice(0, 24) }, null, 2));
    if (migrations.length !== 30 || journal.entries.length !== 30 ||
        journal.entries.some((e: { idx: number; when: number; breakpoints: boolean; version: string }, i: number) =>
            e.idx !== i || !Number.isSafeInteger(e.when) || e.when <= 0 || e.breakpoints !== true || e.version !== "7" || i > 0 && e.when <= journal.entries[i - 1].when))
        throw new Error("Reviewed Preview migration source mismatch.");
    let previousSnapshot = JSON.parse(coEvaluationSnapshot.toString("utf8"));
    for (const [offset, [tag, sqlHash, snapshotHash]] of WP4_ARTIFACTS.entries()) {
        const i = offset + 24;
        const bytes = readFileSync(`db/migrations/meta/${String(i).padStart(4, "0")}_snapshot.json`);
        const snapshot = JSON.parse(bytes.toString("utf8"));
        if (journal.entries[i].tag !== tag || migrations[i].hash !== sqlHash ||
            createHash("sha256").update(bytes).digest("hex") !== snapshotHash || snapshot.prevId !== previousSnapshot.id)
            throw new Error("Reviewed Preview migration source mismatch.");
        previousSnapshot = snapshot;
    }
    // This serialization exactly reproduces the pre-0016 journal bytes, verified before
    // generation. It is used only in memory; historical metadata is never rewritten.
    const baselineJournal = Buffer.from(JSON.stringify({ ...journal, entries: journal.entries.slice(0, 16) }, null, 2));
    const workspaceJournal = Buffer.from(JSON.stringify({ ...journal, entries: journal.entries.slice(0, 17) }, null, 2));
    const supervisionJournal = Buffer.from(JSON.stringify({ ...journal, entries: journal.entries.slice(0, 18) }, null, 2));
    const progressJournal = Buffer.from(JSON.stringify({ ...journal, entries: journal.entries.slice(0, 19) }, null, 2));
    const revisionJournal = Buffer.from(JSON.stringify({ ...journal, entries: journal.entries.slice(0, 20) }, null, 2));
    const otpJournal = Buffer.from(JSON.stringify({ ...journal, entries: journal.entries.slice(0, 21) }, null, 2));
    const templateJournal = Buffer.from(JSON.stringify({ ...journal, entries: journal.entries.slice(0, 22) }, null, 2));
    const evaluationJournal = Buffer.from(JSON.stringify({ ...journal, entries: journal.entries.slice(0, 23) }, null, 2));
    const sourceHash = (count: number, snapshot: Buffer, bytes: Buffer) => createHash("sha256")
        .update(JSON.stringify(migrations.slice(0, count).map(m => ({ hash: m.hash, when: m.folderMillis }))))
        .update(snapshot).update(bytes).digest("hex");
    if (sourceHash(16, baselineSnapshot, baselineJournal) !== PREVIEW_SOURCE_DIGEST ||
        sourceHash(17, workspaceSnapshot, workspaceJournal) !== WORKSPACE_SOURCE_DIGEST ||
        sourceHash(18, supervisionSnapshot, supervisionJournal) !== SUPERVISION_SOURCE_DIGEST ||
        sourceHash(19, progressSnapshot, progressJournal) !== PROGRESS_SOURCE_DIGEST || sourceHash(20, revisionSnapshot, revisionJournal) !== REVISION_SOURCE_DIGEST ||
        sourceHash(21, otpSnapshot, otpJournal) !== EMAIL_OTP_SOURCE_DIGEST ||
        sourceHash(22, templateSnapshot, templateJournal) !== EVALUATION_TEMPLATE_SOURCE_DIGEST ||
        sourceHash(23, evaluationSnapshot, evaluationJournal) !== SUBMISSION_EVALUATION_SOURCE_DIGEST ||
        sourceHash(24, coEvaluationSnapshot, coEvaluationJournal) !== CO_EVALUATION_SOURCE_DIGEST ||
        sourceHash(30, readFileSync("db/migrations/meta/0029_snapshot.json"), journalBytes) !== WP4_SOURCE_DIGEST)
        throw new Error("Reviewed Preview migration source mismatch.");
    return {
        baseline: { migrations: migrations.slice(0, 16), snapshot: JSON.parse(baselineSnapshot.toString("utf8")), hash: PREVIEW_SOURCE_DIGEST },
        workspace: { migrations: migrations.slice(0, 17), snapshot: JSON.parse(workspaceSnapshot.toString("utf8")), hash: WORKSPACE_SOURCE_DIGEST },
        progress: { migrations: migrations.slice(0, 19), snapshot: JSON.parse(progressSnapshot.toString("utf8")), hash: PROGRESS_SOURCE_DIGEST },
        revision: { migrations: migrations.slice(0, 20), snapshot: JSON.parse(revisionSnapshot.toString("utf8")), hash: REVISION_SOURCE_DIGEST },
        otp: { migrations: migrations.slice(0, 21), snapshot: JSON.parse(otpSnapshot.toString("utf8")), hash: EMAIL_OTP_SOURCE_DIGEST },
        evaluations: { migrations: migrations.slice(0, 23), snapshot: JSON.parse(evaluationSnapshot.toString("utf8")), hash: SUBMISSION_EVALUATION_SOURCE_DIGEST },
        coEvaluations: { migrations: migrations.slice(0, 24), snapshot: JSON.parse(coEvaluationSnapshot.toString("utf8")), hash: CO_EVALUATION_SOURCE_DIGEST },
        wp4: { migrations, snapshot: previousSnapshot, hash: WP4_SOURCE_DIGEST, pendingTags: WP4_ARTIFACTS.map(([tag]) => tag) },
        templates: { migrations: migrations.slice(0, 22), snapshot: JSON.parse(templateSnapshot.toString("utf8")), hash: EVALUATION_TEMPLATE_SOURCE_DIGEST },
        supervision: { migrations: migrations.slice(0, 18), snapshot: JSON.parse(supervisionSnapshot.toString("utf8")), hash: SUPERVISION_SOURCE_DIGEST },
    };
}

/** Legacy 0015 operations stay bounded to exactly 16 migrations, even with 0016 on disk. */
export function previewMigrationSource() { return reviewedSources().baseline; }
/** Current generated source: 17 migrations through 0016, not a target-readiness assertion. */
export function workspaceMigrationSource() { return reviewedSources().workspace; }
/** The separate 0017 upgrade consumes only the final entry after exact 0016 validation. */
export function supervisionMigrationSource() { return reviewedSources().supervision; }

type Ledger = { id?: number; hash: string; created_at: string }[];
export function verifyPreviewLedger(ledger: { id?: number; hash: string; created_at: string }[], entries: 15 | 16 = 16) {
    if (entries !== 15 && entries !== 16) throw new Error("Preview migration ledger version refused.");
    const { migrations } = previewMigrationSource();
    verifyLedger(ledger, migrations, entries);
}

export function verifyWorkspaceLedger(ledger: Ledger, entries: 16 | 17 = 17) {
    if (entries !== 16 && entries !== 17) throw new Error("Workspace migration ledger version refused.");
    const { migrations } = workspaceMigrationSource();
    verifyLedger(ledger, migrations, entries);
}

/** Both known states require every hash/timestamp and valid ordered IDs. Neither verifies catalog/grants. */
export function recognizeWorkspaceLedger(ledger: Ledger) {
    if (ledger.length === 16) {
        verifyWorkspaceLedger(ledger, 16);
        return { state: "pre-workspace", entries: 16 } as const;
    }
    verifyWorkspaceLedger(ledger, 17);
    return { state: "workspace-recorded", entries: 17 } as const;
}

export function verifySupervisionLedger(ledger: Ledger, entries: 17 | 18 = 18) {
    if (entries !== 17 && entries !== 18) throw new Error("Supervision migration ledger version refused.");
    verifyLedger(ledger, supervisionMigrationSource().migrations, entries);
}

/** Recognition permits inspection of an installed target; execution still requires exactly 17. */
export function recognizeSupervisionLedger(ledger: Ledger) {
    const entries = ledger.length === 17 ? 17 : 18;
    verifySupervisionLedger(ledger, entries);
    return { state: entries === 17 ? "pre-supervision" : "supervision-recorded", entries } as const;
}

function verifyLedger(ledger: Ledger, migrations: ReturnType<typeof readMigrationFiles>, entries: number) {
    if (ledger.length !== entries || ledger.some((r, i) => r.hash !== migrations[i].hash || r.created_at !== String(migrations[i].folderMillis)))
        throw new Error("Preview migration ledger mismatch.");
    // SERIAL values can skip after rollback. Migration identity/order comes from the pinned journal,
    // hash and timestamp pairs above; generated IDs must be valid and ordered, never consecutive.
    if (ledger.some(r => r.id !== undefined) && ledger.some((r, i) => !Number.isSafeInteger(r.id) || r.id! <= 0 ||
        i > 0 && r.id! <= ledger[i - 1].id!)) throw new Error("Preview migration ledger ID ordering mismatch.");
}

/** 0018 source readiness only; no database access. */
export function progressMigrationSource() { return reviewedSources().progress; }
export function verifyProgressLedger(ledger: Ledger, entries: 18 | 19 = 19) {
    if (entries !== 18 && entries !== 19) throw new Error("Progress migration ledger version refused.");
    verifyLedger(ledger, progressMigrationSource().migrations, entries);
}
export function recognizeProgressLedger(ledger: Ledger) {
    const entries = ledger.length === 18 ? 18 : 19;
    verifyProgressLedger(ledger, entries);
    return { entries } as const;
}

export function revisionMigrationSource() { return reviewedSources().revision; }
export function verifyRevisionLedger(ledger: Ledger, entries: 19 | 20 = 20) {
    if (entries !== 19 && entries !== 20) throw new Error("Revision migration ledger version refused.");
    verifyLedger(ledger, revisionMigrationSource().migrations, entries);
}
export function recognizeRevisionLedger(ledger: Ledger) {
    const entries = ledger.length === 19 ? 19 : 20;
    verifyRevisionLedger(ledger, entries);
    return { entries } as const;
}

export function emailOtpMigrationSource() { return reviewedSources().otp; }
/** Source preparation only. No E1B migration executor or target-readiness claim. */
export function evaluationTemplateMigrationSource() { return reviewedSources().templates; }
export function verifyEmailOtpLedger(ledger: Ledger, entries: 20 | 21 = 21) {
    if (entries !== 20 && entries !== 21) throw new Error("Email OTP ledger version refused.");
    verifyLedger(ledger, emailOtpMigrationSource().migrations, entries);
}
export function recognizeEmailOtpLedger(ledger: Ledger) {
    const entries = ledger.length === 20 ? 20 : 21;
    verifyEmailOtpLedger(ledger, entries);
    return { entries } as const;
}

/** Offline source identity only; applying 0022 requires separate target authorization. */
export function submissionEvaluationMigrationSource() { return reviewedSources().evaluations; }
/** Offline source identity only; 0023 is not authorized for an existing database here. */
export function coEvaluationMigrationSource() { return reviewedSources().coEvaluations; }

/** Exact reviewed WP4 source. Target authorization remains separate from source acceptance. */
export function wp4MigrationSource() { return reviewedSources().wp4; }

/** Initial WP4 preflight accepts only the reviewed 0023 predecessor; all other states stop. */
export function verifyWp4Predecessor(ledger: Ledger) {
    verifyLedger(ledger, wp4MigrationSource().migrations, 24);
}

/** Only the reviewed predecessor and complete WP4 installation; never partial suffixes. */
export function verifyWp4Ledger(ledger: Ledger, entries: 24 | 30) {
    if (entries !== 24 && entries !== 30) throw new Error("WP4 ledger state refused.");
    verifyLedger(ledger, wp4MigrationSource().migrations, entries);
}

export function wp4CatalogDelta() {
    const before = coEvaluationMigrationSource().snapshot.tables;
    const after = wp4MigrationSource().snapshot.tables;
    const columns: Record<string, string[]> = {}, constraints: string[] = [], indexes: string[] = [];
    const tables: string[] = [], sequences: string[] = [];
    for (const key of Object.keys(after)) {
        const old = before[key], table = after[key];
        if (!old) {
            tables.push(table.name);
            for (const column of Object.values(table.columns) as { name: string; type: string }[])
                if (column.type === "serial") sequences.push(`${table.name}_${column.name}_seq`);
            continue;
        }
        columns[table.name] = Object.keys(table.columns).filter(c => !Object.hasOwn(old.columns, c));
        for (const kind of ["foreignKeys", "uniqueConstraints", "checkConstraints", "compositePrimaryKeys"])
            constraints.push(...Object.keys(table[kind]).filter(c => !Object.hasOwn(old[kind], c)).map(c => c.slice(0, 63)));
        indexes.push(...Object.keys(table.indexes).filter(i => !Object.hasOwn(old.indexes, i)));
        indexes.push(...Object.keys(table.uniqueConstraints).filter(i => !Object.hasOwn(old.uniqueConstraints, i)));
    }
    return { columns, constraints, indexes, tables: tables.sort(), sequences: sequences.sort() };
}

/** One reviewed hosted upgrade: exact 0020 predecessor or complete 0023 installation. */
export function verifyEvaluationLedger(ledger: Ledger, entries: 21 | 24) {
    if (entries !== 21 && entries !== 24) throw new Error("Evaluation ledger state refused.");
    verifyLedger(ledger, coEvaluationMigrationSource().migrations, entries);
}
export function recognizeEvaluationLedger(ledger: Ledger) {
    const entries = ledger.length === 21 ? 21 : 24;
    verifyEvaluationLedger(ledger, entries);
    return { entries } as const;
}
