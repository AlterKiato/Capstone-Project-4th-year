import { readAcademicPresentation } from "@/lib/services/academic-presentation.service";
import AcademicStatusSummary from "@/components/dashboard/academic-status-summary";
﻿import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdviserReviewDetails } from "@/lib/services/adviser-submissions-ui.service";
import { SUBMISSION_STATUS as STATUS } from "@/lib/constants/submission-status";
import SubmissionStatus from "@/components/dashboard/submission-status";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import { SubmissionDate } from "@/components/dashboard/adviser-submissions";
import styles from "@/components/dashboard/adviser-submissions.module.css";
import AuthorizedPdfPreview from "../AuthorizedPdfPreview";
import ReviewDraftBoundary from "../ReviewDraftBoundary";
import SubmissionVersionNavigator from "../SubmissionVersionNavigator";
import workspace from "../review-workspace.module.css";
import StartReviewButton from "../StartReviewButton";
import FeedbackForm from "../FeedbackForm";
import FeedbackContent from "@/components/feedback-content";
import OfficialFeedbackDraft from "../OfficialFeedbackDraft";
import ReviewWorkspace from "../ReviewWorkspace";
import ReviewTabs from "../ReviewTabs";
import RevisionDraftProvider from "../RevisionDraft";
import AdviserResearchAssistant from "@/components/dashboard/adviser-research-assistant";
import { safeTrackerReturn } from "@/lib/utils/tracker-navigation";
import academicStyles from "@/components/dashboard/academic-completion.module.css";
import AcademicEvaluationResults from "@/components/dashboard/academic-evaluation-results";
import { readAcademicResults } from "@/lib/services/academic-result.service";
import { readFinalResearchClearance } from "@/lib/services/research-clearance.service";
import FinalResearchClearance from "@/components/dashboard/final-research-clearance";
import AcademicClearanceEligibilitySummary from "@/components/dashboard/academic-clearance-eligibility";

export const runtime = "nodejs";
export const maxDuration = 60;

