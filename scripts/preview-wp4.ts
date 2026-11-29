// Read-only predecessor inspection using the established Preview catalog/identity contracts.
// No WP4 migration, grant, backup creation or execution entry point is implemented here.
import assert from "node:assert/strict";
import type postgres from "postgres";
import type { DatabaseConfiguration } from "@/lib/db/identity";
import { inspectPreviewState, verifyEvaluationTarget } from "./initialize-preview-database";
import { verifyWp4Predecessor, wp4MigrationSource } from "./preview-migration-source";

export const WP4_TABLE_RIGHTS = {
    group_messages: ["SELECT", "INSERT"],
    group_message_read_states: ["SELECT", "INSERT", "UPDATE", "DELETE"],
    google_auth_attempts: ["SELECT", "INSERT", "UPDATE", "DELETE"],
    academic_sections: ["SELECT", "INSERT", "UPDATE"],
} as const;
export const WP4_SEQUENCES = ["group_messages_id_seq", "academic_sections_id_seq"] as const;
const EXISTING_TABLES = ["users", "research_groups", "group_members", "main_adviser_designation",
    "research_papers", "submissions", "co_adviser_review_assignments", "activity_logs"];
const PRIVILEGES = ["SELECT", "INSERT", "UPDATE", "DELETE", "TRUNCATE", "REFERENCES", "TRIGGER", "MAINTAIN"];
const FUTURE_UPDATES = {
    group_members: ["can_manage_tasks", "can_submit_pdfs", "can_send_messages"],
    research_groups: ["permission_mode", "leader_member_id"],
    users: ["google_subject", "institution_confirmed_at", "institution_confirmed_by", "academic_section_id"],
};

export function missingWp4ColumnUpdates(rights: { table_name: string; privilege: string; allowed: boolean }[]) {
    return Object.entries(FUTURE_UPDATES).flatMap(([table, columns]) =>
        rights.some(r => r.table_name === table && r.privilege === "UPDATE" && r.allowed)
            ? [] : columns.map(column => ({ table, column, privilege: "UPDATE" })));
}

export function verifyWp4Target(config: DatabaseConfiguration) {
    verifyEvaluationTarget(config);
    // This preflight is deliberately restricted to the previously validated session route.
    if (config.mode !== "session") throw new Error("WP4 session route required.");
}

export async function inspectWp4Predecessor(sql: postgres.Sql, config: DatabaseConfiguration,
    inspect: typeof inspectPreviewState = inspectPreviewState) {
    verifyWp4Target(config);
    const source = wp4MigrationSource();
    const [mode] = await sql`select current_setting('transaction_read_only') as read_only`;
    assert.equal(mode.read_only, "on");
    // Reject partial/new histories before choosing a catalog contract. No broad state recognition.
    const ledger = await sql`select id,hash,created_at::text as created_at from drizzle.__drizzle_migrations order by created_at,id`;
    verifyWp4Predecessor(ledger.map(r => ({ id: r.id, hash: r.hash, created_at: r.created_at })));
    // Reuse exact 0023 catalog, native cluster/role checks, legacy effective grants, old-row
    // fingerprints and sequence checks. Catalog-only inspection emits SELECT statements.
    const state = await inspect(sql, config, "evaluation");
    verifyWp4Predecessor(state.ledger);
    assert.equal(state.empty, false);
    const runtime = "thesishs_preview_runtime";
    const tablePrivileges = await sql`select t.name as table_name,p.name as privilege,
        has_table_privilege(${runtime},'public.'||t.name,p.name) as allowed,
        has_table_privilege(${runtime},'public.'||t.name,p.name||' WITH GRANT OPTION') as grantable
        from unnest(${EXISTING_TABLES}::text[]) t(name) cross join unnest(${PRIVILEGES}::text[]) p(name)
        order by t.name,p.name`;
    const columnPrivileges = await sql`select c.relname as table_name,a.attname as column_name,
        has_column_privilege(${runtime},c.oid,a.attnum,'SELECT') as readable,
        has_column_privilege(${runtime},c.oid,a.attnum,'INSERT') as insertable,
        has_column_privilege(${runtime},c.oid,a.attnum,'UPDATE') as updatable
        from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_namespace n on n.oid=c.relnamespace
        where n.nspname='public' and c.relname=any(${EXISTING_TABLES}::text[]) and a.attnum>0 and not a.attisdropped
        order by c.relname,a.attnum`;
    const sequencePrivileges = await sql`select s.sequencename as sequence_name,
        has_sequence_privilege(${runtime},'public.'||s.sequencename,'USAGE') as usable,
        has_sequence_privilege(${runtime},'public.'||s.sequencename,'SELECT') as readable,
        has_sequence_privilege(${runtime},'public.'||s.sequencename,'UPDATE') as updatable
        from pg_sequences s where s.schemaname='public' order by s.sequencename`;
    const rowLocks = await sql`select t.name as table_name,
        has_table_privilege(${runtime},'public.'||t.name,'SELECT') as readable,
        has_any_column_privilege(${runtime},'public.'||t.name,'UPDATE') as lockable
        from unnest(${EXISTING_TABLES.filter(t => t !== "activity_logs")}::text[]) t(name) order by t.name`;
    if (rowLocks.some(r => r.readable !== true || r.lockable !== true)) throw new Error("WP4 existing row-lock prerequisites refused.");
    // These objects are absent by the verified exact predecessor catalog, not inferred from code alone.
    return {
        executionAvailable: false, readOnly: true, predecessor: "0023", ledger,
        target: state.target, catalog: state.catalog, preservedData: state.preservedData, source: source.hash,
        pendingMigrations: source.pendingTags,
        missingNewTableGrants: WP4_TABLE_RIGHTS,
        missingNewSequenceGrants: WP4_SEQUENCES.map(name => ({ name, privileges: ["USAGE"] })),
        // New columns do not inherit an existing column-scoped UPDATE(id) lock grant.
        // Existing table-wide UPDATE covers additions without another grant.
        missingExistingColumnGrants: missingWp4ColumnUpdates(tablePrivileges as unknown as { table_name: string; privilege: string; allowed: boolean }[]),
        existingTablePrivileges: tablePrivileges, existingColumnPrivileges: columnPrivileges,
        existingSequencePrivileges: sequencePrivileges, rowLocks,
    };
}

// Shared orchestration seam keeps read-only connection options/transaction/cleanup testable.
export async function readWp4Preview(connect: () => postgres.Sql, config: DatabaseConfiguration) {
    verifyWp4Target(config);
    wp4MigrationSource();
    const reader = connect();
    try {
        return await reader.begin("isolation level repeatable read read only", async tx => {
            await tx`set local search_path=pg_catalog,public`;
            return inspectWp4Predecessor(tx as unknown as postgres.Sql, config);
        });
    } finally { await reader.end({ timeout: 2 }); }
}
