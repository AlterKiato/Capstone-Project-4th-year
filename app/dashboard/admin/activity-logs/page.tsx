import { requireRole } from "@/lib/auth/authorization";
import { ROLE_IDS } from "@/lib/auth/roles";
import { getAdminActivityLogs } from "@/lib/services/activity-log.service";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import AdminActivityLogs from "@/components/dashboard/admin-activity-logs";
import styles from "@/components/dashboard/admin-management.module.css";

export default async function ActivityLogsPage({ searchParams }: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const session = await requireRole([ROLE_IDS.ADMIN]);
    const result = await getAdminActivityLogs(await searchParams);
    return <main className={`dashboard-page admin-surface ${styles.page}`}>
        <DashboardHeader title="Activity Logs" email={session.email} />
        <p className="dashboard-context">Browse recorded system activity. This history does not cover every system operation.</p>
        <AdminActivityLogs result={result} />
    </main>;
}
