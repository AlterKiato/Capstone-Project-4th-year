import "server-only";
import { and, asc, count, countDistinct, eq, isNull, isNotNull, or, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";
import { currentMainAdviserPredicate } from "./research-supervision.repository";
import { adviserGroupPredicate, currentResearchAdviserPredicate } from "./research-adviser.repository";
import { milestoneAwaitingSql, milestoneCompletionSql } from "./research-progress-predicate";
import type { z } from "zod";
import type { trackerQuerySchema } from "@/lib/validations/research-progress";

const { researchPapers: p, researchGroups: g, researchMilestones: m, groupMembers, users, researchMilestoneVerificationAttempts: a } = schema;
type Database = PostgresJsDatabase<typeof schema>;
export type TrackerQuery = z.infer<typeof trackerQuerySchema>;
export const TRACKER_PAGE_SIZE = 25;
export function createResearchTrackerRepository(database: Database) {
    return { async read(actorId: number, roleId: number, query: TrackerQuery) {
        return database.transaction(async tx => {
            const authority = roleId === 2 ? adviserGroupPredicate(actorId, sql`research_groups.id`) : roleId === 3
                ? sql`exists(select 1 from ${users} where ${users.id} = ${actorId} and ${users.roleId} = 3 and ${users.isActive} = true)
                    and exists(select 1 from ${groupMembers} where ${groupMembers.groupId} = ${g.id} and ${groupMembers.userId} = ${actorId})`
                : sql`false`;
            const [actor] = await tx.select({ id: users.id }).from(users).where(and(eq(users.id, actorId), eq(users.roleId, roleId), eq(users.isActive, true),
                roleId === 2 ? sql`(${currentMainAdviserPredicate(actorId)} or ${currentResearchAdviserPredicate(actorId)})` : roleId === 3 ? sql`true` : sql`false`));
            if (!actor || (roleId === 3 && query.archived)) return null;
            const cohort = and(authority, query.schoolYear ? eq(g.schoolYear, query.schoolYear) : undefined,
                query.strand ? eq(g.strand, query.strand) : undefined, query.section ? eq(g.section, query.section) : undefined);
            const active = and(cohort, eq(g.status, "active"), isNull(p.archivedAt));
            const completed = milestoneCompletionSql(), awaiting = milestoneAwaitingSql();
            const overdue = sql`${m.id} is not null and coalesce(${m.effectiveDueDate},${m.dueDate}) < (current_timestamp at time zone 'Asia/Manila')::date`;
            const verifiedCount = sql<number>`coalesce(sum(case when ${completed} then 1 else 0 end),0)`.mapWith(Number);
            const overdueCount = sql<number>`coalesce(sum(case when ${overdue} then 1 else 0 end),0)`.mapWith(Number);
            const awaitingCount = sql<number>`coalesce(sum(case when ${awaiting} then 1 else 0 end),0)`.mapWith(Number);
            const [summary] = await tx.select({ papers: countDistinct(p.id), configuredPapers: sql<number>`count(distinct case when ${m.id} is not null then ${p.id} end)`.mapWith(Number),
                configured: count(m.id), verified: verifiedCount, overdue: overdueCount, awaiting: awaitingCount })
                .from(p).innerJoin(g, eq(g.id, p.groupId)).leftJoin(m, eq(m.paperId, p.id)).where(active);
            const where = roleId === 2 && query.archived && query.view === "overview"
                ? and(cohort, or(eq(g.status, "archived"), and(eq(g.status, "active"), isNotNull(p.archivedAt)))) : active;
            const papers = query.view === "overview" ? await tx.select({ id: p.id, title: p.title, groupId: g.id, groupName: g.groupName,
                schoolYear: g.schoolYear, strand: g.strand, section: g.section, groupStatus: g.status,
                configured: count(m.id), verified: verifiedCount, overdue: overdueCount, awaiting: awaitingCount })
                .from(p).innerJoin(g, eq(g.id, p.groupId)).leftJoin(m, eq(m.paperId, p.id)).where(where)
                .groupBy(p.id, g.id).orderBy(asc(p.id)).limit(TRACKER_PAGE_SIZE + 1).offset((query.page - 1) * TRACKER_PAGE_SIZE) : [];
            const queue = query.view === "queue" && roleId === 2 ? await tx.select({ id: m.id, paperId: p.id, paperTitle: p.title,
                title: m.title, verificationType: m.verificationType, groupName: g.groupName, schoolYear: g.schoolYear, strand: g.strand, section: g.section,
                pendingId: a.id, requestedAt: a.requestedAt })
                .from(m).innerJoin(p, eq(p.id, m.paperId)).innerJoin(g, eq(g.id, p.groupId))
                .leftJoin(a, and(eq(a.milestoneId, m.id), eq(a.state, "Pending"))).where(and(active, awaiting))
                .orderBy(asc(p.id), asc(m.id)).limit(TRACKER_PAGE_SIZE + 1).offset((query.page - 1) * TRACKER_PAGE_SIZE) : [];
            return { summary: { configured: Number(summary?.configured ?? 0), verified: Number(summary?.verified ?? 0),
                papers: Number(summary?.papers ?? 0), unconfigured: Number(summary?.papers ?? 0) - Number(summary?.configuredPapers ?? 0),
                overdue: Number(summary?.overdue ?? 0), awaiting: Number(summary?.awaiting ?? 0) },
                papers: papers.slice(0, TRACKER_PAGE_SIZE), queue: queue.slice(0, TRACKER_PAGE_SIZE),
                hasMore: papers.length > TRACKER_PAGE_SIZE || queue.length > TRACKER_PAGE_SIZE, page: query.page, canManage: roleId === 2 };
        }, { isolationLevel: "repeatable read", accessMode: "read only" });
    } };
}
