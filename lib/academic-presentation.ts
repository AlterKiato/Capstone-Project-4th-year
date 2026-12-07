import type { AcademicResult } from "@/lib/academic-results";
import { academicClearanceEligibility, type ClearanceEvidence } from "@/lib/academic-clearance";
import type { ResearchClearance } from "@/lib/research-clearance";

export type AcademicPresentationSource = {
    project: { id: number; title: string; groupName: string; schoolYear: string; strand: string; section: string; members: string[] };
    current: AcademicResult | null; evidence: ClearanceEvidence; clearances: ResearchClearance[];
    publication: { published: boolean; version: string | null; publishedAt: string | null };
};
/** Explicit allowlist shared by Student summary and print. Never return academic/clearance remarks or rubric data. */
export function presentAcademicStatus(source: AcademicPresentationSource, now = new Date()) {
    const { project, current, evidence, clearances, publication } = source;
    const eligibility = academicClearanceEligibility(current, evidence);
    const valid = clearances.find(row => row.invalidatedAt === null), latest = clearances[0];
    return {
        project: { id: project.id, title: project.title, groupName: project.groupName, schoolYear: project.schoolYear,
            strand: project.strand, section: project.section, members: [...project.members] }, archived: evidence.archived, preparedAt: now.toISOString(),
        academic: current ? { id: current.id, recommendation: current.recommendation, score: current.score,
            requiresRedefense: current.requiresRedefense, evaluationDate: current.evaluationDate,
            evaluatedVersion: evidence.submissions.find(row => row.id === current.submissionId)?.version ?? null } : null,
        manuscript: eligibility.finalManuscript ? { version: eligibility.finalManuscript.version, status: eligibility.finalManuscript.status,
            approved: eligibility.finalManuscriptApproved } : null,
        corrections: eligibility.corrections, tracker: eligibility.tracker,
        clearance: { state: valid ? "valid" as const : latest ? "renewal" as const : "pending" as const,
            id: valid?.id ?? latest?.id ?? null, grantedAt: valid?.clearedAt ?? null,
            adviser: valid?.adviser ?? null, invalidatedAt: latest?.invalidatedAt ?? null,
            clearedVersion: valid ? evidence.submissions.find(row => row.id === valid.submissionId)?.version ?? null : null },
        publication: { published: publication.published, version: publication.version, publishedAt: publication.publishedAt }, eligible: eligibility.eligible, blockers: eligibility.unmetConditions.map(row => row.message),
        unmetConditionCodes: eligibility.unmetConditions.map(row => row.code),
    };
}
export type AcademicPresentation = ReturnType<typeof presentAcademicStatus>;

const STUDENT_REQUIREMENT_MESSAGES: Record<string, string> = {
    project: "This research project is archived or inactive and cannot proceed to clearance.",
    academic_result: "Waiting for your Adviser to record an official academic result for an applicable manuscript.",
    score: "Waiting for your Adviser to record your official consolidated score.",
    redefense: "Complete your required re-defense and wait for your Adviser to record the new defense result.",
    corrections_documented: "Waiting for your Adviser to document official corrections on the evaluated manuscript or a later version.",
    responses: "Submit and finalize your responses to all official corrections, and resolve any unclear revision history.",
    manuscript: "Waiting for your Adviser to approve your latest submitted manuscript.",
    tracker: "Complete all assigned Tracker milestones and wait for your Adviser to officially verify each one.",
};

export function studentRequirementMessage(code: string, fallback?: string): string {
    return STUDENT_REQUIREMENT_MESSAGES[code] ?? fallback ?? "Additional clearance requirement is pending.";
}

const PRINTABLE_REQUIREMENT_MESSAGES: Record<string, string> = {
    project: "Project is archived or inactive and cannot proceed to clearance.",
    academic_result: "Official academic result must be recorded for an applicable manuscript.",
    score: "Official consolidated score is pending or unavailable.",
    redefense: "Required re-defense must be completed and recorded as a new defense result.",
    corrections_documented: "Official corrections must be documented on the evaluated manuscript or a later version.",
    responses: "All official correction responses must be submitted and finalized, with no ambiguous revision history.",
    manuscript: "Latest submitted manuscript must receive authorized Adviser approval.",
    tracker: "At least one Tracker milestone must be configured, with every assigned milestone officially verified.",
};

export function printableRequirementMessage(code: string, fallback?: string): string {
    return PRINTABLE_REQUIREMENT_MESSAGES[code] ?? fallback ?? "Additional clearance requirement is pending.";
}
export function clearanceStateLabel(state: AcademicPresentation["clearance"]["state"]) {
    return state === "valid" ? "Final Research Paper Approved — Valid Clearance" : state === "renewal" ? "Clearance Renewal Required" : "Final Clearance Pending";
}
