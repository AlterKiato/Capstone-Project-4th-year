import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/authorization";
import { getCurrentMainAdviser } from "@/lib/auth/main-adviser";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import ResearchTracker from "@/components/dashboard/research-tracker";
export default async function MainTrackerPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const actor = await requireRole([2]);
    if (!await getCurrentMainAdviser(actor.userId)) redirect("/dashboard/adviser");
    const query = await searchParams, paper = typeof query.paper === "string" && /^[1-9][0-9]*$/.test(query.paper) ? Number(query.paper) : undefined;
    return <main className="dashboard-page"><DashboardHeader title="Research Tracker" description="Institutional requirements, verification and template management." />
        <ResearchTracker main initialView={query.view === "queue" ? "queue" : "overview"} initialPaperId={paper && paper <= 2147483647 ? paper : undefined} /></main>;
}
