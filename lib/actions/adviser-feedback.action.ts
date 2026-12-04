"use server";

import { requestResearchPush } from "@/lib/push/request";
import { revisionDraftsFromForm } from "@/lib/validations/revision";
import { evaluationFromForm } from "@/lib/submission-evaluation";

import {
    revalidatePath,
} from "next/cache";

import {
    requireRole,
} from "@/lib/auth/authorization";

import {
    ROLE_IDS,
} from "@/lib/auth/roles";

import {
    createAdviserFeedback,
} from "@/lib/services/adviser-feedback.service";

import {
    createFeedbackSchema,
} from "@/lib/validations/feedback";

/**
 * Saves Adviser feedback for a research
 * submission and updates the submission
 * workflow when revision is required.
 */
export async function createAdviserFeedbackAction(
    formData: FormData
): Promise<{
    success: boolean;
    message: string;
    kind?: "uncertain";
}> {
    const push = requestResearchPush();
    const session =
        await requireRole([
            ROLE_IDS.ADVISER,
        ]);

    const parsed =
        createFeedbackSchema.safeParse({
            revisionItems: revisionDraftsFromForm(formData.get("revisionItems")),
            submissionId:
                formData.get(
                    "submissionId"
                ),

            comments:
                formData.get(
                    "comments"
                ),

            decision:
                formData.get(
                    "decision"
                ),
        });

    if (!parsed.success) {
        return {
            success: false,
            message:
                parsed.error.issues[0]
                    ?.message ??
                "Invalid feedback information.",
        };
    }

    let evaluation: unknown;
    try { evaluation = evaluationFromForm(formData.get("evaluation")); }
    catch { return { success: false, message: "Check the evaluation draft before finalizing." }; }
    let result;
    try { result = await createAdviserFeedback(
            parsed.data.submissionId,
            session.userId,
            parsed.data.comments,
            parsed.data.decision,
            recipientId => push({ recipientId, event: parsed.data.decision === "Revision Required" ? "revision-required" : "approved" }),
            parsed.data.revisionItems,
            evaluation
        ); } catch { return { success: false, kind: "uncertain", message: "The decision could not be confirmed. Keep your draft and reload the submission and assignment before trying again." }; }

    if (!result.success) {
        return {
            success: false,
            message:
                result.message,
        };
    }

    revalidatePath(
        "/dashboard/adviser/submissions"
    );

    revalidatePath(
        `/dashboard/adviser/submissions/${parsed.data.submissionId}`
    );

    revalidatePath(
        "/dashboard/student/submissions"
    );
    revalidatePath("/dashboard/student");

    return {
        success: true,
        message:
            result.message,
    };
}
