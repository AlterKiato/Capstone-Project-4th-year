import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";

import { submissions, researchPapers, researchGroups, groupMembers, users, activityLogs } from "@/db/schema";
import { lockGroupReviewAdviser } from "./research-adviser.repository";
import { SUBMISSION_LOCK_NAMESPACE } from "@/lib/constants/submission-lock";
import { SUBMISSION_STATUS } from "@/lib/constants/submission-status";
import { freezeRevisionResponses } from "./revision.repository";
import { readRevisionRound, freezeOfficialRevisionResponses } from "./revision-round.repository";
import { assertRevisionSubmission, type RevisionPrecondition } from "@/lib/revision-workflow";
import { revisionPreconditionSchema } from "@/lib/validations/revision";
import { eligibleGroupStudent } from "@/lib/auth/group-permissions";

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Retained old service: recheck membership/mode after Storage I/O, holding locks to commit. */
export async function lockLegacySubmissionScope(tx: DbTransaction, paperId: number, studentId: number) {
    const [actor] = await tx.select({ roleId: users.roleId, isActive: users.isActive, emailVerificationRequired: users.emailVerificationRequired,
        emailVerifiedAt: users.emailVerifiedAt }).from(users).where(eq(users.id, studentId)).for("update");
    if (!eligibleGroupStudent(actor)) return false;
    const [hint] = await tx.select({ groupId: researchPapers.groupId }).from(researchPapers).where(eq(researchPapers.id, paperId));
    const [group] = hint ? await tx.select().from(researchGroups).where(eq(researchGroups.id, hint.groupId)).for("share") : [];
    const [member] = group ? await tx.select({ id: groupMembers.id }).from(groupMembers)
        .where(and(eq(groupMembers.groupId, group.id), eq(groupMembers.userId, studentId))).for("share") : [];
    await tx.select({ id: submissions.id }).from(submissions).where(eq(submissions.paperId, paperId)).for("share");
    const [paper] = await tx.select({ groupId: researchPapers.groupId, archivedAt: researchPapers.archivedAt }).from(researchPapers).where(eq(researchPapers.id, paperId)).for("share");
    return Boolean(group?.status === "active" && group.permissionMode === "legacy" && member && paper?.groupId === group.id && !paper.archivedAt);
}

/**
 * Serializes submission version decisions for a paper. The lock is held
 * until the callback commits or rolls back.
 */
export async function withPaperSubmissionLock<T>(
    paperId: number,
    operation: (tx: DbTransaction) => Promise<T>
): Promise<T> {
    return db.transaction(async (tx) => {
        await tx.execute(
            sql`select pg_advisory_xact_lock(${SUBMISSION_LOCK_NAMESPACE}, ${paperId})`
        );

        return operation(tx);
    });
}

/**
 * Retrieves all submissions.
 *
 * Submissions are ordered from newest
 * to oldest.
 */
export async function findAllSubmissions() {
    return await db
        .select()
        .from(submissions)
        .orderBy(
            desc(
                submissions.submittedAt
            )
        );
}

/**
 * Retrieves all submissions belonging
 * to a specific research paper.
 *
 * This allows the system to display
 * the complete submission/version history.
 */
export async function findSubmissionsByPaperId(
    paperId: number,
    executor: typeof db | DbTransaction = db
) {
    return await executor
        .select()
        .from(submissions)
        .where(
            eq(
                submissions.paperId,
                paperId
            )
        )
        .orderBy(
            desc(
                submissions.submittedAt
            )
        );
}

/**
 * Retrieves all submissions made by
 * a specific user.
 */
export async function findSubmissionsByUserId(
    userId: number
) {
    return await db
        .select()
        .from(submissions)
        .where(
            eq(
                submissions.submittedBy,
                userId
            )
        )
        .orderBy(
            desc(
                submissions.submittedAt
            )
        );
}

/**
 * Retrieves a submission by its ID.
 */
