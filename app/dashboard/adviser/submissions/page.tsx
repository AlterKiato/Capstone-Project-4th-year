import DashboardHeader from "@/components/dashboard/dashboard-header";
import AdviserSubmissions from "@/components/dashboard/adviser-submissions";
import styles from "@/components/dashboard/adviser-submissions.module.css";
import { getAdviserSubmissionsDirectory } from "@/lib/services/adviser-submissions-ui.service";
import { redirect } from "next/navigation";
import { isTemplateView } from "@/lib/evaluation-templates";
import { EVALUATION_CRITERIA_HREF } from "@/lib/constants/dashboard-navigation";

export default async function AdviserSubmissionsPage({ searchParams }: { searchParams?: Promise<{ view?: string | string[] }> }) {
    if (isTemplateView((await searchParams)?.view)) redirect(EVALUATION_CRITERIA_HREF);
    const directory = await getAdviserSubmissionsDirectory();
    return <main className={`dashboard-page research-workspace ${styles.page}`}>
        <DashboardHeader title="Research Submissions" portalLabel="Adviser workspace"
            description={directory ? "Review manuscripts in your authorized research groups." : "Review manuscripts within your current Adviser scope."} />
        {directory ? <AdviserSubmissions submissions={directory.submissions} /> :
            <p role="status">Review access requires a current Main Research Adviser or Research Adviser designation and eligible group scope.</p>}
    </main>;
}
