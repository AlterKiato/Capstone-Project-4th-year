import type { StudentWorkspace } from "@/lib/services/student-workspace.service";
export type ResearchTarget = Record<"project" | "submission" | "feedback", string | string[] | undefined>;
export function researchTargetFromUrl(url: URL): ResearchTarget {
    const value = (key: string) => { const values = url.searchParams.getAll(key); return values.length > 1 ? values : values[0]; };
    return { project: value("project"), submission: value("submission"), feedback: value("feedback") };
}
export function resolveResearchTarget(workspace: StudentWorkspace, target: ResearchTarget) {
    const id = (value: string | string[] | undefined) => typeof value === "string" && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : undefined;
    const project = target.project === undefined ? workspace.projects.find(project => !project.archivedAt) : workspace.projects.find(item => item.id === id(target.project));
    const submissions = workspace.submissions.filter(item => item.paperId === project?.id)
        .sort((a, b) => Number(b.version.replace(/^v/, "")) - Number(a.version.replace(/^v/, "")) || Date.parse(b.submittedAt) - Date.parse(a.submittedAt) || b.id - a.id);
    const submission = submissions.find(item => item.id === id(target.submission));
    const feedback = submission?.feedback.find(item => item.id === id(target.feedback));
    return { project, submissions, expandedId: target.submission === "collapsed" ? null : target.submission === undefined ? submissions[0]?.id ?? null : submission?.id ?? null,
        feedbackId: feedback?.id, invalid: target.project !== undefined && !project || target.submission !== undefined && target.submission !== "collapsed" && !submission
            || target.feedback !== undefined && !feedback };
}
