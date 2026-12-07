import assert from "node:assert/strict";
import type postgres from "postgres";
import type { DatabaseConfiguration, IdentitySql } from "@/lib/db/identity";
import { verifyDatabaseIdentity } from "@/lib/db/identity";
import { verifyWp4Target } from "./preview-wp4";
import { verifyTrackerCatalog } from "./preview-schema";
import { trackerSource, trackerDigest, verifyTrackerLedger, TRACKER_RIGHTS, type TrackerLedger, type TrackerRange } from "./preview-tracker-source";

import { inspectRetirement0037, routineContract0037, verify0037Routines, verifyRetirement0037, type Retirement0037 } from "./preview-tracker-0037";

export const TRACKER_RUNTIME = "thesishs_preview_runtime";
export const ANNOUNCEMENT_UPDATES = ["title", "message", "updated_at", "revision", "archived_at"];
export function runtimeRights(range: TrackerRange): Record<string, readonly string[]> {
    const release = {...TRACKER_RIGHTS, announcements: ["SELECT", "INSERT"], announcement_targets: ["SELECT", "INSERT"],
        revision_group_responses: ["SELECT", "INSERT", "UPDATE"]};
    return range === "0030" ? TRACKER_RIGHTS : range === "0033" ? release : {...release,
        research_milestone_templates: ["SELECT", "INSERT", "UPDATE", "DELETE"],
        academic_evaluation_results: ["SELECT", "INSERT"], research_clearances: ["SELECT", "INSERT"],
        research_adviser_designations: ["SELECT", "INSERT"], research_group_adviser_assignments: ["SELECT", "INSERT"]};
}
export function runtimeColumnUpdates(range: TrackerRange): Record<string, string[]> {
    return range === "0030" ? {} : {announcements: ANNOUNCEMENT_UPDATES, ...(range === "0037" ? {
        research_clearances: ["invalidated_at", "invalidation_reason"],
        research_adviser_designations: ["revoked_by", "revoked_at"], research_group_adviser_assignments: ["ended_by", "ended_at"],
    } : {})};
}
export function runtimeSequences(range: TrackerRange): string[] { return Object.keys(runtimeRights(range)).map(n => `${n}_id_seq`); }

