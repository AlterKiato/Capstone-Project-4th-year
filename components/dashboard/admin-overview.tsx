import type { AdminDashboardStats, RecentActivity } from "@/lib/services/dashboard.service";
import type { ServiceResult } from "@/types/auth";
import styles from "./admin-overview.module.css";
import NavigationIcon from "./navigation-icon";
import CompactBarChart from "./compact-bar-chart";
import DonutChart, { researchStatusColor } from "./donut-chart";
import chartStyles from "./native-charts.module.css";
import ContextHelp from "./context-help";
import Link from "next/link";

export function AdminUserDistribution({ stats }: { stats: Pick<AdminDashboardStats, "usersByRole" | "studentAffiliation" | "papersByStatus"> }) {
    return <div className={`${chartStyles.pair} ${styles.charts}`}>
        <section className={`dashboard-panel ${styles.section}`} aria-label="Registered Students by Strand">
            <div className={chartStyles.heading}><h2>Registered Students by Strand</h2>
                <ContextHelp label="About Student strand counts">Current registered Student affiliations across all school years, including inactive accounts, inactive sections and Unassigned Students. Affiliation is not verified institutional enrollment and is independent of research groups.</ContextHelp></div>
            <p className="form-help">Current Student affiliations by strand.</p>
            <CompactBarChart label="Registered Students by Strand" rows={stats.studentAffiliation.strands} emptyMessage="No registered Students." />
        </section>
        <section className={`dashboard-panel ${styles.section} ${styles.statusChart}`} aria-label="Research Paper Status">
            <div className={chartStyles.heading}><h2>Research Paper Status</h2>
                <ContextHelp label="About research paper status counts">Current paper statuses include papers in archived groups. Each project is one research paper; submission versions are not additional papers. These are current statuses, not historical period-end statuses.</ContextHelp></div>
            <p className="form-help">Current status of research papers.</p>
            <DonutChart label="Research Paper Status" totalLabel="Research papers" rows={stats.papersByStatus.map(row => ({ label: row.status, value: row.count, color: researchStatusColor(row.status) }))} emptyMessage="No research papers." />
        </section>
    </div>;
}

export function AdminAccountSummary({ stats }: { stats: Pick<AdminDashboardStats, "totalStudents" | "totalAdvisers" | "usersByRole"> }) {
    return <section className={styles.accountSummary} aria-labelledby="admin-account-summary">
        <div className={styles.accountSummaryHeader}>
            <h2 id="admin-account-summary">Account Breakdown</h2>
            <p>Current accounts, including inactive accounts.</p>
        </div>
        <div className={styles.accountSummaryBody}>
            <div className={styles.accountTotals}>
                <h3>Student and Adviser Totals</h3>
                <dl className={styles.secondary} aria-label="Additional user statistics">
                    <div><dt>Total Students</dt><dd>{stats.totalStudents.toLocaleString("en-PH")}</dd></div>
                    <div><dt>Total Advisers</dt><dd>{stats.totalAdvisers.toLocaleString("en-PH")}</dd></div>
                </dl>
            </div>
            <div className={styles.accountRoles}>
                <h3>All Account Roles</h3>
                <dl className={styles.roleCounts} aria-label="Current accounts by role">{stats.usersByRole.map(row => <div key={row.role}><dt>{row.role}</dt><dd>{row.count.toLocaleString("en-PH")}</dd></div>)}</dl>
            </div>
        </div>
    </section>;
}

export function AdminMetrics({ stats, reports = false }: { stats: AdminDashboardStats; reports?: boolean }) {
    const metrics = [
        { label: "Total Users", value: stats.totalUsers, help: "Active and inactive accounts" },
        { label: reports ? "Total Research Groups" : "Research Groups", value: stats.totalGroups, help: "Includes archived groups" },
        { label: reports ? "Total Research Papers" : "Research Papers", value: stats.totalResearchPapers, help: "Projects, not submission versions" },
        { label: reports ? "Total Published Repository Papers" : "Published Repository Papers", value: stats.totalPublishedPapers, help: "Published approved papers with an approved submission" },
    ];
    return <dl className={`${styles.metrics} ${reports ? styles.reportMetrics : ""} dashboard-metrics`} aria-label="System statistics">
        {metrics.map(metric => <div key={metric.label} className="dashboard-panel">
            <dt className="dashboard-label"><NavigationIcon name={metric.label === "Total Users" ? "users" : metric.label.includes("Groups") ? "group" : metric.label.includes("Repository") ? "book" : "document"} size={18} /><span>{metric.label}</span></dt><dd>{metric.value}</dd><dd className="form-help">{metric.help}</dd>
        </div>)}
    </dl>;
}

export function AdminActivity({ title, result }: { title: string; result: ServiceResult<RecentActivity[]> }) {
    return <section className={`dashboard-panel ${styles.section}`} aria-label={title}>
        <div className={styles.activityHeader}>
            <h2>{title}</h2>
            <Link className={styles.activityLink} href="/dashboard/admin/activity-logs" prefetch={false}>View All Activity <span aria-hidden="true">→</span></Link>
        </div>
        <p className="form-help">Latest five recorded events, newest first. This is not a complete audit of all system operations. Times shown in Philippine time.</p>
        {!result.success || !result.data ? <p className="form-message" role="alert">{result.message}</p>
            : result.data.length === 0 ? <p className={styles.empty}>No system activity has been recorded yet.</p>
                : <ul className={styles.activities}>{result.data.map(activity => <li key={activity.id}>
                    <span>{activity.action}</span>
                    <time dateTime={activity.createdAt.toISOString()}>{activity.createdAt.toLocaleString("en-PH", {
                        day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila",
                    })}</time>
                </li>)}</ul>}
    </section>;
}
