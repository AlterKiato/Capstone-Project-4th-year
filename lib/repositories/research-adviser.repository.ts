import "server-only";
import { and, asc, desc, eq, inArray, isNull, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { activityLogs, mainAdviserDesignation, researchAdviserDesignations as designations,
    researchGroupAdviserAssignments as assignments, researchGroups, users, academicSections } from "@/db/schema";
import { currentMainAdviserPredicate, lockCurrentMainAdviser } from "./research-supervision.repository";
import { reconcileMessageReaders } from "./group-message-read-state.repository";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Explicit review/progress scope; reserved institutional/academic writers still use Main-only helpers. */
export function adviserGroupPredicate(userId: number, groupId: SQL) {
    return sql`(${currentMainAdviserPredicate(userId)} or (${assignedResearchAdviserPredicate(userId, groupId)}))`;
}

/** Accounts -> singleton -> RA designation -> group -> assignment. Caller takes the existing paper advisory lock first. */
export async function lockReviewAdviserIdentity(tx: Transaction, actorId: number): Promise<"main" | "research" | null> {
    const main = await lockCurrentMainAdviser(tx, actorId);
    const [designation] = main ? [] : await tx.select({ id: designations.id }).from(designations)
        .where(and(eq(designations.adviserId, actorId), isNull(designations.revokedAt), currentResearchAdviserPredicate(actorId))).for("share");
    if (!main && !designation) return null;
    return main ? "main" : "research";
}

export async function lockGroupReviewAdviser(tx: Transaction, actorId: number, groupId: number, groupLock: "share" | "update" = "share"): Promise<"main" | "research" | null> {
    const authority = await lockReviewAdviserIdentity(tx, actorId);
    if (!authority) return null;
    const [group] = await tx.select({ status: researchGroups.status }).from(researchGroups).where(eq(researchGroups.id, groupId)).for(groupLock);
    if (!group) return null;
    if (authority === "main") return "main";
    if (group.status !== "active") return null;
    const [assignment] = await tx.select({ id: assignments.id }).from(assignments)
        .innerJoin(designations, eq(designations.id, assignments.designationId))
        .where(and(eq(assignments.groupId, groupId), eq(designations.adviserId, actorId), isNull(designations.revokedAt), isNull(assignments.endedAt)))
        .for("share", { of: assignments });
    return assignment ? "research" : null;
}

/** Foundation scope only. Callers must separately authorize each future operation. */
export function currentResearchAdviserPredicate(userId: number | SQL) {
    return sql`exists (select 1 from research_adviser_designations ra join users ra_account on ra_account.id=ra.adviser_id
        where ra.adviser_id=${userId} and ra.revoked_at is null and ra_account.is_active=true and ra_account.role_id=2
        and not exists (select 1 from main_adviser_designation m where m.id=1 and m.main_adviser_id=ra.adviser_id))`;
}

export function assignedResearchAdviserPredicate(userId: number | SQL, groupId: number | SQL) {
    return sql`${currentResearchAdviserPredicate(userId)} and exists (
        select 1 from research_group_adviser_assignments ga join research_adviser_designations ra on ra.id=ga.designation_id
        join research_groups ra_group on ra_group.id=ga.group_id
        where ga.group_id=${groupId} and ra.adviser_id=${userId} and ga.ended_at is null
        and ra.revoked_at is null and ra_group.status='active')`;
}

export async function findCurrentResearchAdviser(userId: number) {
    const [row] = await db.select({ designationId: designations.id, position: designations.position }).from(designations)
        .where(and(eq(designations.adviserId, userId), isNull(designations.revokedAt), currentResearchAdviserPredicate(userId)));
    return row ?? null;
}

export async function hasAssignedResearchGroupScope(userId: number, groupId: number) {
    const [row] = await db.select({ id: researchGroups.id }).from(researchGroups)
        .where(and(eq(researchGroups.id, groupId), assignedResearchAdviserPredicate(userId, groupId)));
    return Boolean(row);
}

/** Only the display name is editable here; cohort, ownership, membership and lifecycle remain reserved. */
export async function renameResearchGroup(actorId: number, groupId: number, expectedName: string, name: string) {
    return db.transaction(async tx => {
        if (!await lockGroupReviewAdviser(tx, actorId, groupId, "update")) return { kind: "denied" } as const;
        const [group] = await tx.select().from(researchGroups).where(eq(researchGroups.id, groupId));
        if (group.status !== "active") return { kind: "ineligible" } as const;
        if (group.groupName !== expectedName) return { kind: "stale" } as const;
        if (group.groupName === name) return { kind: "unchanged" } as const;
        await tx.update(researchGroups).set({ groupName: name, updatedAt: new Date() }).where(eq(researchGroups.id, groupId));
        await tx.insert(activityLogs).values({ userId: actorId, action: "Research Group Details Updated", description: `Group ${groupId}; display name updated.` });
        return { kind: "updated" } as const;
    });
}

/** Accounts ascending -> singleton -> designation -> groups -> assignments.
 * Called during designation removal/account deactivation with account and singleton locks held. */
export async function revokeResearchAdviser(tx: Transaction, actorId: number, designationId: number) {
    const [revoked] = await tx.update(designations).set({ revokedBy: actorId,
        revokedAt: sql`greatest(clock_timestamp(), ${designations.designatedAt})` })
        .where(and(eq(designations.id, designationId), isNull(designations.revokedAt)))
        .returning({ adviserId: designations.adviserId });
    if (!revoked) return;
    const groups = await tx.select({ groupId: assignments.groupId }).from(assignments)
        .where(and(eq(assignments.designationId, designationId), isNull(assignments.endedAt)));
    if (groups.length) await tx.select({ id: researchGroups.id }).from(researchGroups)
        .where(inArray(researchGroups.id, groups.map(g => g.groupId))).orderBy(asc(researchGroups.id)).for("update");
    const ended = await tx.update(assignments).set({ endedBy: actorId,
        endedAt: sql`greatest(clock_timestamp(), ${assignments.assignedAt})` })
        .where(and(eq(assignments.designationId, designationId), isNull(assignments.endedAt)))
        .returning({ id: assignments.id, groupId: assignments.groupId });
    await tx.insert(activityLogs).values({ userId: actorId, action: "Research Adviser Designation Removed",
        description: `Designation ${designationId}; Adviser ${revoked.adviserId}; closed ${ended.length} group assignments.` });
    if (ended.length) await tx.insert(activityLogs).values(ended.map(a => ({ userId: actorId,
        action: "Research Group Adviser Assignment Closed", description: `Group ${a.groupId}; assignment ${a.id}; designation-revoked.` })));
    await reconcileMessageReaders(tx, groups.map(g => g.groupId));
}

export async function replaceResearchAdviser(actorId: number, input: { position: 1 | 2; adviserId: number | null; expectedRevision: number }) {
    return db.transaction(async tx => {
        const accounts = await tx.select({ id: users.id, roleId: users.roleId, isActive: users.isActive }).from(users)
            .where(inArray(users.id, input.adviserId === null ? [actorId] : [actorId, input.adviserId])).orderBy(asc(users.id)).for("update");
        const actor = accounts.find(a => a.id === actorId);
        if (!actor?.isActive || actor.roleId !== 1) return { kind: "denied" } as const;
        const [main] = await tx.select().from(mainAdviserDesignation).where(eq(mainAdviserDesignation.id, 1)).for("update");
        if (!main) throw Error("Supervision configuration unavailable.");
        if (main.revision !== input.expectedRevision) return { kind: "stale" } as const;
        if (input.adviserId !== null) {
            const target = accounts.find(a => a.id === input.adviserId);
            if (!target?.isActive || target.roleId !== 2 || main.mainAdviserId === target.id) return { kind: "ineligible" } as const;
        }
        const active = await tx.select().from(designations).where(isNull(designations.revokedAt)).orderBy(asc(designations.position)).for("update");
        const old = active.find(d => d.position === input.position);
        if ((old?.adviserId ?? null) === input.adviserId) return { kind: "unchanged" } as const;
        if (active.some(d => d.position !== input.position && d.adviserId === input.adviserId)) return { kind: "ineligible" } as const;
        if (old) await revokeResearchAdviser(tx, actorId, old.id);
        if (input.adviserId !== null) {
            const [created] = await tx.insert(designations).values({ position: input.position, adviserId: input.adviserId, designatedBy: actorId }).returning({ id: designations.id });
            await tx.insert(activityLogs).values({ userId: actorId, action: "Research Adviser Designated",
                description: `Position ${input.position}; designation ${created.id}; Adviser ${input.adviserId}.` });
        }
        await tx.update(mainAdviserDesignation).set({ revision: sql`${mainAdviserDesignation.revision} + 1`, updatedBy: actorId, updatedAt: new Date() })
            .where(eq(mainAdviserDesignation.id, 1));
        return { kind: "updated" } as const;
    });
}

export async function readGroupResearchAdviser(actorId: number, groupId: number) {
    return db.transaction(async tx => {
        if (!await lockCurrentMainAdviser(tx, actorId)) return null;
        const [group] = await tx.select({ status: researchGroups.status }).from(researchGroups).where(eq(researchGroups.id, groupId)).for("share");
        if (!group) return null;
        const [latest] = await tx.select().from(assignments).where(eq(assignments.groupId, groupId)).orderBy(desc(assignments.id)).limit(1);
        const eligible = await tx.select({ id: designations.id, adviserId: users.id, firstName: users.firstName, lastName: users.lastName })
            .from(designations).innerJoin(users, eq(users.id, designations.adviserId))
            .where(and(isNull(designations.revokedAt), currentResearchAdviserPredicate(sql`${users.id}`))).orderBy(asc(designations.position));
        return { revision: latest ? latest.id * 2 + (latest.endedAt ? 1 : 0) : 0, designationId: latest && !latest.endedAt ? latest.designationId : null,
            eligible, active: group.status === "active" };
    });
}

export async function readBulkResearchAdviserAssignments(actorId: number) {
    return db.transaction(async tx => {
        if (!await lockCurrentMainAdviser(tx, actorId)) return null;
        const groups = await tx.select({ id: researchGroups.id, name: researchGroups.groupName,
            schoolYear: researchGroups.schoolYear, strand: researchGroups.strand, section: researchGroups.section,
            designationId: sql<number | null>`(select a.designation_id from research_group_adviser_assignments a where a.group_id=${researchGroups.id} and a.ended_at is null)`,
            revision: sql<number>`coalesce((select a.id*2 + case when a.ended_at is null then 0 else 1 end from research_group_adviser_assignments a where a.group_id=${researchGroups.id} order by a.id desc limit 1),0)` })
            .from(researchGroups).where(eq(researchGroups.status, "active")).orderBy(asc(researchGroups.groupName), asc(researchGroups.id));
        const eligible = await tx.select({ id: designations.id, firstName: users.firstName, lastName: users.lastName })
            .from(designations).innerJoin(users, eq(users.id, designations.adviserId))
            .where(and(isNull(designations.revokedAt), currentResearchAdviserPredicate(sql`${users.id}`))).orderBy(asc(designations.position));
        const catalog = await tx.select({ schoolYear: academicSections.schoolYear, strand: academicSections.strand, section: academicSections.section })
            .from(academicSections).where(eq(academicSections.isActive, true));
        return { groups, eligible, catalog };
    });
}

type AssignmentChange = { groupId: number; expectedRevision: number };
export async function assignGroupResearchAdviser(actorId: number, input: AssignmentChange & { designationId: number | null }) {
    return assignGroupsResearchAdviser(actorId, { groups: [{ groupId: input.groupId, expectedRevision: input.expectedRevision }], designationId: input.designationId });
}

export async function assignGroupsResearchAdviser(actorId: number, input: { groups: AssignmentChange[]; designationId: number | null }) {
    return db.transaction(async tx => {
        // Validate the entire batch before any assignment/history/audit mutation.
        if (!input.groups.length || input.groups.length > 200 || new Set(input.groups.map(g => g.groupId)).size !== input.groups.length) return { kind: "ineligible" } as const;
        const [hint] = input.designationId === null ? [] : await tx.select({ adviserId: designations.adviserId }).from(designations).where(eq(designations.id, input.designationId));
        const accounts = await lockCurrentMainAdviser(tx, actorId, hint ? [hint.adviserId] : []);
        if (!accounts) return { kind: "denied" } as const;
        if (input.designationId !== null) {
            const [target] = await tx.select().from(designations).where(eq(designations.id, input.designationId)).for("share");
            const account = accounts.find(a => a.id === target?.adviserId);
            if (!target || target.revokedAt || !account?.isActive || account.roleId !== 2 || account.id === actorId) return { kind: "ineligible" } as const;
        }
        const ordered = [...input.groups].sort((a, b) => a.groupId - b.groupId);
        // Match designation revocation's groups-before-assignments lock order.
        const locked = await tx.select({ id: researchGroups.id, status: researchGroups.status }).from(researchGroups)
            .where(inArray(researchGroups.id, ordered.map(g => g.groupId))).orderBy(asc(researchGroups.id)).for("update");
        if (locked.length !== ordered.length || locked.some(g => g.status !== "active")) return { kind: "ineligible" } as const;
        const changes = [];
        for (const group of ordered) {
            const [latest] = await tx.select().from(assignments).where(eq(assignments.groupId, group.groupId)).orderBy(desc(assignments.id)).limit(1).for("update");
            if ((latest ? latest.id * 2 + (latest.endedAt ? 1 : 0) : 0) !== group.expectedRevision) return { kind: "stale" } as const;
            const current = latest && !latest.endedAt ? latest : null;
            if ((current?.designationId ?? null) !== input.designationId) changes.push({ groupId: group.groupId, current });
        }
        if (!changes.length) return { kind: "unchanged" } as const;
        for (const { groupId, current } of changes) {
            if (current) await tx.update(assignments).set({ endedBy: actorId, endedAt: sql`greatest(clock_timestamp(), ${assignments.assignedAt})` }).where(eq(assignments.id, current.id));
            if (input.designationId !== null) await tx.insert(assignments).values({ groupId, designationId: input.designationId, assignedBy: actorId });
            await tx.insert(activityLogs).values({ userId: actorId, action: "Research Group Adviser Assigned",
                description: `Group ${groupId}; designation ${current?.designationId ?? "direct"} -> ${input.designationId ?? "direct"}.` });
        }
        await reconcileMessageReaders(tx, changes.map(g => g.groupId));
        return { kind: "updated", changed: changes.length } as const;
    });
}
