import LatestAnnouncement from "@/components/dashboard/latest-announcement";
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
import MainResearchProgress from "@/components/dashboard/main-research-progress";
import { readResearchTracker } from "@/lib/services/research-tracker.service";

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
    const tracker = await readResearchTracker({ view: "queue" });
    const summary = tracker.success ? tracker.data.summary : null;
    const metrics = [
        { label: "Research Groups", value: overview.totalGroups, help: "Includes archived groups" },
        { label: "Pending Reviews", value: overview.pending, help: "Submitted or under review" },
        { label: "Active Research Papers", value: summary?.papers ?? "Unavailable", help: "Projects in active groups" },
        { label: "Awaiting Verification", value: summary?.awaiting ?? "Unavailable", help: "Milestones in active groups" },
    ];

    return (
        <main className={`dashboard-page ${styles.overview}`}>
            <DashboardHeader title="Research Overview" portalLabel="Main Adviser workspace" description="Supervise institutional research, review manuscripts and verify milestones." />

            <h2 className={styles.overviewTitle}>Research Overview</h2>
            <dl className={`${styles.metrics} dashboard-metrics`} aria-label="Adviser workload">
                {metrics.map(metric => <div key={metric.label} className="dashboard-panel" data-priority={metric.label === "Pending Reviews" && typeof metric.value === "number" && metric.value > 0 ? "pending" : undefined}>
                    <dt className="dashboard-label"><NavigationIcon name={metric.label === "Research Groups" ? "group" : metric.label === "Pending Reviews" ? "document" : "checklist"} size={18} /><span>{metric.label}</span></dt><dd>{metric.value}</dd><dd className="form-help">{metric.help}</dd>
                </div>)}
            </dl>
            <div className={styles.featured}>
            <section className={`dashboard-panel ${styles.section}`} aria-labelledby="institutional-progress-heading">
                <div className={styles.sectionHeader}><h2 id="institutional-progress-heading">Institutional Research Progress</h2><Link className={styles.action} href="/dashboard/adviser/tracker">Open Research Tracker <span aria-hidden="true">→</span></Link></div>
                <p className="form-help">All active-group papers. Archived groups are excluded; overdue deadlines are independent of verification.</p>
                {summary ? <MainResearchProgress summary={summary} /> : <p role="alert" className="form-message">{tracker.success ? "Research Tracker is unavailable." : tracker.message}</p>}
            </section>
            <LatestAnnouncement variant="adviser" />
            </div>
            <div className={styles.priorities}>
            <section className={`dashboard-panel ${styles.section}`} aria-labelledby="attention-heading">
                <h2 id="attention-heading">Pending Manuscript Reviews</h2>
                <p className="form-help">Up to five submission versions, oldest first. Includes archived groups.</p>
                {overview.attention.length ? <ul className={styles.list}>{overview.attention.map(item => <li key={item.id} className={styles.row}>
                    <div className={styles.details}>
                        <h3>{item.researchTitle}</h3><p className="form-help">{item.groupName}</p>
                        <div className={styles.metadata}><span>{item.version}</span><span className={`${styles.badge} academic-status`} data-status={item.status}>{item.status}</span>
                            <span className="form-help">Submitted <time dateTime={item.submittedAt.toISOString()}>{item.submittedAt.toLocaleDateString("en-PH", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Manila" })}</time></span>
                        </div>
                    </div>
                    <Link className={`${styles.action} ${styles.secondaryAction}`} href={`/dashboard/adviser/submissions/${item.id}`} aria-label={`View Details: ${item.researchTitle}, ${item.version}`} title={`View details for ${item.researchTitle}, ${item.version}`}><NavigationIcon name="eye" size={16} />View Details</Link>
                </li>)}</ul> : <p className={styles.empty}>You&apos;re all caught up. No submissions currently need your review.</p>}
            </section>
            <section className={`dashboard-panel ${styles.section}`} aria-labelledby="verification-heading">
                <div className={styles.sectionHeader}><h2 id="verification-heading">Milestone Verification</h2><Link className={styles.action} href="/dashboard/adviser/tracker?view=queue">View Verification Queue <span aria-hidden="true">→</span></Link></div>
                <p className="form-help">Up to five awaiting requirements in active groups, ordered by paper and milestone.</p>
                {!tracker.success ? <p role="alert" className="form-message">{tracker.message}</p> : tracker.data.queue.length ? <ul className={styles.list}>{tracker.data.queue.slice(0, 5).map(item => <li key={item.id} className={styles.row}>
                    <div className={styles.details}><h3>{item.title}</h3><p className="form-help">{item.paperTitle} · {item.groupName}</p><span className={styles.badge}>{item.verificationType === "manual" ? "Manual request" : "Approved manuscript evidence"}</span></div>
                    <Link className={`${styles.action} ${styles.secondaryAction}`} href={`/dashboard/adviser/tracker?view=queue&paper=${item.paperId}&milestone=${item.id}`} aria-label={`Review milestone: ${item.title}, ${item.paperTitle}`}>Review <span aria-hidden="true">→</span></Link>
                </li>)}</ul> : <p className={styles.empty}>No milestones currently await verification.</p>}
            </section>
            <section className={`dashboard-panel ${styles.section} ${styles.groupSection}`} aria-labelledby="groups-heading">
                <div className={styles.sectionHeader}><h2 id="groups-heading">Research Groups</h2><Link className={`${styles.action} context-section`} href="/dashboard/adviser/groups">View All Groups<span aria-hidden="true">→</span></Link></div>
                {overview.groups.length ? <ul className={styles.list}>{overview.groups.map(group => <li key={group.id} className={styles.row}>
                    <div className={styles.details}><h3>{group.groupName}</h3><p className="form-help">{[group.strand, group.section].filter(Boolean).join(" · ")}</p>
                        <p className="form-help">{group.memberCount} {group.memberCount === 1 ? "member" : "members"} · {group.projectCount} {group.projectCount === 1 ? "research project" : "research projects"}</p>
                    </div><Link className={`${styles.action} ${styles.secondaryAction} ${styles.iconAction}`} href="/dashboard/adviser/groups" aria-label={`View Groups: ${group.groupName}`} title={`View group ${group.groupName}`}><NavigationIcon name="group" size={18} /></Link>
                </li>)}</ul> : <p className={styles.empty}>You have no research groups yet. Your groups will appear here once created.</p>}
            </section>
            </div>

            <div className={styles.workspaceLinks}>
            <section className={`dashboard-panel ${styles.workspaceEntry}`} aria-labelledby="adviser-report-entry-title">
                <div><h2 id="adviser-report-entry-title">Research Supervision Summary</h2>
                    <p className="form-help">Current groups, research projects and submission-version workload.</p></div>
                <Link href="/dashboard/adviser/reports" className={`${styles.action} ${styles.secondaryAction}`}><NavigationIcon name="report" size={16} />View supervision reports</Link>
            </section>

            <section className={`dashboard-panel ${styles.workspaceEntry}`} aria-labelledby="adviser-ai-entry-title">
                <div><h2 id="adviser-ai-entry-title">AI Research Assistant</h2>
                    <p className="form-help">Prepared research writing guidance within an authorized submission review.</p></div>
                <Link href="/dashboard/adviser/submissions" className={`${styles.action} ${styles.secondaryAction}`}><NavigationIcon name="document" size={16} />Choose a submission</Link>
            </section>
            </div>
        </main>
    );
}
