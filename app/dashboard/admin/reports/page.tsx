import LocalAIAssistance from "@/components/dashboard/local-ai-assistance";
import { requireRole } from "@/lib/auth/authorization";
import { ROLE_IDS } from "@/lib/auth/roles";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import { AdminMetrics } from "@/components/dashboard/admin-overview";
import styles from "@/components/dashboard/admin-overview.module.css";
import { getAdminDashboardStats } from "@/lib/services/dashboard.service";
import { getPeriodActivityReport } from "@/lib/services/period-activity.service";
import Link from "next/link";
import AdminReportControls from "@/components/dashboard/admin-report-controls";
import { getAdminReport } from "@/lib/services/admin-report.service";
import PeriodActivityControls from "@/components/dashboard/period-activity-controls";
import { currentActivityAvailability } from "@/lib/reporting/activity-coverage";
import { defaultActivityPeriods } from "@/lib/reporting/period-activity";
import chartStyles from "@/components/dashboard/native-charts.module.css";

export default async function AdminReportsPage() {
    const session = await requireRole([ROLE_IDS.ADMIN]);
    const defaults = defaultActivityPeriods();
    const [statsResult, reportResult, activityResult] = await Promise.all([
        getAdminDashboardStats(),
        getAdminReport({ reportType: "current-summary", selection: "all", sections: [], format: "preview" }),
        getPeriodActivityReport({ reportType: "period-activity", period: defaults.monthly, format: "preview" }, "admin"),
    ]);
    const stats = statsResult.success ? statsResult.data : undefined;
    return <main className={`dashboard-page ${styles.overview}`}>
        <DashboardHeader title="Admin Reports" email={session.email} description="System-wide research and user statistics." />
        {stats ? <>
            <section aria-labelledby="system-overview-heading">
                <h2 id="system-overview-heading">System Overview</h2>
                <AdminMetrics stats={stats} reports />
            </section>
        </> : <p className="form-message" role="alert">{statsResult.message}</p>}
        <div className={chartStyles.reportLayout}>
            <AdminReportControls initialReport={reportResult.ok ? reportResult.report : null} initialError={reportResult.ok ? undefined : reportResult.message} />
            <PeriodActivityControls kind="admin" availability={currentActivityAvailability()} defaults={defaults}
                initialReport={activityResult.ok ? activityResult.report : null}
                initialError={activityResult.ok ? undefined : activityResult.message}
                initialCoverageStatus={!activityResult.ok && "coverageStatus" in activityResult && activityResult.coverageStatus === "before-start" ? "before-start" : activityResult.ok ? null : "unavailable"} />
        </div>
        <section className={`dashboard-panel ${styles.activityShortcut}`} aria-label="Activity Logs">
            <h2>Activity Logs</h2>
            <Link className="context-detail" href="/dashboard/admin/activity-logs" prefetch={false}>View Activity Logs <span aria-hidden="true">→</span></Link>
        </section>
        <LocalAIAssistance feature="admin" />
    </main>;
}
