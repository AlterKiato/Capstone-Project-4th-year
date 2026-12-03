import "server-only";
import { and, asc, eq, getTableColumns, inArray, or, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";
import { currentMainAdviserPredicate, lockCurrentMainAdviser } from "./research-supervision.repository";
import { localTrackerActivationIdentityMatches } from "@/lib/research-tracker-activation";

const { researchMilestoneTemplates: templates, researchMilestoneTemplateRequirements: requirements,
    researchPapers, researchMilestones, researchGroups, groupMembers, users, activityLogs } = schema;
type Database = PostgresJsDatabase<typeof schema>;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
type Draft = { name: string; schoolYear: string; requirements: Array<{ title: string; description: string; completionCriteria: string; verificationType: "manual" | "manuscript"; displaySequence: number; baselineDueDate: string }> };

export function createResearchMilestoneTemplateRepository(database: Database) {
    async function localActivationReady(tx: Transaction) {
        try {
            const identities = await tx.execute(sql`select current_database() as database, current_user as username, session_user as login,
                host(inet_server_addr()) as address, inet_server_port() as port,
                (select oid::text from pg_database where datname=current_database()) as oid,
                (select system_identifier::text from pg_control_system()) as cluster,
                (select pg_get_userbyid(datdba) from pg_database where datname=current_database()) as owner,
                (select rolsuper from pg_roles where rolname=current_user) as superuser`);
            const ledger = await tx.execute(sql`select id, hash, created_at::text as created_at
                from drizzle.__drizzle_migrations order by created_at, id`);
            return localTrackerActivationIdentityMatches(identities[0], Array.from(ledger));
        } catch { return false; }
    }
    return {
        // Display readiness is read-only; activation rechecks in its own locked transaction.
        async localActivationReady() {
            try {
                return await database.transaction(localActivationReady, { isolationLevel: "repeatable read", accessMode: "read only" });
            } catch { return false; }
        },
        async list(actorId: number, page: number, templateId?: number) {
            return database.transaction(async tx => {
                const [actor] = await tx.select({ id: users.id }).from(users).where(and(eq(users.id, actorId), currentMainAdviserPredicate(actorId)));
                if (!actor) return null;
                // Nest the correlation so Drizzle's single-table projection keeps both table qualifiers.
                const rows = await tx.select({ ...getTableColumns(templates), requirementCount: sql<number>`(select count(*) from ${requirements} where ${sql`${requirements.templateId} = ${templates.id}`})`.mapWith(Number) })
                    .from(templates).where(currentMainAdviserPredicate(actorId)).orderBy(asc(templates.id)).limit(21).offset((page - 1) * 20);
                const selectedId = templateId ?? rows[0]?.id;
                const [selected] = selectedId ? await tx.select().from(templates).where(and(eq(templates.id, selectedId), currentMainAdviserPredicate(actorId))) : [];
                const items = selected ? await tx.select().from(requirements).where(and(eq(requirements.templateId, selected.id), currentMainAdviserPredicate(actorId)))
                    .orderBy(asc(requirements.displaySequence)).limit(1000) : [];
                return { rows: rows.slice(0, 20), hasMore: rows.length > 20, selected: selected ? { ...selected, requirements: items } : null };
            }, { isolationLevel: "repeatable read", accessMode: "read only" });
        },
        async withOwner<T>(actorId: number, operation: (scope: {
            localActivationReady(): Promise<boolean>;
            importAlreadyProcessed(requestId: string): Promise<boolean>;
            create(draft: Draft): Promise<typeof templates.$inferSelect>;
            read(templateId: number): Promise<(typeof templates.$inferSelect & { requirements: Array<typeof requirements.$inferSelect> }) | undefined>;
            update(row: typeof templates.$inferSelect, draft: Draft): Promise<typeof templates.$inferSelect>;
            deleteDraft(row: typeof templates.$inferSelect): Promise<void>;
            activate(row: typeof templates.$inferSelect): Promise<typeof templates.$inferSelect>;
            revise(row: typeof templates.$inferSelect): Promise<typeof templates.$inferSelect>;
            log(action: string, templateId: number, description: string): Promise<void>;
        }) => Promise<T>): Promise<T | null> {
            return database.transaction(async tx => {
                await tx.execute(sql`set local lock_timeout = '3s'`);
                await tx.execute(sql`set local statement_timeout = '5s'`);
                if (!await lockCurrentMainAdviser(tx, actorId)) return null;
                async function details(row: typeof templates.$inferSelect) {
                    const rows = await tx.select().from(requirements).where(eq(requirements.templateId, row.id)).orderBy(asc(requirements.displaySequence), asc(requirements.id));
                    return { ...row, requirements: rows };
                }
                return operation({
                    localActivationReady: () => localActivationReady(tx),
                    async importAlreadyProcessed(requestId) {
                        // The existing actor row lock serializes same-actor saves.
                        // The audit marker commits atomically with the new Draft.
                        const [row] = await tx.select({ id: activityLogs.id }).from(activityLogs).where(and(
                            eq(activityLogs.userId, actorId), eq(activityLogs.action, "Research Milestone Template Created"),
                            sql`${activityLogs.description} like ${`%; import request ${requestId};%`}`)).limit(1);
                        return Boolean(row);
                    },
                    async create(draft) {
                        const [row] = await tx.insert(templates).values({ name: draft.name, schoolYear: draft.schoolYear }).returning();
                        if (!row) throw new Error("Template write unconfirmed.");
                        await insertRequirements(row.id, draft.requirements);
                        return row;
                    },
                    async read(templateId) {
                        const [row] = await tx.select().from(templates).where(eq(templates.id, templateId)).for("update");
                        return row ? details(row) : undefined;
                    },
                    async update(row, draft) {
                        if (row.lifecycleState !== "Draft") throw new Error("Activated and historical requirements are immutable.");
                        const [saved] = await tx.update(templates).set({ name: draft.name, schoolYear: draft.schoolYear, revision: row.revision + 1, updatedAt: sql`clock_timestamp()` })
                            .where(and(eq(templates.id, row.id), eq(templates.revision, row.revision), eq(templates.lifecycleState, "Draft"))).returning();
                        if (!saved) throw new Error("Template write unconfirmed.");
                        await tx.delete(requirements).where(eq(requirements.templateId, row.id));
                        await insertRequirements(row.id, draft.requirements);
                        return saved;
                    },
                    async deleteDraft(row) {
                        if (row.lifecycleState !== "Draft") throw new Error("Only Draft templates can be deleted.");
                        const [paper] = await tx.select({ id: researchPapers.id }).from(researchPapers)
                            .where(eq(researchPapers.milestoneTemplateId, row.id)).limit(1);
                        const ownedIds = tx.select({ id: requirements.id }).from(requirements).where(eq(requirements.templateId, row.id));
                        const [milestone] = await tx.select({ id: researchMilestones.id }).from(researchMilestones)
                            .where(or(eq(researchMilestones.templateId, row.id), inArray(researchMilestones.templateRequirementId, ownedIds))).limit(1);
                        if (paper || milestone) throw new Error("This template is referenced by research records and cannot be deleted.");
                        // read() holds the template row lock. RESTRICT foreign keys also
                        // reject racing references; any failure rolls back children and audit.
                        await tx.delete(requirements).where(eq(requirements.templateId, row.id));
                        const [deleted] = await tx.delete(templates).where(and(eq(templates.id, row.id),
                            eq(templates.revision, row.revision), eq(templates.lifecycleState, "Draft"))).returning({ id: templates.id });
                        if (!deleted) throw new Error("Template deletion unconfirmed.");
                    },
                    async activate(row) {
                        await tx.execute(sql`select pg_advisory_xact_lock(84386, 0)`);
                        if (row.lifecycleState !== "Draft") throw new Error("Only draft templates can be activated.");
                        const [active] = await tx.select({ id: templates.id }).from(templates).where(eq(templates.lifecycleState, "Active")).for("update");
                        if (active) {
                            const [savedActive] = await tx.update(templates).set({ lifecycleState: "Historical", updatedAt: sql`clock_timestamp()` })
                                .where(and(eq(templates.id, active.id), eq(templates.lifecycleState, "Active"))).returning();
                            if (!savedActive) throw new Error("Active template transition unconfirmed.");
                        }
                        const count = await tx.select({ id: requirements.id }).from(requirements).where(eq(requirements.templateId, row.id)).limit(1);
                        if (!count.length) throw new Error("An empty template cannot be activated.");
                        const [saved] = await tx.update(templates).set({ lifecycleState: "Active", activatedAt: sql`clock_timestamp()`, activatedBy: actorId,
                            revision: row.revision + 1, updatedAt: sql`clock_timestamp()` })
                            .where(and(eq(templates.id, row.id), eq(templates.revision, row.revision), eq(templates.lifecycleState, "Draft"))).returning();
                        if (!saved) throw new Error("Template activation unconfirmed.");
                        return saved;
                    },
                    async revise(row) {
                        // Copying immutable requirements does not change the active template.
                        // Do not wait for the assignment lock while holding its template row.
                        if (row.lifecycleState !== "Active" && row.lifecycleState !== "Historical") throw new Error("Invalid template revision source.");
                        const [draft] = await tx.insert(templates).values({ name: row.name, schoolYear: row.schoolYear, lifecycleState: "Draft" }).returning();
                        if (!draft) throw new Error("Template revision write unconfirmed.");
                        const oldRequirements = await tx.select().from(requirements).where(eq(requirements.templateId, row.id)).orderBy(asc(requirements.displaySequence), asc(requirements.id));
                        await insertRequirements(draft.id, oldRequirements.map(item => ({ title: item.title, description: item.description, completionCriteria: item.completionCriteria,
                            verificationType: item.verificationType as "manual" | "manuscript", displaySequence: item.displaySequence, baselineDueDate: item.baselineDueDate })));
                        return draft;
                    },
                    async log(action, templateId, description) {
                        await tx.insert(activityLogs).values({ userId: actorId, action, description: `Research milestone template ${templateId}; ${description}` });
                    },
                });
                async function insertRequirements(templateId: number, rows: Draft["requirements"]) {
                    if (new Set(rows.map(row => row.displaySequence)).size !== rows.length) throw new Error("Template display sequences must be unique.");
                    if (rows.length) await tx.insert(requirements).values(rows.map(row => ({ templateId, title: row.title, description: row.description,
                        completionCriteria: row.completionCriteria, verificationType: row.verificationType,
                        displaySequence: row.displaySequence, baselineDueDate: row.baselineDueDate })));
                }
            });
        },
        async createAssignedPaper(actorId: number, groupId: number, paper: typeof researchPapers.$inferInsert): Promise<{ paper: typeof researchPapers.$inferSelect; assignedTemplateId: number | null } | null> {
            return database.transaction(async tx => {
                await tx.execute(sql`set local lock_timeout = '3s'`);
                await tx.execute(sql`set local statement_timeout = '5s'`);
                const [actor] = await tx.select({ id: users.id, roleId: users.roleId, isActive: users.isActive }).from(users).where(eq(users.id, actorId)).for("update");
                if (!actor?.isActive || actor.roleId !== 3) return null;
                const [group] = await tx.select().from(researchGroups).where(eq(researchGroups.id, groupId)).for("share");
                if (!group || group.status !== "active") return null;
                const [member] = await tx.select({ id: groupMembers.id }).from(groupMembers)
                    .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, actorId))).for("share");
                if (!member) return null;
                await tx.execute(sql`select pg_advisory_xact_lock_shared(84386, 0)`);
                const [active] = await tx.select().from(templates).where(eq(templates.lifecycleState, "Active")).for("share");
                let applicable = active?.schoolYear === group.schoolYear ? active : undefined;
                if (applicable) {
                    const canonical = /^([1-9][0-9]{3})-([1-9][0-9]{3})$/.exec(group.schoolYear);
                    if (!canonical || Number(canonical[2]) !== Number(canonical[1]) + 1) applicable = undefined;
                }
                const [saved] = await tx.insert(researchPapers).values({
                    ...paper,
                    groupId,
                    milestoneTemplateId: applicable?.id ?? null,
                    milestoneTemplateAssignedAt: applicable ? sql`clock_timestamp()` : null,
                    milestoneTemplateRevision: applicable?.revision ?? null,
                }).returning();
                if (!saved) throw new Error("Research paper write unconfirmed.");
                if (applicable) {
                    const snapshots = await tx.select().from(requirements).where(eq(requirements.templateId, applicable.id)).orderBy(asc(requirements.displaySequence), asc(requirements.id));
                    if (!snapshots.length) throw new Error("Active template has no requirements.");
                    await tx.insert(researchMilestones).values(snapshots.map(row => ({
                        paperId: saved.id,
                        title: row.title,
                        dueDate: row.baselineDueDate,
                        verificationType: row.verificationType,
                        description: row.description,
                        completionCriteria: row.completionCriteria,
                        displaySequence: row.displaySequence,
                        templateRequirementId: row.id,
                        templateId: applicable.id,
                        baselineDueDate: row.baselineDueDate,
                        effectiveDueDate: row.baselineDueDate,
                    })));
                }
                await tx.insert(activityLogs).values({ userId: actorId, action: "Research Project Created",
                    description: `Research project ${saved.id}; milestone template ${applicable?.id ?? "none"}; ${applicable ? "requirements assigned" : "no applicable active template"}.` });
                return { paper: saved, assignedTemplateId: applicable?.id ?? null };
            });
        },
    };
}
