import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/authorization";
import { getCurrentMainAdviser } from "@/lib/auth/main-adviser";
import { ROLE_IDS } from "@/lib/auth/roles";
import { getMainAdviserReport } from "@/lib/services/main-adviser-report.service";
import { getPeriodActivityReport } from "@/lib/services/period-activity.service";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import AdminReportControls from "@/components/dashboard/admin-report-controls";
import PeriodActivityControls from "@/components/dashboard/period-activity-controls";
import { currentActivityAvailability } from "@/lib/reporting/activity-coverage";
import { defaultActivityPeriods } from "@/lib/reporting/period-activity";
import NavigationIcon from "@/components/dashboard/navigation-icon";
import chartStyles from "@/components/dashboard/native-charts.module.css";

export default async function MainAdviserReportsPage() {
    const session = await requireRole([ROLE_IDS.ADVISER]);
    if (!await getCurrentMainAdviser(session.userId)) redirect("/dashboard/adviser");
    const defaults = defaultActivityPeriods();
    const [result, activityResult] = await Promise.all([
        getMainAdviserReport({ reportType: "current-supervision-summary", selection: "all", sections: [], format: "preview" }),
        getPeriodActivityReport({ reportType: "period-activity", period: defaults.monthly, format: "preview" }, "main"),
    ]);
    if ((!result.ok && result.status === 403) || (!activityResult.ok && activityResult.status === 403) || !await getCurrentMainAdviser(session.userId)) redirect("/dashboard/adviser");
    return <main className="dashboard-page">
        <DashboardHeader title="Research Supervision Reports" description="Institutional research supervision, including archived groups." />
        <p><Link href="/dashboard/adviser" className="context-row action-with-icon"><NavigationIcon name="arrow-left" size={18} />Back to Adviser Dashboard</Link></p>
        <div className={chartStyles.reportLayout}>
            <AdminReportControls kind="main" initialReport={result.ok ? result.report : null} initialError={result.ok ? undefined : result.message} />
            <PeriodActivityControls kind="main" availability={currentActivityAvailability()} defaults={defaults}
                initialReport={activityResult.ok ? activityResult.report : null}
                initialError={activityResult.ok ? undefined : activityResult.message}
                initialCoverageStatus={!activityResult.ok && "coverageStatus" in activityResult && activityResult.coverageStatus === "before-start" ? "before-start" : activityResult.ok ? null : "unavailable"} />
        </div>
    </main>;
}