export async function findSubmissionById(
    id: number
) {
    const [submission] = await db
        .select()
        .from(submissions)
        .where(
            eq(
                submissions.id,
                id
            )
        );

    return submission;
}

/**
 * Creates a new submission record.
 */
export async function createSubmission(
    data: typeof submissions.$inferInsert,
    executor: typeof db | DbTransaction = db,
    revision?: RevisionPrecondition,
): Promise<typeof submissions.$inferSelect> {
    if (executor === db) return withPaperSubmissionLock(data.paperId, tx => createSubmission(data, tx, revision));
    // Retained legacy insert is deliberately unavailable to managed groups. Their only
    // writer is the permission-checked upload-intent workflow, including final persistence.
    if (!await lockLegacySubmissionScope(executor as DbTransaction, data.paperId, data.submittedBy)) {
        throw new Error("Legacy submission access unavailable. Use the direct PDF upload workflow.");
    }
    const round = await readRevisionRound(executor as DbTransaction, data.paperId);
    assertRevisionSubmission(round, revisionPreconditionSchema.optional().parse(revision));
    const expectedVersion = round.version === null ? "v1" : `v${Number(round.version.slice(1)) + 1}`;
    if (data.version !== expectedVersion || (data.status !== undefined && data.status !== "Submitted")) throw new Error("Submission version changed. Reload before submitting.");
    const [submission] = await executor
        .insert(submissions)
        // Naive timestamp column: store UTC wall time for Drizzle's UTC reader.
        .values({ ...data, submittedAt: sql<Date>`(clock_timestamp() at time zone 'UTC')` })
        .returning();

    if (submission) {
        await freezeOfficialRevisionResponses(executor as DbTransaction, round, submission.id);
        await freezeRevisionResponses(executor as DbTransaction, submission.paperId, submission.id);
        await executor.insert(activityLogs).values({ userId: data.submittedBy, action: "Research Submission Created",
            description: `Paper ${data.paperId}; submission ${submission.id}; version ${submission.version}.` });
    }
    return submission;
}

/**
 * Updates an existing submission.
 */
export async function updateSubmission(
    id: number,
    data: Partial<
        typeof submissions.$inferInsert
    >
) {
    const [submission] = await db
        .update(submissions)
        .set(data)
        .where(
            eq(
                submissions.id,
                id
            )
        )
        .returning();

    return submission;
}

/**
 * Updates the status of a submission.
 */
export async function updateSubmissionStatus(
    id: number,
    status: string
) {
    const [submission] = await db
        .update(submissions)
        .set({
            status,
        })
        .where(
            eq(
                submissions.id,
                id
            )
        )
        .returning();

    return submission;
}

/** Recheck the acting Adviser under an account lock through the status commit.
 * The status predicate prevents a stale Start Review from overwriting a later decision.
 */
export async function updateSubmissionStatusForAdviser(id: number, status: string, adviserId: number) {
    return db.transaction(async tx => {
        if (status !== SUBMISSION_STATUS.UNDER_REVIEW) return undefined;
        const [hint] = await tx.select({ paperId: researchPapers.id, groupId: researchPapers.groupId }).from(submissions)
            .innerJoin(researchPapers, eq(researchPapers.id, submissions.paperId)).where(eq(submissions.id, id));
        if (!hint) return undefined;
        await tx.execute(sql`select pg_advisory_xact_lock(${SUBMISSION_LOCK_NAMESPACE}, ${hint.paperId})`);
        if (!await lockGroupReviewAdviser(tx, adviserId, hint.groupId)) return undefined;
        const [submission] = await tx.update(submissions).set({ status })
            .where(and(eq(submissions.id, id), eq(submissions.paperId, hint.paperId), eq(submissions.status, SUBMISSION_STATUS.SUBMITTED), sql`exists (select 1 from ${researchPapers} where ${researchPapers.id} = ${submissions.paperId} and ${researchPapers.groupId} = ${hint.groupId} and ${researchPapers.archivedAt} is null)`)).returning();
        return submission;
    });
}