export default async function AdviserSubmissionDetailsPage({ params, searchParams }: { params: Promise<{ submissionId: string }>; searchParams?: Promise<{ assignment?: string | string[]; returnTo?: string | string[] }> }) {
    const { submissionId } = await params;
    const parsedSubmissionId = Number(submissionId);
    if (!Number.isSafeInteger(parsedSubmissionId) || parsedSubmissionId <= 0) notFound();
    const details = await getAdviserReviewDetails(parsedSubmissionId);
    if (!details) notFound();
    const { submission, feedback, feedbackUnavailable } = details;
    const academicResults = details.isMain ? await readAcademicResults(submission.paperId) : null;
    const clearanceEligibility = details.isMain ? await readFinalResearchClearance(submission.paperId) : null;
    const academicSummary = !details.isMain ? await readAcademicPresentation(submission.paperId) : null;
    const candidateReturn = safeTrackerReturn((await searchParams)?.returnTo);
    const returnTo = candidateReturn && new URL(candidateReturn, "https://local.invalid").searchParams.get("paper") === String(submission.paperId) ? candidateReturn : undefined;
    const completed = submission.status === STATUS.APPROVED || submission.status === STATUS.REVISION_REQUIRED;
    const versions = details.versions.some(version => version.id === submission.id) ? details.versions :
        [{ id: submission.id, version: submission.version, status: submission.status }, ...details.versions];
    return <ReviewDraftBoundary key={submission.id}><OfficialFeedbackDraft><RevisionDraftProvider><AdviserResearchAssistant submissionId={submission.id}><main className={`dashboard-page research-workspace ${styles.page} ${styles.detailPage} ${workspace.page}`}>
        <p><Link href={returnTo ?? "/dashboard/adviser/submissions"} className="research-back context-back"><span aria-hidden="true">←</span>{returnTo ? "Back to Tracker" : "Back to Submissions"}</Link></p>
        <DashboardHeader title={submission.researchTitle} email={details.email} portalLabel={details.isMain ? "Main Adviser workspace" : "Research Adviser workspace"} description={submission.groupName} />
        <div className={workspace.summary}><SubmissionStatus status={submission.status} /></div>
        <section className={`dashboard-panel ${workspace.information}`} aria-labelledby="submission-info-heading">
            <h2 id="submission-info-heading">Submission Information</h2>
            <dl className={workspace.metadata}>
                <div><dt>Submitting Student</dt><dd>{submission.studentFirstName} {submission.studentLastName}</dd></div>
                <div><dt>Submitted</dt><dd><SubmissionDate value={submission.submittedAt.toISOString()} /></dd></div>
            </dl>
            <div className={workspace.remarks}><h3>Student remarks</h3><p>{submission.remarks?.trim() ? submission.remarks : "No remarks provided for this version."}</p></div>
        </section>
        <div className={workspace.toolbar}><SubmissionVersionNavigator submissionId={submission.id} versions={versions} returnTo={returnTo} />
        <Link className="context-detail" href={returnTo ?? `/dashboard/adviser/tracker?paper=${submission.paperId}`}>Open milestone verification →</Link>
        {details.versionsUnavailable && <p role="status" className="form-help">Version history is unavailable. The selected submission remains open.</p>}
        </div>
        <ReviewWorkspace version={submission.version} document={<AuthorizedPdfPreview key={submission.id} submissionId={submission.id} version={submission.version} />}>
            <ReviewTabs showHistory={details.isMain} submissionId={submission.id} paperId={submission.paperId} version={submission.version} versions={versions} editable={submission.status === STATUS.UNDER_REVIEW}>
            <div className={workspace.reviewStatus}><p className="form-help">Review status</p><SubmissionStatus status={submission.status} /></div>
            <div className={workspace.reviewBody} tabIndex={0} role="region" aria-label="Adviser review content">
            {submission.status === STATUS.SUBMITTED ? <><p className="dashboard-context">Start review before recording feedback. This changes the submission to Under Review; it does not issue a decision.</p><StartReviewButton submissionId={submission.id} /></> :
                submission.status === STATUS.UNDER_REVIEW ? <FeedbackForm key={submission.id} submissionId={submission.id} /> :
                    <p className="dashboard-context">{completed ? `Review complete for ${submission.version}. The recorded decision is read-only.` : `This version is ${submission.status}. Feedback is available only while Under Review.`}</p>}
            {completed && <section className={workspace.history} aria-labelledby="recorded-feedback-heading">
                <h3 id="recorded-feedback-heading">Recorded feedback for {submission.version}</h3>
                {feedbackUnavailable ? <p role="alert" className="form-message">Recorded feedback could not be retrieved. Reload to try again.</p> : feedback.length ? feedback.map(entry => <article className={styles.feedback} key={entry.id}>
                    <div className={styles.feedbackHeader}><SubmissionStatus status={entry.decision} /><span className="form-help">{entry.firstName || entry.lastName ? `${entry.firstName ?? ""} ${entry.lastName ?? ""}`.trim() : "Reviewer unavailable"}</span><span className="form-help"><SubmissionDate value={entry.createdAt.toISOString()} /></span></div>
                    <FeedbackContent value={entry.comments} />
                </article>) : <p>No recorded feedback is available for this submission version.</p>}
            </section>}
            </div>
            </ReviewTabs>
        </ReviewWorkspace>
        {details.isMain && academicResults && clearanceEligibility ? <section className={`dashboard-panel ${academicStyles.integration}`} aria-label="Academic completion">
        <div className={academicStyles.formLink}><Link href={`/research-clearance/${submission.paperId}`} target="_blank" rel="noopener">Prepare institutional signature form <span className="sr-only">(opens a new tab)</span></Link><span className="form-help">Available before clearance; does not grant approval.</span></div>
        {academicResults.success ? <AcademicEvaluationResults embedded latestVersion={clearanceEligibility.success ? clearanceEligibility.data.eligibility.finalManuscript?.version : undefined} key={submission.paperId} initial={academicResults.data} submissionId={submission.id} />
            : <section className="dashboard-panel"><h2>Academic Evaluation Result</h2><p role="alert" className="form-message">{academicResults.message}</p></section>}
        {clearanceEligibility.success ? <><details className={academicStyles.prerequisites} open={!clearanceEligibility.data.eligibility.eligible}><summary>System prerequisites · {clearanceEligibility.data.eligibility.conditions.filter(row => row.satisfied).length}/{clearanceEligibility.data.eligibility.conditions.length}</summary><AcademicClearanceEligibilitySummary embedded result={clearanceEligibility.data.eligibility} /></details><FinalResearchClearance embedded key={`${submission.paperId}:${clearanceEligibility.data.history[0]?.id ?? 0}:${clearanceEligibility.data.history[0]?.invalidatedAt ?? "valid"}`} {...clearanceEligibility.data} /></>
            : <section className="dashboard-panel"><h2>Academic Clearance Eligibility</h2><p role="alert" className="form-message">{clearanceEligibility.message}</p></section>}
        </section> : academicSummary ? <AcademicStatusSummary data={academicSummary} /> : <p role="status">Academic status is unavailable.</p>}
    </main></AdviserResearchAssistant></RevisionDraftProvider></OfficialFeedbackDraft></ReviewDraftBoundary>;
}
