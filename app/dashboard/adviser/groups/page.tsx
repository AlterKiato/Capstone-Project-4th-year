import { Suspense } from "react";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import AdviserGroups from "@/components/dashboard/adviser-groups";
import { getAdviserGroupsDirectory } from "@/lib/services/adviser-groups.service";
import styles from "@/components/dashboard/adviser-groups.module.css";
import DashboardSkeleton from "@/components/dashboard/dashboard-skeleton";

export default function AdviserGroupsPage() {
    return <Suspense fallback={<DashboardSkeleton page="groups" />}><GroupsDirectory /></Suspense>;
}

async function GroupsDirectory() {
    const data = await getAdviserGroupsDirectory();
    if (!data) {
        return <main className="dashboard-page"><DashboardHeader title="Adviser workspace" email="" /><p role="status">Research Adviser designation and group assignment are managed by Admin and the Main Research Adviser. A current Adviser designation is required for research review.</p></main>;
    }
    return <main className={`dashboard-page ${styles.page}`}>
        <DashboardHeader title="Research Groups" email={data.email} portalLabel={data.canManage ? "Main Adviser workspace" : "Research Adviser workspace"} description={data.canManage ? "Manage groups, membership, and Research Adviser assignments." : "Review projects in your assigned groups."} />
        <AdviserGroups groups={data.groups} canManage={data.canManage} />
    </main>;
}
