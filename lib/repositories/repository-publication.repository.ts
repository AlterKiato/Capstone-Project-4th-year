import { db } from "@/lib/db";
import { users, researchPapers, submissions, repositories, activityLogs, researchClearances, researchGroups } from "@/db/schema";
import { and, asc, eq, ne, isNull, sql } from "drizzle-orm";

import { SUBMISSION_LOCK_NAMESPACE } from "@/lib/constants/submission-lock";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function findPublicationById(id: number) {
    const [entry] = await db.select().from(repositories).where(eq(repositories.id, id));
    return entry;
}

/** Hold the account and paper locks through eligibility checks and the publication write. */
export async function withPublicationContext<T>(paperId: number, userId: number, operation: (context: {
    tx: Transaction;
    user: Pick<typeof users.$inferSelect, "roleId" | "isActive"> | undefined;
    paper: typeof researchPapers.$inferSelect | undefined;
    submission: typeof submissions.$inferSelect | undefined;
    entry: typeof repositories.$inferSelect | undefined;
    clearance: typeof researchClearances.$inferSelect | undefined;
}) => Promise<T>): Promise<T> {
    return db.transaction(async tx => {
        await tx.execute(sql`set local lock_timeout = '3s'`);
        await tx.execute(sql`select pg_advisory_xact_lock(${SUBMISSION_LOCK_NAMESPACE}, ${paperId})`);
        const [user] = await tx.select({ roleId: users.roleId, isActive: users.isActive })
            .from(users).where(eq(users.id, userId)).for("share");
        const [hint] = await tx.select({ groupId: researchPapers.groupId }).from(researchPapers).where(eq(researchPapers.id, paperId));
        const [group] = hint ? await tx.select({ status: researchGroups.status }).from(researchGroups).where(eq(researchGroups.id, hint.groupId)).for("share") : [];
        await tx.select({ id: submissions.id }).from(submissions).where(eq(submissions.paperId, paperId)).orderBy(asc(submissions.id)).for("share");
        const [paper] = await tx.select().from(researchPapers).where(eq(researchPapers.id, paperId)).for("update");
        const [clearance] = paper && !paper.archivedAt && group?.status === "active" ? await tx.select().from(researchClearances)
            .where(and(eq(researchClearances.paperId, paperId), isNull(researchClearances.invalidatedAt))) : [];
        const [submission] = clearance ? await tx.select().from(submissions).where(and(
            eq(submissions.id, clearance.submissionId), eq(submissions.paperId, paperId), eq(submissions.status, "Approved")
        )) : [];
        const [entry] = await tx.select().from(repositories).where(eq(repositories.paperId, paperId));
        return operation({ tx, user, paper, submission, entry, clearance });
    });
}

export async function writePublication(tx: Transaction, paperId: number, entryId: number | undefined, published: boolean, actorId: number, submissionId?: number) {
    const state = { isPublished: published, publishedAt: published ? new Date() : null, ...(published ? { submissionId } : {}) };
    let saved: { id: number; paperId: number } | undefined;
    if (entryId !== undefined) {
        const [entry] = await tx.update(repositories).set(state).where(and(
            eq(repositories.id, entryId), eq(repositories.paperId, paperId), ne(repositories.isPublished, published)
        )).returning({ id: repositories.id, paperId: repositories.paperId });
        saved = entry;
    } else {
        const [entry] = await tx.insert(repositories).values({ paperId, ...state })
            .onConflictDoNothing({ target: repositories.paperId })
            .returning({ id: repositories.id, paperId: repositories.paperId });
        saved = entry;
    }
    if (saved) await tx.insert(activityLogs).values({ userId: actorId,
        action: published ? "Research Repository Published" : "Research Repository Unpublished",
        description: `Paper ${paperId}; repository ${saved.id}.` });
    return saved;
}
