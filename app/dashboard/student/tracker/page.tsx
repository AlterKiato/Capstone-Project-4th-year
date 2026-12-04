import { requireRole } from "@/lib/auth/authorization";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import StudentResearchTracker from "@/components/dashboard/student-research-tracker";
import { getStudentResearchProjects } from "@/lib/services/student-research.service";
import { studentActiveProject } from "@/lib/services/student-active-project.service";
export default async function StudentTrackerPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const account = await requireRole([3]);
    const directory = await getStudentResearchProjects(account.userId);
    if (!directory.success) throw new Error("Research projects unavailable.");
    const projects = [...(directory.data ?? [])].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id);
    const query = await searchParams, active = await studentActiveProject(projects, query.paper);
    const paper = typeof active.target === "string" && /^[1-9][0-9]*$/.test(active.target) ? Number(active.target) : undefined;
    const selected = projects.find(project => project.id === paper);
    return <main className="dashboard-page research-workspace"><DashboardHeader title="Research Tracker" description="Follow your group’s requirements, evidence and explicit verification." />
        <StudentResearchTracker studentId={active.studentId} initialProject={selected ? { id: selected.id, title: selected.title } : undefined} initialPaperId={paper && paper <= 2147483647 ? paper : undefined}
            invalidPaperTarget={query.paper !== undefined && !(paper && paper <= 2147483647)} /></main>;
}
