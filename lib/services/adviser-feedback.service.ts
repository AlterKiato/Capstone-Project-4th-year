import "server-only";
import { getCurrentReviewAdviser } from "@/lib/auth/research-adviser";
import { feedbackCommentsSchema } from "@/lib/utils/feedback-content";
import { revisionDraftsSchema, type RevisionDraft } from "@/lib/validations/revision";

import {
    findResearchGroupsForReviewAdviser,
} from "@/lib/repositories/research-group.repository";

import {
    findSubmissionForAdviser,
} from "@/lib/repositories/adviser-submission.repository";

import {
    persistAdviserDecision,
} from "@/lib/repositories/feedback.repository";


import type {
    ServiceResult,
} from "@/types/auth";

import {
    SUBMISSION_STATUS,
} from "@/lib/constants/submission-status";

import {
    RESEARCH_STATUS,
} from "@/lib/constants/research-status";

import {
    ACTIVITY_ACTION,
} from "@/lib/constants/activity-action";

import {
    notifyStudentSubmissionApproved,
    notifyStudentSubmissionRevisionRequired,
} from "@/lib/services/notification.service";

/**
 * Creates Adviser feedback for a specific
 * research submission.
 *
 * The current Main Adviser can provide feedback
 * for submissions under current Main supervision across all
 * research groups.
 */
export async function createAdviserFeedback(
    submissionId: number,
    adviserId: number,
    comments: string,
    decision: string,
    onCommitted?: (studentId: number) => void,
    revisionItems: RevisionDraft[] = [],
    evaluation?: unknown
): Promise<
    ServiceResult<{
        id: number;
        submissionId: number;
        teacherId: number;
        comments: string;
        decision: string;
    }>
> {
    if (!await getCurrentReviewAdviser(adviserId)) {
        return {
            success: false,
            message:
                "Current assigned-group Adviser authority is required to provide feedback.",
        };
    }

    const groups =
        await findResearchGroupsForReviewAdviser(
            adviserId
        );

    const groupIds =
        groups.map(
            (group) => group.id
        );

    if (groupIds.length === 0) {
        return {
            success: false,
            message:
                "You do not have any research groups.",
        };
    }

    const submission =
        await findSubmissionForAdviser(
            submissionId,
            groupIds,
            adviserId
        );

    if (!submission) {
        return {
            success: false,
            message:
                "Submission not found or you are not authorized to provide feedback.",
        };
    }

    if (
        submission.status !==
        SUBMISSION_STATUS.UNDER_REVIEW
    ) {
        return {
            success: false,
            message:
                "This submission must be under review before feedback can be submitted.",
        };
    }

    const validatedComments = feedbackCommentsSchema.safeParse(comments);
    if (!validatedComments.success) return { success: false, message: validatedComments.error.issues[0]?.message ?? "Invalid feedback information." };
    const trimmedComments = validatedComments.data;

    const trimmedDecision =
        decision.trim();
    const corrections = revisionDraftsSchema.safeParse(revisionItems);
    if (!corrections.success) return { success: false, message: "Check the revision corrections before finalizing." };

    if (
        trimmedDecision !== SUBMISSION_STATUS.REVISION_REQUIRED &&
        trimmedDecision !== SUBMISSION_STATUS.APPROVED
    ) {
        return {
            success: false,
            message:
                "A valid review decision is required.",
        };
    }

    if (!trimmedComments) {
        return {
            success: false,
            message:
                "Feedback comments are required.",
        };
    }

    if (!trimmedDecision) {
        return {
            success: false,
            message:
                "A review decision is required.",
        };
    }

    const isRevisionRequired =
        trimmedDecision ===
        SUBMISSION_STATUS.REVISION_REQUIRED;
    const activityAction = isRevisionRequired
        ? ACTIVITY_ACTION.RESEARCH_SUBMISSION_REVISION_REQUIRED
        : ACTIVITY_ACTION.RESEARCH_SUBMISSION_APPROVED;
    const researchStatus = isRevisionRequired
        ? RESEARCH_STATUS.REVISION_REQUIRED
        : RESEARCH_STATUS.APPROVED;

    // Persist feedback, statuses, and the activity entry atomically.
    const feedback = await persistAdviserDecision({
        submissionId,
        paperId: submission.paperId,
        teacherId: adviserId,
        comments: trimmedComments,
        decision: trimmedDecision,
        revisionItems: isRevisionRequired ? corrections.data : [],
        evaluation,
        expectedSubmissionStatus: SUBMISSION_STATUS.UNDER_REVIEW,
        researchStatus,
        activityAction,
        activityDescription: isRevisionRequired
            ? `Submission ${submission.version} for research paper ${submission.paperId} was marked for revision.`
            : `Submission ${submission.version} for research paper ${submission.paperId} was approved.`,
    });

    if (!feedback) {
        return { success: false, message: "Current assigned-group Adviser authority is required to provide feedback." };
    }

    try { onCommitted?.(submission.submittedBy); } catch { /* Scheduling cannot change the committed decision. */ }

    const notificationResult = isRevisionRequired
        ? await notifyStudentSubmissionRevisionRequired(
            submission.submittedBy,
            submission.version,
            submission.researchTitle
        )
        : await notifyStudentSubmissionApproved(
            submission.submittedBy,
            submission.version,
            submission.researchTitle
        );

    if (!notificationResult.success) {
        console.error(
            `Failed to notify student about ${isRevisionRequired ? "revision-required decision" : "approval"}:`,
            notificationResult.message
        );
    }

    return {
        success: true,
        message:
            "Feedback submitted successfully.",
        data: {
            id: feedback.id,
            submissionId:
                feedback.submissionId,
            teacherId:
                feedback.teacherId,
            comments:
                feedback.comments,
            decision:
                feedback.decision,
        },
    };
}
