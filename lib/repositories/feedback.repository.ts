import { and, desc, eq, sql } from "drizzle-orm";
import { revisionDraftsSchema, type RevisionDraft } from "@/lib/validations/revision";
import { SUBMISSION_LOCK_NAMESPACE } from "@/lib/constants/submission-lock";

import { db } from "@/lib/db";
import { lockGroupReviewAdviser } from "./research-adviser.repository";
import { SUBMISSION_STATUS } from "@/lib/constants/submission-status";
import { prepareOfficialEvaluation, insertOfficialEvaluation } from "./submission-evaluation.repository";

import {
    activityLogs,
    feedbacks,
    researchPapers,
    submissions,
    revisionItems,
} from "@/db/schema";

/**
 * Retrieves all feedback records belonging
 * to a specific submission.
 *
 * Feedback is ordered from newest
 * to oldest.
 */
export async function findFeedbackBySubmissionId(
    submissionId: number
) {
    return await db
        .select()
        .from(feedbacks)
        .where(
            eq(
                feedbacks.submissionId,
                submissionId
            )
        )
        .orderBy(
            desc(
                feedbacks.createdAt
            )
        );
}

/**
 * Retrieves a feedback record by its ID.
 */
export async function findFeedbackById(
    id: number
) {
    const [feedback] =
        await db
            .select()
            .from(feedbacks)
            .where(
                eq(
                    feedbacks.id,
                    id
                )
            );

    return feedback;
}

/**
 * Creates a new feedback record.
 */
export async function createFeedback(
    data: typeof feedbacks.$inferInsert
) {
    const [feedback] =
        await db
            .insert(feedbacks)
            // All new feedback uses UTC wall time, including this legacy helper.
            .values({ ...data, createdAt: sql<Date>`(clock_timestamp() at time zone 'UTC')` })
            .returning();

    return feedback;
}

/** Persists an Adviser decision and its related status/log records atomically. */
export async function persistAdviserDecision(data: {
    submissionId: number;
    paperId: number;
    teacherId: number;
    comments: string;
    decision: string;
    expectedSubmissionStatus: string;
    researchStatus: string;
    activityAction: string;
    activityDescription: string;
    revisionItems?: RevisionDraft[];
    evaluation?: unknown;
}) {
    const corrections = revisionDraftsSchema.parse(data.revisionItems ?? []);
    return db.transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(${SUBMISSION_LOCK_NAMESPACE}, ${data.paperId})`);
        const [scope] = await tx.select({ groupId: researchPapers.groupId }).from(researchPapers).where(eq(researchPapers.id, data.paperId));
        if (!scope || !await lockGroupReviewAdviser(tx, data.teacherId, scope.groupId)) return null;
        const [current] = await tx.select({ paperId: submissions.paperId, status: submissions.status })
            .from(submissions).where(eq(submissions.id, data.submissionId)).for("update");
        if (!current || current.paperId !== data.paperId) return null;
        if (current.status !== SUBMISSION_STATUS.UNDER_REVIEW || data.expectedSubmissionStatus !== SUBMISSION_STATUS.UNDER_REVIEW)
            throw new Error("The submission status changed before the decision was saved.");

        const [paper] = await tx.select({ archivedAt: researchPapers.archivedAt, groupId: researchPapers.groupId }).from(researchPapers).where(eq(researchPapers.id, data.paperId)).for("share");
        if (!paper || paper.groupId !== scope.groupId || paper.archivedAt) throw new Error("Archived projects are read-only.");
        const evaluation = await prepareOfficialEvaluation(tx, data.submissionId, data.evaluation);

        const [feedback] = await tx
            .insert(feedbacks)
            .values({
                submissionId: data.submissionId,
                teacherId: data.teacherId,
                comments: data.comments,
                decision: data.decision,
                createdAt: sql<Date>`(clock_timestamp() at time zone 'UTC')`,
            })
            .returning();

        if (!feedback) {
            throw new Error("The feedback could not be saved.");
        }
        await insertOfficialEvaluation(tx, feedback.id, evaluation);
        if (data.decision === SUBMISSION_STATUS.REVISION_REQUIRED && corrections.length) {
            await tx.insert(revisionItems).values(corrections.map((item, position) => ({ ...item, feedbackId: feedback.id, position })));
        }

        const [updatedSubmission] = await tx
            .update(submissions)
            .set({ status: data.decision })
            .where(
                and(
                    eq(submissions.id, data.submissionId),
                    eq(submissions.status, data.expectedSubmissionStatus)
                )
            )
            .returning({ id: submissions.id });

        if (!updatedSubmission) {
            throw new Error("The submission status could not be updated.");
        }

        // Compatibility workflow status mirrors manuscript review; final academic approval is valid clearance.
        const [updatedPaper] = await tx
            .update(researchPapers)
            .set({
                status: data.researchStatus,
                updatedAt: new Date(),
            })
            .where(eq(researchPapers.id, data.paperId))
            .returning({ id: researchPapers.id });

        if (!updatedPaper) {
            throw new Error("The research status could not be updated.");
        }

        await tx.insert(activityLogs).values({
            userId: data.teacherId,
            action: data.activityAction,
            description: data.activityDescription,
        });

        return feedback;
    });
}
