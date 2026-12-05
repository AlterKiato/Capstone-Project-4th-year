import type { AcademicResult } from "@/lib/academic-results";
import { latestRevisionSubmission } from "@/lib/revision-workflow";
import { SUBMISSION_STATUS } from "@/lib/constants/submission-status";

export type ClearanceSubmission = { id: number; paperId: number; version: string; status: string };
export type ClearanceEvidence = {
    paperId: number; archived: boolean; templateAssigned: boolean;
    submissions: ClearanceSubmission[];
    corrections: { id: number; sourceSubmissionId: number; official: boolean;
        response: { actionTaken: string; revision: number; frozenBySubmissionId: number | null } | null }[];
    tracker: { assigned: number; verified: number };
    revisionHistoryValid: boolean;
};
export type ClearanceCondition = { code: string; satisfied: boolean; message: string };

/** Pure system prerequisites only. AC-A.3 must supply fresh, transaction-protected records. */
export function academicClearanceEligibility(current: AcademicResult | null, evidence: ClearanceEvidence) {
    const submissions = evidence.submissions.filter(row => row.paperId === evidence.paperId);
    const final = latestRevisionSubmission(submissions) ?? null;
    const evaluated = submissions.find(row => row.id === current?.submissionId);
    const version = (row: ClearanceSubmission) => Number(row.version.slice(1));
    const applicableResult = current?.paperId === evidence.paperId && evaluated && final
        && /^v[1-9][0-9]*$/.test(evaluated.version) && version(evaluated) <= version(final) ? current : null;
    const complete = evidence.corrections.filter(item => {
        const source = submissions.find(row => row.id === item.sourceSubmissionId);
        const response = item.response;
        const frozen = submissions.find(row => row.id === response?.frozenBySubmissionId);
        return item.official && source?.status === SUBMISSION_STATUS.REVISION_REQUIRED
            && response && response.revision > 0 && response.actionTaken.trim().length > 0 && response.actionTaken.length <= 2000
            && frozen && final && /^v[1-9][0-9]*$/.test(source.version)
            && /^v[1-9][0-9]*$/.test(frozen.version) && version(frozen) === version(source) + 1 && version(frozen) <= version(final);
    }).length;
    const conditional = current?.recommendation === "Approved with Minor Revisions" || current?.recommendation === "Approved with Major Revisions";
    const documented = !conditional || Boolean(applicableResult && evaluated && evidence.corrections.some(item => {
        const source = submissions.find(row => row.id === item.sourceSubmissionId);
        return item.official && source && /^v[1-9][0-9]*$/.test(source.version) && version(source) >= version(evaluated);
    }));
    const configured = evidence.templateAssigned || evidence.tracker.assigned > 0;
    const scoreAvailable = applicableResult?.score != null && Number.isFinite(applicableResult.score) && applicableResult.score >= 0 && applicableResult.score <= 100;
    const requiresRedefense = current?.requiresRedefense ?? false;
    const conditions: ClearanceCondition[] = [
        { code: "project", satisfied: !evidence.archived, message: evidence.archived ? "Archived projects or inactive groups cannot proceed to clearance." : "Project is active." },
        { code: "academic_result", satisfied: Boolean(applicableResult), message: applicableResult ? `Official academic result #${applicableResult.id} applies to this project.` : "Record an official academic result for an applicable manuscript of this project." },
        { code: "score", satisfied: scoreAvailable, message: scoreAvailable ? "Official consolidated score is available." : "Official consolidated score is pending or unavailable." },
        { code: "redefense", satisfied: Boolean(applicableResult) && !requiresRedefense, message: requiresRedefense ? "Outstanding re-defense must be resolved by a subsequent actual defense result." : "No outstanding re-defense requirement." },
        { code: "corrections_documented", satisfied: documented, message: documented ? "Applicable correction documentation is present or not required by the recommendation." : "Minor or major revisions require documented official corrections on the evaluated manuscript or a later version." },
        { code: "responses", satisfied: evidence.revisionHistoryValid && complete === evidence.corrections.length, message: evidence.revisionHistoryValid && complete === evidence.corrections.length ? "All mandatory correction responses are valid and frozen into manuscript history." : "Resolve missing, draft or invalid official correction responses and any ambiguous revision history." },
        { code: "manuscript", satisfied: Boolean(final?.status === SUBMISSION_STATUS.APPROVED) && submissions.length === evidence.submissions.length && submissions.every(row => /^v[1-9][0-9]*$/.test(row.version)), message: final?.status === SUBMISSION_STATUS.APPROVED ? `Latest manuscript ${final.version} is approved.` : "The latest manuscript must receive authorized Adviser approval." },
        { code: "tracker", satisfied: configured && evidence.tracker.assigned > 0 && evidence.tracker.verified === evidence.tracker.assigned, message: configured && evidence.tracker.assigned > 0 && evidence.tracker.verified === evidence.tracker.assigned ? "Every assigned Tracker milestone is officially verified." : "Configure at least one Tracker milestone and complete official verification of every assigned requirement." },
    ];
    return { paperId: evidence.paperId, academicResult: applicableResult, academicResultId: applicableResult?.id ?? null,
        scoreAvailable, requiresRedefense, corrections: { required: evidence.corrections.length, completed: complete, documented },
        finalManuscript: final, finalManuscriptApproved: conditions.find(row => row.code === "manuscript")!.satisfied,
        tracker: { configured, ...evidence.tracker }, archived: evidence.archived, mutationRestricted: evidence.archived,
        eligible: conditions.every(row => row.satisfied), conditions, unmetConditions: conditions.filter(row => !row.satisfied) };
}
export type AcademicClearanceEligibility = ReturnType<typeof academicClearanceEligibility>;
