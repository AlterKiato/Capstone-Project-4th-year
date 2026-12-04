import "server-only";
import { z } from "zod";
import { getCurrentAccount } from "@/lib/auth/current-account";
import { studentWorkspaceRepository } from "@/lib/repositories/student-workspace.repository";
import type { ServiceResult } from "@/types/auth";

export interface StudentFeedback {
    id: number; submissionId: number; teacherId: number; comments: string; decision: string; createdAt: Date;
}

/** Direct reads share the dashboard/history current active-group predicate. */
export async function getStudentFeedbackBySubmission(submissionId: number, studentId: number): Promise<ServiceResult<StudentFeedback[]>> {
    const denied = { success: false, message: "Feedback unavailable for this account or submission." };
    try {
        const actor = await getCurrentAccount();
        if (!actor || actor.roleId !== 3 || actor.userId !== studentId || !z.number().int().positive().max(2147483647).safeParse(submissionId).success) return denied;
        const rows = await studentWorkspaceRepository.feedback(actor.userId, [submissionId]);
        if (!rows.length) return denied;
        const data: StudentFeedback[] = [];
        for (const row of rows) {
            if (row.id !== null && row.teacherId !== null && row.comments !== null && row.decision !== null && row.createdAt !== null)
                data.push({ id: row.id, submissionId: row.submissionId, teacherId: row.teacherId, comments: row.comments, decision: row.decision, createdAt: row.createdAt });
        }
        return { success: true, message: "Academic feedback retrieved successfully.", data };
    } catch { return denied; }
}
