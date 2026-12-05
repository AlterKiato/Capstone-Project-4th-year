import { SUBMISSION_STATUS } from "@/lib/constants/submission-status";

export type ProgressEvidence = { id: number; version: string; status: string; paperId?: number };
export type ProgressAttempt = { id: number; milestoneId: number; state: string; notes: string; verificationNotes: string | null;
    returnReason: string | null; requestedAt: string; resolvedAt: string | null; resolvedBy: number | null; revision: number };
export type ProgressMilestone = {
    id: number; paperId: number; title: string; dueDate: string; revision: number;
    submissionId: number | null; verifiedBy: number | null; verifiedAt: string | null; evidence: ProgressEvidence | null;
    verificationType?: string; description?: string; completionCriteria?: string; displaySequence?: number | null;
    baselineDueDate?: string | null; effectiveDueDate?: string | null; extensionReason?: string | null;
    currentManualAttemptId?: number | null; manualAttempt?: ProgressAttempt | null; pendingAttempt?: ProgressAttempt | null;
    attempts?: ProgressAttempt[]; canMutate?: boolean;
};
export type ResearchProgress = { milestones: ProgressMilestone[]; submissions: ProgressEvidence[]; canManage: boolean;
    paper?: { id: number; title: string; groupName: string };
    canConfigure?: boolean; canCreate?: boolean; readOnly?: boolean; historyLimited?: boolean; today: string };

/** Kept for callers which explicitly need to identify an original R1 record. */
export function legacyMilestoneWritable(row: { verificationType: string; templateId: number | null; templateRequirementId: number | null;
    baselineDueDate: string | null; effectiveDueDate: string | null; currentManualAttemptId: number | null; extensionReason: string | null }) {
    return row.verificationType === "manuscript" && row.templateId === null && row.templateRequirementId === null
        && row.baselineDueDate === null && row.effectiveDueDate === null && row.currentManualAttemptId === null && row.extensionReason === null;
}
export function milestoneCompleted(row: Pick<ProgressMilestone, "verifiedBy" | "verifiedAt" | "submissionId"> & Partial<ProgressMilestone>) {
    if (row.verifiedBy == null || row.verifiedAt == null) return false;
    if (row.verificationType === "manual") {
        const attempt = row.manualAttempt;
        return row.submissionId === null && row.currentManualAttemptId != null && attempt?.id === row.currentManualAttemptId
            && attempt.milestoneId === row.id && attempt.state === "Resolved" && attempt.resolvedBy === row.verifiedBy
            && attempt.resolvedAt === row.verifiedAt && Boolean(attempt.verificationNotes?.trim());
    }
    if (row.verificationType !== undefined && row.verificationType !== "manuscript") return false;
    return row.submissionId != null && row.evidence?.id === row.submissionId && row.evidence.status === SUBMISSION_STATUS.APPROVED
        && row.paperId != null && row.evidence.paperId === row.paperId && row.currentManualAttemptId == null;
}
export function milestoneStatus(row: ProgressMilestone) {
    if (milestoneCompleted(row)) return "Completed";
    if (row.verificationType === "manual") return row.pendingAttempt ? "Awaiting verification" : row.attempts?.[0]?.state === "Returned" ? "Returned" : "Pending";
    return row.evidence?.status === SUBMISSION_STATUS.APPROVED ? "Awaiting verification" : row.evidence?.status ?? "Pending";
}
export function milestoneOverdue(row: ProgressMilestone, today: string) { return (row.effectiveDueDate ?? row.dueDate) < today; }
export function manilaToday(now = new Date()) {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
export function completedMilestones(rows: ProgressMilestone[]) { return rows.filter(milestoneCompleted).length; }
export function researchProgressSummary({ milestones, today }: Pick<ResearchProgress, "milestones" | "today">) {
    const upcoming = milestones.filter(row => !milestoneCompleted(row) && (row.effectiveDueDate ?? row.dueDate) >= today)
        .sort((a, b) => (a.effectiveDueDate ?? a.dueDate).localeCompare(b.effectiveDueDate ?? b.dueDate) || a.id - b.id);
    const completed = completedMilestones(milestones);
    return { completed, total: milestones.length, percent: milestones.length ? completed / milestones.length * 100 : null,
        overdue: milestones.filter(row => milestoneOverdue(row, today)).length, next: upcoming[0] ?? null };
}
