// Bounded WP4 execution contracts. Importing never connects, reads credentials or writes.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import type postgres from "postgres";
import type { DatabaseConfiguration } from "@/lib/db/identity";
import { privateFile } from "./upload-acceptance-safety";
import { inspectPreviewState } from "./initialize-preview-database";
import { coEvaluationMigrationSource, wp4MigrationSource, wp4CatalogDelta, verifyWp4Ledger } from "./preview-migration-source";
import { WP4_TABLE_RIGHTS, WP4_SEQUENCES, verifyWp4Target } from "./preview-wp4";

const runtime = "thesishs_preview_runtime";
const refuse = () => new Error("WP4 execution prerequisites not verified.");
const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const archiveDigest = (value: Buffer) => createHash("sha256").update(value).digest("hex");
export const WP4_DELEGATION_COLUMNS = ["can_manage_tasks", "can_submit_pdfs", "can_send_messages"] as const;

export function verifyWp4GrantNames() {
    const delta = wp4CatalogDelta();
    assert.deepEqual(delta.tables, Object.keys(WP4_TABLE_RIGHTS).sort());
    assert.deepEqual(delta.sequences, [...WP4_SEQUENCES].sort());
    assert.deepEqual(delta.columns.group_members.sort(), [...WP4_DELEGATION_COLUMNS].sort());
}

/** Verify exact new effective rights, including column ACLs, grant options and API/PUBLIC exposure. */
export async function verifyWp4Runtime(sql: postgres.Sql) {
    verifyWp4GrantNames();
    for (const [table, wanted] of Object.entries(WP4_TABLE_RIGHTS)) {
        for (const privilege of ["SELECT", "INSERT", "UPDATE", "DELETE", "TRUNCATE", "REFERENCES", "TRIGGER", "MAINTAIN"]) {
            const [r] = await sql`select has_table_privilege(${runtime},${`public.${table}`},${privilege}) as allowed,
                has_table_privilege(${runtime},${`public.${table}`},${privilege + " WITH GRANT OPTION"}) as grantable`;
            if (r.allowed !== (wanted as readonly string[]).includes(privilege) || r.grantable !== false) throw refuse();
        }
        const [columns] = await sql`select exists(select 1 from pg_attribute a where a.attrelid=${`public.${table}`}::regclass and a.attnum>0 and not a.attisdropped
            and (has_column_privilege(${runtime},a.attrelid,a.attnum,'REFERENCES')
                or has_column_privilege(${runtime},a.attrelid,a.attnum,'SELECT WITH GRANT OPTION')
                or has_column_privilege(${runtime},a.attrelid,a.attnum,'INSERT WITH GRANT OPTION')
                or has_column_privilege(${runtime},a.attrelid,a.attnum,'UPDATE WITH GRANT OPTION')
                or (${!(wanted as readonly string[]).includes("UPDATE")} and has_column_privilege(${runtime},a.attrelid,a.attnum,'UPDATE')))) as extra`;
        if (columns.extra !== false) throw refuse();
    }
    for (const name of WP4_SEQUENCES) for (const privilege of ["USAGE", "SELECT", "UPDATE"]) {
        const [r] = await sql`select has_sequence_privilege(${runtime},${`public.${name}`},${privilege}) as allowed,
            has_sequence_privilege(${runtime},${`public.${name}`},${privilege + " WITH GRANT OPTION"}) as grantable`;
        if (r.allowed !== (privilege === "USAGE") || r.grantable !== false) throw refuse();
    }
    const [membership] = await sql`select has_table_privilege(${runtime},'public.group_members','UPDATE') as wide,
        exists(select 1 from pg_attribute a where a.attrelid='public.group_members'::regclass and a.attnum>0 and not a.attisdropped
            and (has_column_privilege(${runtime},a.attrelid,a.attnum,'UPDATE') <> (a.attname=any(${["id", ...WP4_DELEGATION_COLUMNS]}::text[]))
                or has_column_privilege(${runtime},a.attrelid,a.attnum,'UPDATE WITH GRANT OPTION'))) as extra`;
    if (membership.wide !== false || membership.extra !== false) throw refuse();
    for (const role of ["anon", "authenticated"]) {
        const [api] = await sql`select exists(select 1 from pg_class c where c.relnamespace='public'::regnamespace
            and c.relname=any(${Object.keys(WP4_TABLE_RIGHTS)}::text[])
            and (has_table_privilege(${role},c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN')
                or has_any_column_privilege(${role},c.oid,'SELECT,INSERT,UPDATE,REFERENCES')))
            or exists(select 1 from pg_class c where c.relnamespace='public'::regnamespace and c.relname=any(${[...WP4_SEQUENCES]}::text[])
                and has_sequence_privilege(${role},c.oid,'USAGE,SELECT,UPDATE')) as exposed`;
        if (api.exposed !== false) throw refuse();
    }
    const [exposure] = await sql`select exists(select 1 from pg_class c cross join lateral aclexplode(coalesce(c.relacl,
        acldefault(case when c.relkind='S' then 's'::"char" else 'r'::"char" end,c.relowner))) a
        where c.relnamespace='public'::regnamespace and c.relname=any(${[...Object.keys(WP4_TABLE_RIGHTS), ...WP4_SEQUENCES]}::text[]) and a.grantee=0)
        or exists(select 1 from pg_attribute a join pg_class c on c.oid=a.attrelid cross join lateral aclexplode(a.attacl) x
            where c.relnamespace='public'::regnamespace and c.relname=any(${Object.keys(WP4_TABLE_RIGHTS)}::text[]) and x.grantee=0) as exposed`;
    if (exposure.exposed !== false) throw refuse();
}

