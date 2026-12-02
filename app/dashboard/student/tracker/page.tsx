import { requireRole } from "@/lib/auth/authorization";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import StudentResearchTracker from "@/components/dashboard/student-research-tracker";
export default async function StudentTrackerPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    await requireRole([3]);
    const query = await searchParams, paper = typeof query.paper === "string" && /^[1-9][0-9]*$/.test(query.paper) ? Number(query.paper) : undefined;
    return <main className="dashboard-page research-workspace"><DashboardHeader title="Research Tracker" description="Follow your group’s requirements, evidence and explicit verification." />
        <StudentResearchTracker initialPaperId={paper && paper <= 2147483647 ? paper : undefined} /></main>;
}
