// Exact 0037 adjunct to the existing operator; importing never connects or loads credentials.
import assert from "node:assert/strict";
import type postgres from "postgres";
import { trackerSource } from "./preview-tracker-source";

export function routineContract0037() {
    const source = trackerSource("0037");
    const functions: { name: string; body: string; config: string[] | null; added: boolean }[] = [];
    const triggers: { table: string; name: string; functionName: string; type: number; added: boolean }[] = [];
    for (const [index, migration] of source.migrations.entries()) {
        const sql = migration.sql.join("\n");
        const functionStart = functions.length, triggerStart = triggers.length;
        for (const match of sql.matchAll(/CREATE FUNCTION (?:public\.)?([a-z_]+)\(\) RETURNS trigger\s+LANGUAGE plpgsql(?: SET search_path = pg_catalog)? AS \$\$([\s\S]*?)\$\$;/g)) {
            functions.push({ name: match[1], body: match[2].replaceAll("\r\n", "\n"),
                config: match[0].includes("SET search_path = pg_catalog") ? ["search_path=pg_catalog"] : null, added: index >= 30 });
        }
        for (const match of sql.matchAll(/CREATE TRIGGER ([a-z_]+) (BEFORE|AFTER) ([A-Z ]+) ON (?:public\.)?([a-z_]+)\s+FOR EACH (ROW|STATEMENT) EXECUTE FUNCTION (?:public\.)?([a-z_]+)\(\);/g)) {
            const events: Record<string, number> = { INSERT: 4, DELETE: 8, UPDATE: 16, TRUNCATE: 32 };
            const type = (match[2] === "BEFORE" ? 2 : 0) + (match[5] === "ROW" ? 1 : 0) +
                match[3].split(" OR ").reduce((n, event) => { assert(event in events); return n + events[event]; }, 0);
            triggers.push({ table: match[4], name: match[1], functionName: match[6], type, added: index >= 30 });
        }
        assert.equal([...sql.matchAll(/CREATE FUNCTION /g)].length, functions.length - functionStart);
        assert.equal([...sql.matchAll(/CREATE TRIGGER /g)].length, triggers.length - triggerStart);
    }
    assert.equal(functions.length, 8); assert.equal(triggers.length, 24);
    return { functions: functions.sort((a, b) => a.name.localeCompare(b.name)),
        triggers: triggers.sort((a, b) => a.table.localeCompare(b.table) || a.name.localeCompare(b.name)) };
}

export function verify0037RoutineRows(functions: Record<string, unknown>[], triggers: Record<string, unknown>[]) {
    const expected = routineContract0037();
    assert.equal(functions.length, expected.functions.length);
    for (let i = 0; i < functions.length; i++) {
        const f = functions[i], wanted = expected.functions[i];
        assert.deepEqual({ ...f, oid: undefined, prosrc: undefined }, {
            oid: undefined, proname: wanted.name, prokind: "f", pronargs: 0, trigger_return: true,
            proretset: false, prosecdef: false, proleakproof: false, proisstrict: false, provolatile: "v", proparallel: "u",
            proconfig: wanted.config, prosrc: undefined, lanname: "plpgsql", owned: true, restricted: true,
        });
        assert.equal(String(f.prosrc).replaceAll("\r\n", "\n"), wanted.body);
    }
    assert.equal(triggers.length, expected.triggers.length);
    for (let i = 0; i < triggers.length; i++) {
        const wanted = expected.triggers[i], f = functions.find(f => f.proname === wanted.functionName);
        assert(f);
        assert.deepEqual({ ...triggers[i] }, { relname: wanted.table, tgname: wanted.name, function_oid: f.oid,
            tgtype: wanted.type, tgenabled: "O", tgnargs: 0, tgattr: "", no_when: true, args: "", no_constraint: true,
            tgdeferrable: false, tginitdeferred: false, tgoldtable: null, tgnewtable: null });
    }
}

export async function verify0037Routines(sql: postgres.Sql) {
    const functions = await sql`select p.oid::text as oid,p.proname,p.prokind::text,p.pronargs,p.prorettype='trigger'::regtype as trigger_return,
        p.proretset,p.prosecdef,p.proleakproof,p.proisstrict,p.provolatile::text,p.proparallel::text,p.proconfig,p.prosrc,
        l.lanname,p.proowner=(select oid from pg_roles where rolname=current_user) as owned,
        not exists(select 1 from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a where a.grantee<>p.proowner) as restricted
        from pg_proc p join pg_namespace n on n.oid=p.pronamespace join pg_language l on l.oid=p.prolang
        where n.nspname='public' and not exists(select 1 from pg_depend d where d.classid='pg_proc'::regclass and d.objid=p.oid and d.deptype='e') order by p.proname`;
    const triggers = await sql`select c.relname,g.tgname,g.tgfoid::text as function_oid,g.tgtype,g.tgenabled::text,
        g.tgnargs,g.tgattr::text,g.tgqual is null as no_when,encode(g.tgargs,'hex') as args,
        g.tgconstraint=0 as no_constraint,g.tgdeferrable,g.tginitdeferred,g.tgoldtable,g.tgnewtable
        from pg_trigger g join pg_class c on c.oid=g.tgrelid join pg_namespace n on n.oid=c.relnamespace
        where n.nspname='public' and not g.tgisinternal order by c.relname,g.tgname`;
    verify0037RoutineRows(functions, triggers);
}