export async function grantWp4Runtime(sql: postgres.Sql) {
    const ledger = await sql`select id,hash,created_at::text as created_at from drizzle.__drizzle_migrations order by created_at,id`;
    verifyWp4Ledger(ledger.map(r => ({ id: r.id, hash: r.hash, created_at: r.created_at })), 30);
    verifyWp4GrantNames();
    await sql`grant select,insert on table public.group_messages to thesishs_preview_runtime`;
    await sql`grant select,insert,update,delete on table public.group_message_read_states,public.google_auth_attempts to thesishs_preview_runtime`;
    await sql`grant select,insert,update on table public.academic_sections to thesishs_preview_runtime`;
    await sql`grant usage on sequence public.group_messages_id_seq,public.academic_sections_id_seq to thesishs_preview_runtime`;
    await sql`grant update(can_manage_tasks,can_submit_pdfs,can_send_messages) on table public.group_members to thesishs_preview_runtime`;
    await verifyWp4Runtime(sql);
}

/** No row values are returned. Only exact original column ACLs are compared; new grants are verified separately. */
export async function wp4OldColumnAcl(sql: postgres.Sql) {
    const rows = await sql`select c.relname,a.attname,a.attacl::text from pg_attribute a join pg_class c on c.oid=a.attrelid
        where c.relnamespace='public'::regnamespace and a.attnum>0 and not a.attisdropped order by c.relname,a.attnum`;
    const baseline = coEvaluationMigrationSource().snapshot.tables;
    return digest(rows.filter(r => baseline[`public.${r.relname}`]?.columns[r.attname]));
}

export async function inspectWp4State(sql: postgres.Sql, config: DatabaseConfiguration) {
    verifyWp4Target(config);
    const state = await inspectPreviewState(sql, config, "wp4");
    const entries = state.ledger.length === 24 ? 24 : 30;
    verifyWp4Ledger(state.ledger, entries);
    if (entries === 30) await verifyWp4Runtime(sql);
    return { ...state, source: wp4MigrationSource().hash, oldColumnAcl: await wp4OldColumnAcl(sql) };
}
export type Wp4State = Awaited<ReturnType<typeof inspectWp4State>>;

export function verifyWp4BackupOwnership(schema: string) {
    const snapshot = coEvaluationMigrationSource().snapshot.tables;
    const expected = new Set<string>(["TABLE:drizzle.__drizzle_migrations", "SEQUENCE:drizzle.__drizzle_migrations_id_seq"]);
    for (const value of Object.values(snapshot) as { name: string; columns: Record<string, { name: string; type: string }> }[]) {
        expected.add(`TABLE:public.${value.name}`);
        for (const c of Object.values(value.columns)) if (c.type === "serial") expected.add(`SEQUENCE:public.${value.name}_${c.name}_seq`);
    }
    const identifier = '(?:"[A-Za-z_][A-Za-z0-9_]*"|[A-Za-z_][A-Za-z0-9_]*)';
    const statement = new RegExp(`^ALTER (TABLE|SEQUENCE) (${identifier})\\.(${identifier}) OWNER TO (${identifier});$`, "i");
    const normalize = (s: string) => s.startsWith('"') ? s.slice(1,-1) : s.toLowerCase();
    const seen = new Set<string>();
    for (const line of schema.split(/\r?\n/).map(s => s.trim()).filter(s => /\bOWNER\s+TO\b/i.test(s))) {
        const match = statement.exec(line);
        if (!match) throw refuse();
        const name = `${match[1].toUpperCase()}:${normalize(match[2])}.${normalize(match[3])}`;
        if (!expected.has(name) || seen.has(name) || normalize(match[4]) !== "thesishs_preview_operator") throw refuse();
        seen.add(name);
    }
    if (seen.size !== expected.size) throw refuse();
    return { tables: 30, sequences: 22, exactBindings: seen.size };
}

