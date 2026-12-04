import DashboardHeader from "@/components/dashboard/dashboard-header";
import StudentResearch from "@/components/dashboard/student-research";
import { getStudentWorkspace } from "@/lib/services/student-workspace.service";
import { getGroupPermissionsView } from "@/lib/services/group-leadership.service";
import { studentActiveProject } from "@/lib/services/student-active-project.service";

export const runtime = "nodejs";
export const maxDuration = 60;

export default async function StudentSubmissionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const workspace = await getStudentWorkspace();
    if (!workspace) return <main className="dashboard-page"><h1>Research Submissions</h1><p role="alert">Your account access could not be verified.</p></main>;
    const query = await searchParams;
    const active = await studentActiveProject(workspace.projects, query.project);
    const capabilities = Object.fromEntries(await Promise.all(workspace.groups.map(async group => {
        const result = await getGroupPermissionsView({ groupId: group.id });
        return [group.id, result.success && "data" in result ? {
            legacy: result.data.mode === "legacy", leaderPresent: result.data.leaderPresent, canSubmit: result.data.own.canSubmitPdfs, isLeader: result.data.own.isLeader,
        } : null];
    })));
    return <main className="dashboard-page research-workspace">
        <DashboardHeader title="Research Submissions" description="Manage your group’s research projects and follow each version’s review." />
        <StudentResearch studentId={active.studentId} workspace={workspace} capabilities={capabilities} target={{ project: active.target, submission: query.submission, feedback: query.feedback }} />
    </main>;
}