const privileges = ["SELECT", "INSERT", "UPDATE", "DELETE", "TRUNCATE", "REFERENCES", "TRIGGER", "MAINTAIN"];
export function preservedTrackerConstraints(rows:Record<string,unknown>[], range: TrackerRange = "0030") {
    const source=trackerSource(range),oldNames=Object.keys(source.before.tables).map(k=>source.before.tables[k].name);
    const added=new Set(oldNames.flatMap((name:string)=>{
        const old=source.before.tables[`public.${name}`],next=source.snapshot.tables[`public.${name}`];
        return ["foreignKeys","uniqueConstraints","checkConstraints","compositePrimaryKeys"].flatMap(kind=>Object.keys(next[kind]).filter(n=>!old[kind][n])).map(n=>name+":"+n.slice(0,63));
    }));
    return rows.filter(r=>oldNames.includes(r.relname)&&!(r.relname==="research_milestones"&&r.conname==="research_milestones_verification_check")&&
        !(range === "0037" && r.relname === "main_adviser_designation" && r.conname === "main_adviser_configuration_check")&&!added.has(r.relname+":"+r.conname)&&
        (r.contype!=="n"||(r.columns as string[]).every(c=>Object.hasOwn(source.before.tables[`public.${r.relname}`].columns,c))));
}
export async function verifyTrackerRuntime(sql: postgres.Sql, installed: boolean, runtime = TRACKER_RUNTIME, range: TrackerRange = "0030") {
    assert.match(runtime,/^(?:thesishs_preview_runtime|rtc_runtime_[a-f0-9]{8})$/);
    const [boundary] = await sql`select has_database_privilege(${runtime},current_database(),'CREATE') or
        has_schema_privilege(${runtime},'public','CREATE') or has_schema_privilege(${runtime},'drizzle','CREATE') or
        exists(select 1 from pg_class where relnamespace in ('public'::regnamespace,'drizzle'::regnamespace) and pg_get_userbyid(relowner)=${runtime}) or
        exists(select 1 from pg_namespace where nspname in ('public','drizzle') and pg_get_userbyid(nspowner)=${runtime}) as elevated`;
    assert.equal(boundary.elevated,false);
    for (const [table, wanted] of Object.entries(runtimeRights(range))) {
        if (!installed) continue; // Exact predecessor catalog proves absence.
        for (const privilege of privileges) {
            const [r] = await sql`select has_table_privilege(${runtime},${`public.${table}`},${privilege}) as allowed,
                has_table_privilege(${runtime},${`public.${table}`},${privilege + " WITH GRANT OPTION"}) as grantable`;
            assert.equal(r.allowed, (wanted as readonly string[]).includes(privilege)); assert.equal(r.grantable, false);
        }
        const [extra] = await sql`select exists(select 1 from pg_attribute a where a.attrelid=${`public.${table}`}::regclass and a.attnum>0 and not a.attisdropped
            and (has_column_privilege(${runtime},a.attrelid,a.attnum,'REFERENCES') or
                has_column_privilege(${runtime},a.attrelid,a.attnum,'SELECT WITH GRANT OPTION') or
                has_column_privilege(${runtime},a.attrelid,a.attnum,'INSERT WITH GRANT OPTION') or
                has_column_privilege(${runtime},a.attrelid,a.attnum,'UPDATE WITH GRANT OPTION') or
                (${!(wanted as readonly string[]).includes("UPDATE") && !Object.hasOwn(runtimeColumnUpdates(range), table)} and has_column_privilege(${runtime},a.attrelid,a.attnum,'UPDATE')))) as invalid`;
        assert.equal(extra.invalid, false);
    }
    if (installed) for (const [table, allowed] of Object.entries(runtimeColumnUpdates(range))) {
        const columns = await sql`select attname from pg_attribute where attrelid=${`public.${table}`}::regclass and attnum>0 and not attisdropped`;
        for (const {attname} of columns) {
            const [right] = await sql`select has_column_privilege(${runtime},${`public.${table}`},${attname},'UPDATE') as allowed`;
            assert.equal(right.allowed, allowed.includes(attname));
        }
    }
    if (installed) {
        for (const name of runtimeSequences(range)) for (const privilege of ["USAGE", "SELECT", "UPDATE"]) {
            const [r] = await sql`select has_sequence_privilege(${runtime},${`public.${name}`},${privilege}) as allowed,
                has_sequence_privilege(${runtime},${`public.${name}`},${privilege + " WITH GRANT OPTION"}) as grantable`;
            assert.equal(r.allowed, privilege === "USAGE"); assert.equal(r.grantable, false);
        }
        const names = [...Object.keys(runtimeRights(range)), ...runtimeSequences(range)];
        const [exposure] = await sql`select exists(select 1 from pg_class c cross join lateral aclexplode(coalesce(c.relacl,
            acldefault(case when c.relkind='S' then 's'::"char" else 'r'::"char" end,c.relowner))) a
            where c.relnamespace='public'::regnamespace and c.relname=any(${names}::text[]) and a.grantee=0)
            or exists(select 1 from pg_attribute a join pg_class c on c.oid=a.attrelid cross join lateral aclexplode(a.attacl) x
                where c.relnamespace='public'::regnamespace and c.relname=any(${names}::text[]) and x.grantee=0) as invalid`;
        assert.equal(exposure.invalid, false);
        for (const role of ["anon", "authenticated"]) {
            const [r] = await sql`select exists(select 1 from pg_class c where c.relnamespace='public'::regnamespace and c.relname=any(${Object.keys(runtimeRights(range))}::text[])
                and (has_table_privilege(${role},c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') or has_any_column_privilege(${role},c.oid,'SELECT,INSERT,UPDATE,REFERENCES')))
                or exists(select 1 from pg_class c where c.relnamespace='public'::regnamespace and c.relname=any(${runtimeSequences(range)}::text[]) and has_sequence_privilege(${role},c.oid,'USAGE,SELECT,UPDATE')) as invalid`;
            assert.equal(r.invalid, false);
        }
    }
    // Current queries require SELECT and UPDATE(id) or another UPDATE column for FOR SHARE/UPDATE.
    for (const table of ["users", "main_adviser_designation", "research_groups", "group_members", "research_papers", "submissions", "research_milestones"]) {
        const [r] = await sql`select has_table_privilege(${runtime},${`public.${table}`},'SELECT') as readable,
            has_any_column_privilege(${runtime},${`public.${table}`},'UPDATE') as lockable`;
        assert.equal(r.readable, true); assert.equal(r.lockable, true);
    }
    const [audit] = await sql`select has_table_privilege(${runtime},'public.activity_logs','INSERT') as insertable,
        has_sequence_privilege(${runtime},'public.activity_logs_id_seq','USAGE') as usable`;
    assert.equal(audit.insertable, true); assert.equal(audit.usable, true);
    // Explicit added-column checks; table-wide existing grants normally cover these.
    const source = trackerSource(range);
    for (const table of (range !== "0030" ? ["research_papers", "research_milestones", "task_notes", "notifications", ...(range === "0037" ? ["repositories"] : [])] : ["research_papers", "research_milestones"])) {
        const before = source.before.tables[`public.${table}`].columns, after = source.snapshot.tables[`public.${table}`].columns;
        for (const column of Object.keys(after).filter(c => !before[c])) {
            if (!installed) continue;
            for (const right of (table === "notifications" ? ["SELECT", "INSERT"] : column === "archived_at" ? ["SELECT", "UPDATE"] : ["SELECT", "INSERT", "UPDATE"])) {
                const [r] = await sql`select has_column_privilege(${runtime},${`public.${table}`},${column},${right}) as allowed`;
                assert.equal(r.allowed, true, `${table}.${column} ${right}: separately review minimum delta if absent`);
            }
        }
    }
}
export async function grantTrackerRuntime(sql: postgres.Sql, runtime = TRACKER_RUNTIME, range: TrackerRange = "0030") {
    assert.match(runtime,/^(?:thesishs_preview_runtime|rtc_runtime_[a-f0-9]{8})$/);
    const ledger = await sql`select id,hash,created_at::text as created_at from drizzle.__drizzle_migrations order by created_at,id`;
    verifyTrackerLedger(ledger as unknown as TrackerLedger, trackerSource(range).end, range);
    for (const [table, rights] of Object.entries(runtimeRights(range)))
        await sql.unsafe(`grant ${rights.join(",")} on table public.${table} to ${runtime}`);
    for (const [table, columns] of Object.entries(runtimeColumnUpdates(range)))
        await sql.unsafe(`grant update (${columns.join(",")}) on table public.${table} to ${runtime}`);
    if (range === "0037") await sql.unsafe(`grant select (submission_id),insert (submission_id),update (submission_id) on table public.repositories to ${runtime}`);
    for (const sequence of runtimeSequences(range)) await sql.unsafe(`grant usage on sequence public.${sequence} to ${runtime}`);
    await verifyTrackerRuntime(sql, true, runtime, range);
}