/** Validate the migration's intended values without omitting changed legacy records from preservation. */
export async function verifyWp4Transition(sql: postgres.Sql) {
    const [r] = await sql`select
        exists(select 1 from public.research_groups where permission_mode<>'legacy' or leader_member_id is not null) as groups_changed,
        exists(select 1 from public.group_members where can_manage_tasks or can_submit_pdfs or can_send_messages) as grants_changed,
        exists(select 1 from public.users where google_subject is not null or institution_confirmed_at is not null or institution_confirmed_by is not null or academic_section_id is not null) as users_changed,
        exists(select 1 from public.group_messages) or exists(select 1 from public.google_auth_attempts) or exists(select 1 from public.academic_sections) as unexpected_data,
        exists(select 1 from public.group_message_read_states where last_read_message_id is not null) as unexpected_cursor`;
    if (Object.values(r).some(v => v !== false) || Object.keys(r).length !== 5) throw refuse();
    // Under the fixed 0023 predecessor, 0025 creates an empty message table. 0026 must
    // create exactly the source-defined eligible readers, all with null watermarks.
    const statement = wp4MigrationSource().migrations[26].sql.find(s => s.trimStart().startsWith("INSERT INTO group_message_read_states"));
    assert.ok(statement);
    const select = statement.slice(statement.indexOf("SELECT recipient.id"));
    assert.ok(select.startsWith("SELECT recipient.id"));
    const [backfill] = await sql.unsafe(`with expected(user_id,group_id,last_read_message_id) as (${select.replace(/;\s*$/, "")}),
        mismatch as ((select user_id,group_id,last_read_message_id from expected except select user_id,group_id,last_read_message_id from public.group_message_read_states)
        union all (select user_id,group_id,last_read_message_id from public.group_message_read_states except select user_id,group_id,last_read_message_id from expected))
        select exists(select 1 from mismatch) as changed`);
    if (backfill.changed !== false) throw refuse();
    for (const name of WP4_SEQUENCES) {
        const [sequence] = await sql`select last_value::text as value,is_called from ${sql(`public.${name}`)}`;
        if (sequence.value !== "1" || sequence.is_called !== false) throw refuse();
    }
}

export function verifyWp4Backup(record: unknown, archive: Buffer, before: Wp4State, now = Date.now()) {
    verifyWp4Ledger(before.ledger, 24);
    const r = record as Record<string, unknown>;
    const tables = Object.values(coEvaluationMigrationSource().snapshot.tables).map((t: unknown) => (t as { name: string }).name).sort();
    const when = typeof r?.verifiedAt === "string" ? Date.parse(r.verifiedAt) : NaN;
    if (!r || r.version !== 1 || r.scope !== "preview-wp4-0024-0029-backup" || r.projectRef !== "cbkplqkkjuoglpimwmib" ||
        r.database !== "postgres" || r.databaseOid !== "5" || r.cluster !== "7678069749886157684" ||
        r.source !== wp4MigrationSource().hash || r.target !== before.target || r.catalog !== before.catalog ||
        !before.preservedData || !before.oldColumnAcl || r.preservedData !== before.preservedData || r.oldColumnAcl !== before.oldColumnAcl ||
        r.archiveSha256 !== archiveDigest(archive) || archive.length <= 1024 || archive.subarray(0,5).toString("ascii") !== "PGDMP" ||
        !["inventoryVerified", "fullArchiveDecoded", "privateStorageVerified", "ledgerIncluded", "sequencesIncluded", "privilegesRecorded", "ownershipVerified"].every(k => r[k] === true) ||
        !Array.isArray(r.tables) || JSON.stringify([...r.tables].sort()) !== JSON.stringify(tables) ||
        !Number.isFinite(when) || when > now || now - when > 900000) throw refuse();
    return { sha256: archiveDigest(archive) };
}
export function readWp4Backup(evidencePath: string, confirmedHash: string, before: Wp4State) {
    try {
        assert.match(confirmedHash, /^[a-f0-9]{64}$/);
        const file = privateFile(evidencePath);
        if (statSync(file).size > 65536) throw refuse();
        const record = JSON.parse(readFileSync(file, "utf8"));
        const archive = privateFile(record.archivePath);
        if (statSync(archive).size > 64 * 1024 * 1024) throw refuse();
        const result = verifyWp4Backup(record, readFileSync(archive), before);
        if (result.sha256 !== confirmedHash) throw refuse();
        return result;
    } catch { throw refuse(); }
}

export function verifyWp4Preservation(before: Wp4State, after: Wp4State) {
    verifyWp4Ledger(before.ledger, 24); verifyWp4Ledger(after.ledger, 30);
    if (after.target !== before.target || !before.preservedData || after.preservedData !== before.preservedData ||
        after.oldColumnAcl !== before.oldColumnAcl || JSON.stringify(after.ledger.slice(0,24)) !== JSON.stringify(before.ledger)) throw refuse();
}
export async function upgradeWp4(io: { inspect(): Promise<Wp4State>; apply(before: Wp4State): Promise<Wp4State> },
    approval: { execute: boolean; target: string; source: string }) {
    if (!approval.execute || approval.source !== wp4MigrationSource().hash) throw refuse();
    const before = await io.inspect();
    verifyWp4Ledger(before.ledger, 24);
    if (before.empty || before.target !== approval.target || !before.preservedData) throw refuse();
    let committed: Wp4State;
    try { committed = await io.apply(before); verifyWp4Preservation(before, committed); }
    catch { try { await io.inspect(); } catch { /* One durable inspection, no replay. */ } throw new Error("WP4 execution unconfirmed; inspect durable state before any further operation."); }
    const after = await io.inspect();
    verifyWp4Preservation(before, after);
    if (after.catalog !== committed.catalog) throw refuse();
    return "upgraded-wp4-0024-0029-confirmed";
}