type Fingerprint = { count: string; hash: string };
export type Retirement0037 = { coIds: number[]; started: string; input: string; finished?: string; co: Fingerprint; readers: Fingerprint };

// Predicate is taken verbatim from the exact pinned migration, not independently reinterpreted.
export function readerRetirementPredicate0037() {
    const sql = trackerSource("0037").migrations[36].sql.join("\n");
    const match = /DELETE FROM group_message_read_states rs WHERE ([\s\S]*);\s*$/.exec(sql);
    assert(match && match[1].startsWith("NOT EXISTS (") && !match[1].includes(";"));
    return match[1];
}

export function verifyRetirement0037(expected: Retirement0037, actual: Retirement0037) {
    assert.deepEqual(actual.coIds, expected.coIds);
    assert.deepEqual(actual.co, expected.co); assert.deepEqual(actual.readers, expected.readers);
    assert.equal(actual.started, expected.started); assert.equal(actual.input, expected.input);
    assert(actual.finished && Number(actual.finished) >= Number(expected.started));
    if (expected.finished) assert.equal(actual.finished, expected.finished);
}

// Only hashes and eligible assignment IDs leave PostgreSQL; never account/manuscript contents.
// Before: predict the exact after-state. After: verify those exact IDs and time bounds,
// then hash every row, retaining all fields on all historical/noneligible assignments.
export async function inspectRetirement0037(sql: postgres.Sql, reference?: Retirement0037): Promise<Retirement0037> {
    const [clock] = await sql`select extract(epoch from clock_timestamp())::text as now`;
    const coIds = reference?.coIds ?? Array.from(await sql`select id from public.co_adviser_review_assignments where state='open' order by id`, r => Number(r.id));
    assert(coIds.every((id, i) => Number.isSafeInteger(id) && id > 0 && (!i || coIds[i - 1] < id)));
    const input = reference?.input ?? String((await sql`select encode(sha256(convert_to(coalesce(string_agg(h,'' order by h),''),'UTF8')),'hex') as hash from
        (select 'co:' || to_jsonb(t)::text as h from public.co_adviser_review_assignments t
         union all select 'reader:' || to_jsonb(t)::text as h from public.group_message_read_states t) q`)[0].hash);
    const started = reference?.started ?? String(clock.now), finished = reference ? reference.finished ?? String(clock.now) : undefined;
    if (reference) {
        const [valid] = await sql`select count(*)::int as count,coalesce(bool_and(state='closed' and closed_by is null and closure_reason is not null and closure_reason='rae-01-retired'
            and closed_at is not null and extract(epoch from closed_at)>=greatest(${started}::numeric,extract(epoch from created_at))
            and extract(epoch from closed_at)<=greatest(${finished!}::numeric,extract(epoch from created_at))),true) as valid
            from public.co_adviser_review_assignments where id=any(${coIds}::int[])`;
        assert.equal(valid.count, coIds.length); assert.equal(valid.valid, true);
    }
    const [co] = await sql`select count(*)::text as count,encode(sha256(convert_to(coalesce(string_agg(h,'' order by h),''),'UTF8')),'hex') as hash from
        (select encode(sha256(convert_to((case when id=any(${coIds}::int[]) then
            (to_jsonb(t)-'state'-'closed_at'-'closed_by'-'closure_reason') || jsonb_build_object('state','closed','closed_by',null,'closure_reason','rae-01-retired')
            else to_jsonb(t) end)::text,'UTF8')),'hex') as h from public.co_adviser_review_assignments t) q`;
    // The exact removal predicate is used only before migration. After, every remaining cursor is hashed.
    const keep = reference ? "true" : `NOT (${readerRetirementPredicate0037()})`;
    const [readers] = await sql.unsafe(`select count(*)::text as count,encode(sha256(convert_to(coalesce(string_agg(h,'' order by h),''),'UTF8')),'hex') as hash from
        (select encode(sha256(convert_to(to_jsonb(rs)::text,'UTF8')),'hex') as h from public.group_message_read_states rs where ${keep}) q`);
    const result = { coIds, started, input, ...(finished ? { finished } : {}), co: { count: String(co.count), hash: String(co.hash) },
        readers: { count: String(readers.count), hash: String(readers.hash) } };
    if (reference) verifyRetirement0037(reference, result);
    return result;
}