export async function inspectTrackerState(sql: postgres.Sql, config: DatabaseConfiguration, canonicalize = false, range: TrackerRange = "0030", retirementReference?: Retirement0037) {
    verifyWp4Target(config);
    const identity = await verifyDatabaseIdentity(sql as unknown as IdentitySql, config);
    assert.equal(identity.verification, "cluster"); assert.equal(identity.cluster, "7678069749886157684");
    return inspectTrackerCatalogState(sql, trackerDigest({ environment: config.environment, approved: config.identity, identity }), canonicalize, TRACKER_RUNTIME, range, retirementReference);
}
// Shared by the explicitly isolated harness after its own native-cluster receipt checks.
export async function inspectTrackerCatalogState(sql: postgres.Sql, target: string, canonicalize = false, runtime = TRACKER_RUNTIME, range: TrackerRange = "0030", retirementReference?: Retirement0037) {
    const source = trackerSource(range);
    const ledger:TrackerLedger = Array.from(await sql`select id,hash,created_at::text as created_at from drizzle.__drizzle_migrations order by created_at,id`, r=>({id:r.id,hash:r.hash,created_at:r.created_at}));
    const entries = ledger.length === 30 ? 30 : source.end; verifyTrackerLedger(ledger, entries, range);
    if (entries === 30 || canonicalize) await verifyTrackerCatalog(sql, entries, canonicalize, range);
    await verifyTrackerRuntime(sql, entries === source.end, runtime, range);
    if (range === "0037" && entries === 38 && !canonicalize) await verify0037Routines(sql);
    const retirement = range === "0037" && (entries === 30 || retirementReference) ? await inspectRetirement0037(sql, entries === 30 ? undefined : retirementReference) : undefined;
    const snapshot = entries === 30 ? source.before : source.snapshot;
    const columns = await sql`select c.relname,a.attname,format_type(a.atttypid,a.atttypmod) as type,a.attnotnull,
        pg_get_expr(d.adbin,d.adrelid) as default_value,a.attacl::text from pg_attribute a join pg_class c on c.oid=a.attrelid
        left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum where c.relnamespace='public'::regnamespace and a.attnum>0 and not a.attisdropped order by c.relname,a.attnum`;
    const relations = await sql`select c.relname,c.relkind,c.relowner::text,c.relacl::text,c.relrowsecurity,c.relforcerowsecurity from pg_class c
        where c.relnamespace='public'::regnamespace and not exists(select 1 from pg_depend d where d.classid='pg_class'::regclass and d.objid=c.oid and d.deptype='e') order by c.relname`;
    assert.equal(relations.filter(r => r.relkind === "r").length, Object.keys(snapshot.tables).length);
    const constraints = await sql`select c.relname,k.conname,k.contype,k.convalidated,k.condeferrable,k.condeferred,pg_get_constraintdef(k.oid) as definition,
        array(select a.attname from unnest(k.conkey) with ordinality x(num,ord) join pg_attribute a on a.attrelid=k.conrelid and a.attnum=x.num order by x.ord) as columns
        from pg_constraint k join pg_class c on c.oid=k.conrelid where c.relnamespace='public'::regnamespace order by c.relname,k.conname`;
    const indexes = await sql`select tablename,indexname,indexdef from pg_indexes where schemaname='public' order by tablename,indexname`;
    const triggers = await sql`select c.relname,t.tgname,t.tgenabled,pg_get_triggerdef(t.oid) as definition from pg_trigger t join pg_class c on c.oid=t.tgrelid
        where c.relnamespace='public'::regnamespace and not t.tgisinternal order by c.relname,t.tgname`;
    const routines = await sql`select p.oid::regprocedure::text as name,p.proowner::text,p.proacl::text,pg_get_functiondef(p.oid) as definition from pg_proc p
        where p.pronamespace='public'::regnamespace and not exists(select 1 from pg_depend d where d.classid='pg_proc'::regclass and d.objid=p.oid and d.deptype='e') order by name`;
    const types = await sql`select typname,typtype,typowner::text,typacl::text from pg_type where typnamespace='public'::regnamespace and typtype in ('d','e','r','m') order by typname`;
    const namespaces=await sql`select nspname,pg_get_userbyid(nspowner) as owner,nspacl::text from pg_namespace where nspname in ('public','drizzle') order by nspname`;
    const definitions = await sql`select sequencename,start_value::text,min_value::text,max_value::text,increment_by::text,cycle,cache_size::text from pg_sequences where schemaname='public' order by sequencename`;
    assert.equal(definitions.length, Object.values(snapshot.tables).flatMap(t => Object.values((t as {columns: Record<string, {type: string}>}).columns).filter(c => c.type === "serial")).length);
    const sequences: Record<string, unknown> = {};
    for (const definition of definitions) {
        assert.match(definition.sequencename, /^[a-z_][a-z0-9_]*$/);
        const [value] = await sql`select last_value::text,is_called from ${sql(`public.${definition.sequencename}`)}`;
        sequences[definition.sequencename] = { definition, value };
    }
    const [ledgerSequence] = await sql`select last_value::text,is_called from drizzle.__drizzle_migrations_id_seq`;
    assert.equal(ledgerSequence.is_called, true); assert(BigInt(ledgerSequence.last_value) >= BigInt(ledger.at(-1)!.id));
    const oldNames = Object.values(source.before.tables).map(t => (t as { name: string }).name).sort();
    const fingerprints: Record<string, unknown> = {};
    for (const name of oldNames) {
        const oldColumns = Object.keys(source.before.tables[`public.${name}`].columns);
        const omitted = Object.keys(snapshot.tables[`public.${name}`].columns).filter(c => !oldColumns.includes(c));
        const [row] = await sql`select count(*)::text as count,encode(sha256(convert_to(coalesce(string_agg(h,'' order by h),''),'UTF8')),'hex') as hash
            from (select encode(sha256(convert_to((to_jsonb(t)-${omitted}::text[])::text,'UTF8')),'hex') as h from ${sql(`public.${name}`)} t) q`;
        fingerprints[name] = row;
    }
    if (retirement) {
        fingerprints.co_adviser_review_assignments = retirement.co;
        fingerprints.group_message_read_states = retirement.readers;
    }
    const added = range === "0037" ? routineContract0037() : undefined;
    const preservedTriggers = added ? triggers.filter(t => !added.triggers.some(a => a.added && a.table === t.relname && a.name === t.tgname)) : triggers;
    const preservedRoutines = added ? routines.filter(r => !added.functions.some(a => a.added && String(r.name).replace(/^public\./, "") === `${a.name}()`)) : routines;
    const oldIndexes = new Set(Object.values(source.before.tables).flatMap(t => { const row = t as { name: string; indexes: object; uniqueConstraints: object; compositePrimaryKeys: object; columns: Record<string, { primaryKey: boolean }> };
        return [...Object.keys(row.indexes), ...Object.keys(row.uniqueConstraints), ...Object.keys(row.compositePrimaryKeys), ...(Object.values(row.columns).some(c => c.primaryKey) ? [`${row.name}_pkey`] : [])].map(n => n.slice(0,63)); }));
    const oldRelations = relations.filter(r => oldNames.includes(r.relname) || oldIndexes.has(r.relname) || Object.hasOwn(source.before.tables, `public.${r.relname.replace(/_id_seq$/, "")}`));
    const oldColumns = columns.filter(r => source.before.tables[`public.${r.relname}`]?.columns[r.attname]);
    const oldConstraints = preservedTrackerConstraints(constraints, range);
    // Only source-verified CHECK replacements and individually verified new routines/triggers
    // are separated out. Every unaffected predecessor definition stays fingerprinted.
    const preservation = { fingerprints, relations: oldRelations, columns: oldColumns, constraints: oldConstraints,
        indexes: indexes.filter(r=>oldIndexes.has(r.indexname)), triggers: preservedTriggers, routines: preservedRoutines, types, namespaces,
        ...(retirement ? {retiredAssignmentIds: retirement.coIds, retirementInput: retirement.input} : {}),
        sequences: Object.fromEntries(Object.entries(sequences).filter(([n])=>!runtimeSequences(range).includes(n))), ledger: ledger.slice(0,30) };
    return { target, entries, ledger, ledgerSequence, retirement, preservedData: trackerDigest(preservation),
        catalog: trackerDigest({ relations, columns, constraints, indexes, triggers, routines, types, namespaces, sequences }),
        source: source.hash, canonicalVerified: entries === 30 || canonicalize && (range !== "0037" || !!retirementReference) };
}
export type TrackerState = Awaited<ReturnType<typeof inspectTrackerCatalogState>>;
export async function verifyTrackerTransition(sql: postgres.Sql, range: TrackerRange = "0030") {
    const [r] = await sql`select exists(select 1 from public.research_papers where milestone_template_id is not null or milestone_template_assigned_at is not null or milestone_template_revision is not null) as papers,
        exists(select 1 from public.research_milestones where verification_type<>'manuscript' or description<>'' or completion_criteria<>'' or template_id is not null or template_requirement_id is not null or display_sequence is not null
            or baseline_due_date is not null or effective_due_date is not null or extension_reason is not null or extended_by is not null or extended_at is not null or current_manual_attempt_id is not null) as milestones,
        exists(select 1 from public.research_milestone_templates) or exists(select 1 from public.research_milestone_template_requirements) or exists(select 1 from public.research_milestone_verification_attempts) as seeded`;
    assert.deepEqual({ ...r }, { papers: false, milestones: false, seeded: false });
    if (range !== "0030") {
        const [added] = await sql`select exists(select 1 from public.announcements) or exists(select 1 from public.announcement_targets) or exists(select 1 from public.revision_group_responses) as seeded,
            exists(select 1 from public.research_papers where archived_at is not null) or exists(select 1 from public.task_notes where revision_submission_id is not null or revision_item_id is not null) or exists(select 1 from public.notifications where announcement_id is not null) as changed`;
        assert.deepEqual({...added}, {seeded: false, changed: false});
    }
    if (range === "0037") {
        for (const table of ["academic_evaluation_results", "research_clearances", "research_adviser_designations", "research_group_adviser_assignments"]) {
            const [r] = await sql`select count(*)::int as count from ${sql(`public.${table}`)}`; assert.equal(r.count, 0);
        }
        // 0035 must bind exactly the old resolver's chosen document; never fabricate clearance.
        const [binding] = await sql`select exists(select 1 from public.repositories r where r.submission_id is distinct from
            (select s.id from public.submissions s join public.research_papers p on p.id=s.paper_id where s.paper_id=r.paper_id
                and s.status='Approved' and (not r.is_published or p.status='Approved') order by s.submitted_at desc,s.id desc limit 1)) as invalid`;
        assert.equal(binding.invalid, false);
    }
    for (const name of runtimeSequences(range)) { const [r] = await sql`select last_value::text,is_called from ${sql(`public.${name}`)}`; assert.deepEqual({ ...r }, { last_value: "1", is_called: false }); }
}
export function verifyTrackerPreservation(before: TrackerState, after: TrackerState, range: TrackerRange = "0030") {
    verifyTrackerLedger(before.ledger,30,range); verifyTrackerLedger(after.ledger,trackerSource(range).end,range);
    assert.equal(after.target,before.target); assert.equal(after.preservedData,before.preservedData);
    if (range === "0037") { assert(before.retirement && after.retirement); verifyRetirement0037(before.retirement, after.retirement); }
    assert.deepEqual(after.ledger.slice(0,30),before.ledger);
    for (let i = 30; i < after.ledger.length; i++) assert.equal(BigInt(after.ledger[i].id),BigInt(before.ledgerSequence.last_value)+BigInt(i - 29));
    assert.equal(BigInt(after.ledgerSequence.last_value),BigInt(after.ledger.at(-1)!.id));
}
