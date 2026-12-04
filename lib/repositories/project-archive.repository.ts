import "server-only";
import { and, asc, eq, gt, isNotNull, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";
import { SUBMISSION_LOCK_NAMESPACE } from "@/lib/constants/submission-lock";
import { eligibleGroupStudent, managedGroupAuthority } from "@/lib/auth/group-permissions";
import { mayArchiveProject } from "@/lib/project-archive";
import { lockCurrentMainAdviser } from "./research-supervision.repository";

export function createProjectArchiveRepository(database: PostgresJsDatabase<typeof schema>) {
    return { async change(actorId: number, roleId: number, input: { paperId: number; archive: boolean; expectedArchived: boolean; expectedStatus: string; reason?: string }) {
        return database.transaction(async tx => {
            await tx.execute(sql`set local lock_timeout = '3s'`);
            await tx.execute(sql`set local statement_timeout = '5s'`);
            await tx.execute(sql`select pg_advisory_xact_lock(${SUBMISSION_LOCK_NAMESPACE}, ${input.paperId})`);
            const { users, researchGroups: groups, groupMembers: members, researchPapers: papers, submissions, submissionUploadIntents: intents } = schema;
            const [account] = await tx.select().from(users).where(eq(users.id, actorId)).for("update");
            if (!account?.isActive || account.roleId !== roleId) return "denied" as const;
            if (roleId === 2 && (!await lockCurrentMainAdviser(tx, actorId) || input.archive)) return "denied" as const;
            if (roleId !== 2 && (roleId !== 3 || !eligibleGroupStudent(account))) return "denied" as const;
            const [hint] = await tx.select({ groupId: papers.groupId }).from(papers).where(eq(papers.id, input.paperId));
            if (!hint) return "denied" as const;
            const [group] = await tx.select().from(groups).where(eq(groups.id, hint.groupId)).for("share");
            const membership = group ? await tx.select().from(members).where(and(eq(members.groupId, group.id), eq(members.userId, actorId))).for("share") : [];
            if (!group || group.status !== "active" || roleId === 3 && !managedGroupAuthority(actorId, group, membership, [account]).isLeader) return "denied" as const;
            const history = await tx.select({ status: submissions.status }).from(submissions).where(eq(submissions.paperId, input.paperId)).orderBy(asc(submissions.id)).for("share");
            const [paper] = await tx.select().from(papers).where(eq(papers.id, input.paperId)).for("update");
            if (!paper || paper.groupId !== group.id) return "denied" as const;
            if (Boolean(paper.archivedAt) !== input.expectedArchived || paper.status !== input.expectedStatus) return "stale" as const;
            if (Boolean(paper.archivedAt) === input.archive) return "unchanged" as const;
            if (input.archive) {
                if (!input.reason?.trim() || input.reason.trim().length > 500) return "denied" as const;
                if (!mayArchiveProject(paper.status) || history.some(row => row.status === "Submitted" || row.status === "Under Review")) return "ineligible" as const;
                const pending = await tx.select({ id: intents.id }).from(intents).where(and(eq(intents.paperId, paper.id), eq(intents.state, "pending"), gt(intents.expiresAt, sql`clock_timestamp()`))).limit(1);
                if (pending.length) return "pending" as const;
            }
            await tx.update(papers).set({ archivedAt: input.archive ? sql`clock_timestamp()` : null }).where(eq(papers.id, paper.id));
            await tx.insert(schema.activityLogs).values({ userId: actorId, action: input.archive ? "Research Project Archived" : "Research Project Restored",
                description: `Paper ${paper.id}; group ${group.id}; academic status preserved: ${paper.status}.${input.archive ? ` Archive reason: ${JSON.stringify(input.reason!.trim())}` : ""}` });
            return "saved" as const;
        });
    },
    /** Server-only delivery audience, resolved after the archive commits. No client recipient IDs. */
    async archiveAudience(paperId: number) {
        const { researchPapers: papers, researchGroups: groups, groupMembers: members, users } = schema;
        const [paper] = await database.select({ groupId: papers.groupId, title: papers.title }).from(papers)
            .innerJoin(groups, eq(groups.id, papers.groupId))
            .where(and(eq(papers.id, paperId), isNotNull(papers.archivedAt), eq(groups.status, "active")));
        if (!paper) return null;
        const recipients = await database.select({ id: users.id }).from(members).innerJoin(users, eq(users.id, members.userId))
            .where(and(eq(members.groupId, paper.groupId), eq(users.isActive, true), eq(users.roleId, 3)));
        return { title: paper.title, studentIds: [...new Set(recipients.map(row => row.id))] };
    } };
}
