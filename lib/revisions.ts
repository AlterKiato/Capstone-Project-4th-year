export type RevisionResponse = {
    studentId: number; studentName: string; actionTaken: string; revision: number;
    frozenBySubmissionId: number | null; updatedAt: string;
};
export type RevisionItem = {
    id: number; correction: string; reference: string; position: number;
    responses: RevisionResponse[];
    officialResponse: GroupRevisionResponse | null;
};
export type GroupRevisionResponse = {
    id: number; actionTaken: string; revision: number;
    createdBy: number; creatorName: string; updatedBy: number; editorName: string;
    createdAt: string; updatedAt: string; frozenBySubmissionId: number | null;
};
export type RevisionCycle = {
    feedbackId: number; submissionId: number; version: string; createdAt: string;
    editable: boolean; items: RevisionItem[];
};
export type RevisionChecklist = { canManage: boolean; cycles: RevisionCycle[]; gate: import("./revision-workflow").RevisionGate;
    frozenResponses: { version: string; correction: string; reference: string; response: GroupRevisionResponse }[] };
export function revisionCounts(cycle: RevisionCycle | undefined) {
    const total = cycle?.items.length ?? 0;
    const addressed = cycle?.items.filter(item => item.officialResponse?.actionTaken.trim().length).length ?? 0;
    return { total, addressed, pending: total - addressed };
}
