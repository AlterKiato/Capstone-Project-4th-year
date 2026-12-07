import { getCurrentReviewAdviser } from "@/lib/auth/research-adviser";
﻿import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/authorization";
import { getCurrentMainAdviser } from "@/lib/auth/main-adviser";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import ResearchTracker from "@/components/dashboard/research-tracker";
import { trackerQuerySchema } from "@/lib/validations/research-progress";
export default async function MainTrackerPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const actor = await requireRole([2]);
    if (!await getCurrentReviewAdviser(actor.userId)) redirect("/dashboard/adviser");
    const isMain = Boolean(await getCurrentMainAdviser(actor.userId));
    const query = await searchParams, paper = typeof query.paper === "string" && /^[1-9][0-9]*$/.test(query.paper) ? Number(query.paper) : undefined;
    const milestone = typeof query.milestone === "string" && /^[1-9][0-9]*$/.test(query.milestone) ? Number(query.milestone) : undefined;
    const parsed = trackerQuerySchema.safeParse({ page: Number(query.page ?? 1), schoolYear: query.schoolYear ?? "", strand: query.strand ?? "", section: query.section ?? "", archived: query.archived === "true",
        sortBy: isMain ? query.sortBy : undefined, sortDirection: isMain ? query.sortDirection : undefined });
    return <main className="dashboard-page" data-tracker-page><DashboardHeader title="Research Tracker" description="Authorized group requirements and verification." />
        <ResearchTracker key={JSON.stringify(query)} main canConfigure={isMain} initialQuery={parsed.success ? parsed.data : undefined} initialView={query.view === "queue" ? "queue" : query.view === "templates" ? "templates" : "overview"} initialPaperId={paper && paper <= 2147483647 ? paper : undefined} initialMilestoneId={milestone && milestone <= 2147483647 ? milestone : undefined} /></main>;
}
