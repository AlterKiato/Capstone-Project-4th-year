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
    };
}
export type AcademicPresentation = ReturnType<typeof presentAcademicStatus>;
export function clearanceStateLabel(state: AcademicPresentation["clearance"]["state"]) {
    return state === "valid" ? "Final Research Paper Approved — Valid Clearance" : state === "renewal" ? "Clearance Renewal Required" : "Final Clearance Pending";
}
