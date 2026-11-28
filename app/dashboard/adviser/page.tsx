import DashboardHeader from "@/components/dashboard/dashboard-header";
import Link from "next/link";
import CoAdviserOverview from "@/components/dashboard/co-adviser-overview";
import NavigationIcon from "@/components/dashboard/navigation-icon";
import { getCoAdviserWorkspace } from "@/lib/services/co-adviser.service";
import styles from "@/components/dashboard/adviser-overview.module.css";
import { getAdviserDashboard } from "@/lib/services/adviser-dashboard.service";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ROLE_IDS } from "@/lib/auth/roles";
import { getDashboardAccount } from "@/lib/services/dashboard-account.service";
import DashboardSkeleton from "@/components/dashboard/dashboard-skeleton";
import assistantStyles from "@/components/dashboard/adviser-research-assistant.module.css";

/**
 * Adviser dashboard entry page.
 *
 * Only users with the Adviser role can access this page.
 */
export default async function AdviserPage() {
    // Resolve the cached current account before the overview can stream its fallback.
    const account = await getDashboardAccount();
    if (!account) return null; // The shared layout renders the account-access error.
    if (account.roleId !== ROLE_IDS.ADVISER) redirect("/dashboard");
    return <Suspense fallback={<DashboardSkeleton page="adviser" />}><AdviserOverview /></Suspense>;
}

async function AdviserOverview() {
    const overview = await getAdviserDashboard();
    if (!overview) {
        const delegated = await getCoAdviserWorkspace();
        return delegated.success && delegated.data ? <CoAdviserOverview workspace={delegated.data} /> :
            <main className="dashboard-page"><DashboardHeader title="Adviser Dashboard" email="" /><p role="alert" className="form-message">{delegated.message}</p></main>;
    }
    const metrics = [
        { label: "Research Groups", value: overview.totalGroups, help: "Groups you manage" },
        { label: "Pending Reviews", value: overview.pending, help: "Submitted or under review" },
        { label: "Reviewed Submissions", value: overview.reviewed, help: "Approved or revision required" },
    ];

    return (
        <main className={`dashboard-page ${styles.overview}`}>
            <DashboardHeader title="Adviser Dashboard" portalLabel="Main Adviser portal" description="Overview of your research groups and submissions." />

            <dl className={`${styles.metrics} dashboard-metrics`} aria-label="Adviser workload">
                {metrics.map(metric => <div key={metric.label} className="dashboard-panel" data-priority={metric.label === "Pending Reviews" && metric.value > 0 ? "pending" : undefined}>
                    <dt className="dashboard-label"><NavigationIcon name={metric.label === "Research Groups" ? "group" : metric.label === "Pending Reviews" ? "document" : "checklist"} size={18} /><span>{metric.label}</span></dt><dd>{metric.value}</dd><dd className="form-help">{metric.help}</dd>
                </div>)}
            </dl>
            <section className={`dashboard-panel ${styles.section}`} aria-labelledby="attention-heading">
                <h2 id="attention-heading">Needs Your Attention</h2>
                <p className="form-help">Up to five submission versions, oldest first.</p>
                {overview.attention.length ? <ul className={styles.list}>{overview.attention.map(item => <li key={item.id} className={styles.row}>
                    <div className={styles.details}>
                        <h3>{item.researchTitle}</h3><p className="form-help">{item.groupName}</p>
                        <div className={styles.metadata}><span>{item.version}</span><span className={`${styles.badge} academic-status`} data-status={item.status}>{item.status}</span>
                            <span className="form-help">Submitted <time dateTime={item.submittedAt.toISOString()}>{item.submittedAt.toLocaleDateString("en-PH", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Manila" })}</time></span>
                        </div>
                    </div>
                    <Link className={`${styles.action} context-row`} href={`/dashboard/adviser/submissions/${item.id}`} aria-label={`View Details: ${item.researchTitle}, ${item.version}`} title={`View details for ${item.researchTitle}, ${item.version}`}><NavigationIcon name="eye" size={18} /></Link>
                </li>)}</ul> : <p className={styles.empty}>You&apos;re all caught up. No submissions currently need your review.</p>}
            </section>
            <section className={`dashboard-panel ${styles.section}`} aria-labelledby="groups-heading">
                <div className={styles.sectionHeader}><h2 id="groups-heading">Research Groups</h2><Link className={`${styles.action} context-section`} href="/dashboard/adviser/groups">View All Groups<span aria-hidden="true">→</span></Link></div>
                {overview.groups.length ? <ul className={styles.list}>{overview.groups.map(group => <li key={group.id} className={styles.row}>
                    <div className={styles.details}><h3>{group.groupName}</h3><p className="form-help">{[group.strand, group.section].filter(Boolean).join(" · ")}</p>
                        <p className="form-help">{group.memberCount} {group.memberCount === 1 ? "member" : "members"} · {group.projectCount} {group.projectCount === 1 ? "research project" : "research projects"}</p>
                    </div><Link className={`${styles.action} context-row`} href="/dashboard/adviser/groups" aria-label={`View Groups: ${group.groupName}`} title={`View group ${group.groupName}`}><NavigationIcon name="group" size={18} /></Link>
                </li>)}</ul> : <p className={styles.empty}>You have no research groups yet. Your groups will appear here once created.</p>}
            </section>

            <section className={`dashboard-panel ${assistantStyles.entry}`} aria-labelledby="adviser-report-entry-title">
                <div><h2 id="adviser-report-entry-title">Research Supervision Summary</h2>
                    <p className="form-help">Current groups, research projects and submission-version workload.</p></div>
                <Link href="/dashboard/adviser/reports" className="context-row">View supervision reports</Link>
            </section>

            <section className={`dashboard-panel ${assistantStyles.entry}`} aria-labelledby="adviser-ai-entry-title">
                <div><h2 id="adviser-ai-entry-title">AI Research Assistant</h2>
                    <p className="form-help">Prepared research writing guidance within an authorized submission review.</p></div>
                <Link href="/dashboard/adviser/submissions" className="context-row">Choose a submission</Link>
            </section>
        </main>
    );
}
