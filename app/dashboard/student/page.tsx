import LatestAnnouncement from "@/components/dashboard/latest-announcement";
import Link from "next/link";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import GroupMembers from "@/components/dashboard/group-members";
import styles from "@/components/dashboard/student-ui.module.css";
import { getStudentWorkspace } from "@/lib/services/student-workspace.service";
import { getCurrentStudentVerificationStatus } from "@/lib/services/email-verification-status.service";
import FeedbackContent from "@/components/feedback-content";
import StudentProgressWidgets from "@/components/dashboard/student-progress-widgets";
import NavigationIcon from "@/components/dashboard/navigation-icon";
import { resolveResearchTarget } from "@/lib/student-research-view";

export default async function StudentPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const [workspace, verification] = await Promise.all([
        getStudentWorkspace(), getCurrentStudentVerificationStatus(),
    ]);
    if (!workspace) return <main className="dashboard-page"><h1>Student Dashboard</h1><p role="alert">Your account access could not be verified.</p></main>;
    const { groups, projects, submissions } = workspace;
    const query = await searchParams;
    const selectedProject = resolveResearchTarget(workspace, { project: query.project, submission: undefined, feedback: undefined }).project;
    const latestFeedback = submissions.flatMap(submission => submission.feedback.map(feedback => ({ submission, feedback })))
        .sort((a, b) => Date.parse(b.feedback.createdAt) - Date.parse(a.feedback.createdAt) || b.feedback.id - a.feedback.id)[0];
    const projectSummaries = projects.map(project => {
        const history = resolveResearchTarget(workspace, { project: String(project.id), submission: undefined, feedback: undefined }).submissions;
        const group = groups.find(group => group.id === project.groupId);
        return { id: project.id, title: project.title, status: project.status, submissionCount: history.length, latestVersion: history[0]?.version ?? null,
            groupContext: group ? [group.groupName, group.schoolYear, group.strand, group.section].filter(Boolean).join(" \u00b7 ") : undefined };
    });
    return <main className="dashboard-page student-overview">
        <DashboardHeader title="Student Dashboard" description="Follow your group’s research, upcoming work and Adviser feedback." />
        {verification && !verification.verified && <aside className={`research-notice ${styles.verificationNotice}`} aria-label="Email verification">
            <NavigationIcon name="mail" size={20} />
            <div><h2>Email verification</h2><p>Complete verification for your account when needed. Your research workspace remains available.</p>
            <Link href="/dashboard/student/verify-email">Check email verification</Link></div>
        </aside>}
        {!verification && <p className={`research-notice ${styles.verificationNotice}`} role="status">Email verification status is temporarily unavailable. Your research workspace remains available. <Link href="/dashboard/student/verify-email">Check verification status</Link>.</p>}
        <StudentProgressWidgets projects={projectSummaries} initialProjectId={selectedProject?.id} announcement={<LatestAnnouncement variant="student" />} groupOverview={!groups.length ? <section className="dashboard-panel"><h2>No Research Group Assigned</h2><p>Research group details and adviser feedback will appear after your Adviser assigns you to a group.</p></section> :
            <section className={styles.dashboardGroup} aria-label="Research group">{groups.map(group => <div className={styles.dashboardGroupRow} key={group.id}>
                <div><h2 className="dashboard-label"><NavigationIcon name="group" size={18} />{group.groupName}</h2><p className="form-help">{[group.strand, group.section, group.schoolYear].filter(Boolean).join(" \u00b7 ")}</p><p className={styles.memberCount}>{group.members.length} {group.members.length === 1 ? "member" : "members"}</p></div>
                <GroupMembers members={group.members} />
            </div>)}</section>}>
            <section className={`dashboard-panel ${styles.dashboardFeedback}`} aria-labelledby="dashboard-feedback-heading">
                <h2 id="dashboard-feedback-heading" className="dashboard-label"><NavigationIcon name="feedback" size={18} />Latest Adviser Feedback</h2>
                <p className="form-help">Across your submissions</p>
                {latestFeedback ? <>
                    <div className={styles.excerpt}><FeedbackContent value={latestFeedback.feedback.comments} /></div>
                    <p className={styles.dashboardFeedbackSource}>{projects.find(project => project.id === latestFeedback.submission.paperId)?.title}{" \u00b7 "}{latestFeedback.submission.version}</p>
                    <p className="form-help">Reviewed <time dateTime={latestFeedback.feedback.createdAt}>{new Date(latestFeedback.feedback.createdAt).toLocaleDateString("en-PH", { timeZone: "Asia/Manila" })}</time></p>
                    <Link className="context-detail action-with-icon" href={`/dashboard/student/submissions?project=${latestFeedback.submission.paperId}&submission=${latestFeedback.submission.id}&feedback=${latestFeedback.feedback.id}#feedback-${latestFeedback.feedback.id}`}><NavigationIcon name="feedback" size={18} />Feedback</Link>
                </> : <p>{submissions.some(item => item.feedbackUnavailable) ? "Feedback could not be retrieved. Reload to try again." : "No adviser feedback yet."}</p>}
            </section>
        </StudentProgressWidgets>
    </main>;
}
