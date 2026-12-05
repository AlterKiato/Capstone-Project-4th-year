import LatestAnnouncement from "@/components/dashboard/latest-announcement";
import { requireRole } from "@/lib/auth/authorization";
import { ROLE_IDS } from "@/lib/auth/roles";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import { AdminMetrics, AdminActivity, AdminUserDistribution, AdminAccountSummary, AdminReportGuide } from "@/components/dashboard/admin-overview";
import styles from "@/components/dashboard/admin-overview.module.css";
import { getAdminDashboardStats, getAdminRecentActivities } from "@/lib/services/dashboard.service";
import { Suspense } from "react";
import DashboardSkeleton from "@/components/dashboard/dashboard-skeleton";

export default async function AdminPage() {
    const session = await requireRole([ROLE_IDS.ADMIN]);
    return <Suspense fallback={<DashboardSkeleton page="admin" />}><AdminOverview email={session.email} /></Suspense>;
}

async function AdminOverview({ email }: { email: string }) {
    const [statisticsResult, activitiesResult] = await Promise.all([
        getAdminDashboardStats(), getAdminRecentActivities(),
    ]);
    const statistics = statisticsResult.success ? statisticsResult.data : undefined;
    return <main className={`dashboard-page ${styles.overview}`}>
        <div className={styles.headingRow}>
            <DashboardHeader title="Admin Dashboard" email={email} />
        </div>
        {statistics ? <AdminMetrics stats={statistics} /> : <p className="form-message" role="alert">{statisticsResult.message}</p>}
        <div className={styles.workspace}>
            {statistics && <div className={styles.analysis}>
                <AdminUserDistribution stats={statistics} />
                <AdminAccountSummary stats={statistics} />
            </div>}
            <aside className={styles.updates} aria-label="Announcements, recent activity, and report guidance">
                <LatestAnnouncement variant="admin" />
                <div className={styles.activity}><AdminActivity title="Recent Activity" result={activitiesResult} /></div>
                <AdminReportGuide />
            </aside>
        </div>
    </main>;
}
