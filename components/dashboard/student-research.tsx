"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { StudentWorkspace } from "@/lib/services/student-workspace.service";
import { resolveResearchTarget, researchTargetFromUrl, type ResearchTarget } from "@/lib/student-research-view";
import { createStudentResearchAction } from "@/lib/actions/student-research.action";
import SubmissionUploadDialog from "./submission-upload-dialog";
import DownloadSubmissionButton from "@/app/dashboard/student/submissions/DownloadSubmissionButton";
import ResearchDialog from "./research-dialog";
import styles from "./student-ui.module.css";
import createStyles from "./student-research-create.module.css";
import { feedbackPlainText } from "@/lib/utils/feedback-content";
import { researchTabFromHash, type ResearchTab } from "@/lib/student-experience-view";
import StudentFeedbackDialog from "./student-feedback-dialog";
import NavigationIcon from "./navigation-icon";
import QuickMilestonePanel from "./quick-milestone-panel";
import { useResearchLocation, replaceResearchUrl } from "@/lib/hooks/use-research-location";
import type { RevisionPrecondition } from "@/lib/revision-workflow";
import { confirmResearchNavigation } from "@/lib/utils/research-navigation";
import RevisionChecklist from "./revision-checklist";
import StudentEvaluationDialog from "./student-evaluation-dialog";
import type { StudentEvaluationRequest } from "@/lib/student-evaluation";
import Link from "next/link";
import StudentProjectLinks from "./student-project-links";
import StudentActiveProjectMemory from "./student-active-project-memory";
import { useStudentActiveProject } from "@/lib/hooks/use-student-active-project";

import StudentAcademicStatus from "./student-academic-status";

type PdfCapabilities = Record<number, { legacy: boolean; leaderPresent: boolean; canSubmit: boolean; isLeader?: boolean } | null>;

export default function StudentResearch({ studentId, workspace, target, capabilities = {} }: { studentId: number; workspace: StudentWorkspace; target: ResearchTarget; capabilities?: PdfCapabilities }) {
    const [notice, setNotice] = useState("");
    return <StudentResearchContent studentId={studentId} workspace={workspace} target={target} capabilities={capabilities} notice={notice} setNotice={setNotice} />;
}

function StudentResearchContent({ studentId, workspace, target, notice, setNotice, capabilities }: {
    studentId: number; workspace: StudentWorkspace; target: ResearchTarget; notice: string; setNotice: (message: string) => void; capabilities: PdfCapabilities;
}) {
    const router = useRouter();
    const { switching, switchProject } = useStudentActiveProject(studentId);
    const location = useResearchLocation();
    const url = location ? new URL(location) : null;
    const linkedTarget = url ? researchTargetFromUrl(url) : target;
    const currentTarget = { ...linkedTarget, project: linkedTarget.project ?? target.project };
    const initial = resolveResearchTarget(workspace, currentTarget);
    const selectedId = initial.project?.id, expanded = initial.expandedId;
    function setExpanded(id: number | null) { replaceResearchUrl(url => { url.searchParams.set("submission", id === null ? "collapsed" : String(id)); url.searchParams.delete("feedback"); }); }
    const [details, setDetails] = useState(false);
    const [evaluation, setEvaluation] = useState<StudentEvaluationRequest | null>(null);
    const [modal, setModal] = useState<"create" | "upload" | null>(null);
    const [milestonesOpener, setMilestonesOpener] = useState<HTMLButtonElement | null>(null), [submittedPaper, setSubmittedPaper] = useState<number>();
    const tabs = useRef<(HTMLButtonElement | null)[]>([]);
    const hash = url?.hash ?? "";
    const tab = url?.searchParams.get("tab") === "revisions" ? "revisions" : researchTabFromHash(hash) === "revisions" ? "revisions" : "history";
    function setTab(next: Exclude<ResearchTab, "progress">) { replaceResearchUrl(url => {
        if (selectedId) url.searchParams.set("project", String(selectedId));
        url.searchParams.set("tab", next); url.hash = next === "revisions" ? "revision-checklist" : "research-history";
    }); }
    const [submissionRequest, setSubmissionRequest] = useState({ paperId: 0, attempt: 0 }), [preparingSubmission, setPreparingSubmission] = useState(false);
    const [uploadPaperId, setUploadPaperId] = useState<number>();
    const [revisionExpected, setRevisionExpected] = useState<RevisionPrecondition>();
    const [visited, setVisited] = useState({ history: true, revisions: false });
    const feedback = initial.feedbackId && initial.expandedId ? { submissionId: initial.expandedId, feedbackId: initial.feedbackId } : null;
    function setFeedback(value: { submissionId: number; feedbackId: number } | null) { replaceResearchUrl(url => {
        if (value) { url.searchParams.set("submission", String(value.submissionId)); url.searchParams.set("feedback", String(value.feedbackId)); }
        else url.searchParams.delete("feedback");
    }); }
    const project = workspace.projects.find(item => item.id === selectedId);
    const history = resolveResearchTarget(workspace, { project: String(selectedId), submission: undefined, feedback: undefined }).submissions;
    const capability = project ? capabilities[project.groupId] : null;
    const canSubmit = !project?.archivedAt && Boolean(capability && (capability.legacy || capability.canSubmit));
    const lifecycleAllows = !history.length || history[0].status === "Revision Required";
    const choices = ["history", "revisions"] as const;
    const panels = { history: "research-history", revisions: "research-revisions-panel" };
    const viewedSubmission = history.find(row => row.id === feedback?.submissionId);
    const viewedFeedback = viewedSubmission?.feedback.find(row => row.id === feedback?.feedbackId);
    const projectId = project?.id;
    if (tab === "revisions" && !visited.revisions) setVisited({ ...visited, revisions: true });
    if (modal === "upload" && uploadPaperId !== projectId) setModal(null);
    useEffect(() => {
        if (hash === "#research-progress" && projectId && !project?.archivedAt) {
            if (confirmResearchNavigation()) router.replace(`/dashboard/student/tracker?paper=${projectId}`);
            return;
        }
        const frame = requestAnimationFrame(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" }); });
        return () => cancelAnimationFrame(frame);
    }, [hash, projectId, project?.archivedAt, router]);
    function success(projectId?: number) {
        const creating = modal === "create";
        if (!creating && project) setSubmittedPaper(project.id);
        setModal(null); setNotice(creating ? "Research project created successfully." : "Research submitted successfully.");
        if (creating && projectId) router.replace(`/dashboard/student/submissions?project=${projectId}`);
        else router.refresh();
    }
    return <>
        <StudentActiveProjectMemory studentId={studentId} projectId={project?.archivedAt ? undefined : project?.id} />
        <div className={styles.researchProjectToolbar}>
            {workspace.projects.some(item => !item.archivedAt) && <div className={`${styles.selector} ${styles.researchProjectSelector}`}><label htmlFor="research-project">Research project</label>
                <select id="research-project" value={project?.archivedAt ? "" : selectedId ?? ""} disabled={modal !== null || switching} aria-busy={switching} onChange={event => {
                    const id = Number(event.target.value);
                    if (!workspace.projects.some(item => item.id === id)) return;
                    void switchProject(id, () => {
                        setDetails(false); setNotice(""); setEvaluation(null); setVisited({ history: true, revisions: false });
                        router.push(`/dashboard/student/submissions?project=${id}`, { scroll: false });
                    });
                }}>{(!project || project.archivedAt) && <option value="" disabled>Select an active project</option>}{workspace.projects.filter(item => !item.archivedAt).map(item => <option key={item.id} value={item.id}>{item.title}{item.archivedAt ? " (Archived - Read-only)" : ""}</option>)}</select></div>}
            {workspace.groups.length > 0 && <button type="button" className={`${styles.primary} ${styles.createProjectButton}`} onClick={() => setModal("create")}><span aria-hidden="true">+</span>Create Project</button>}
        </div>
        {project?.archivedAt && <p className="research-notice">Archived project - Read-only history for your group. Research Tracker is unavailable for archived projects.</p>}
        {workspace.projects.some(item => item.archivedAt) && <details><summary>Archived projects</summary><ul>{workspace.projects.filter(item => item.archivedAt).map(item => <li key={item.id}><Link href={`/dashboard/student/submissions?project=${item.id}`}>{item.title}</Link> - Archived - {item.status}</li>)}</ul></details>}
        <StudentProjectLinks paperId={project?.id} current="submissions" archived={Boolean(project?.archivedAt)} />
        <p role="status" className={styles.notice}>{notice}</p>
        {initial.invalid && <p role="alert">The linked project, version or feedback is unavailable. Select an authorized project or version explicitly.</p>}
        {!project?.archivedAt && submittedPaper === project?.id && submittedPaper && <button type="button" className={styles.toggle} data-milestones-opener onClick={event => { setMilestonesOpener(event.currentTarget); }}>View milestones</button>}
        <section className={`dashboard-panel ${styles.compactProject}`} aria-labelledby="project-heading">
            {project ? <><div className={styles.projectSummary}>
                    <div className={styles.projectIdentity}>
                        <p className={styles.projectEyebrow}>Project control</p>
                        <h2 id="project-heading" tabIndex={-1} className={styles.controlTitle}>{project.title}</h2>
                        {project.category && <p className="form-help">{project.category}</p>}
                    </div>
                    <span className={`${styles.badge} academic-status`} data-status={project.status}>{project.status === "Approved" ? "Manuscript Approved" : project.status}</span>
                    <button type="button" className={styles.projectDetailsToggle} aria-expanded={details} aria-controls="project-description" onClick={() => setDetails(!details)}>
                        <NavigationIcon name={details ? "chevron-up" : "chevron-down"} size={18} />{details ? "Hide Details" : "View Details"}
                    </button>
                </div>
                <div id="project-description" className={styles.projectDescription} hidden={!details}>
                    <dl className={styles.projectMetadata}>
                        <div><dt>Abstract</dt><dd>{project.abstract}</dd></div>
                        <div><dt>Keywords</dt><dd>{project.keywords || "Not specified"}</dd></div>
                    </dl>
                </div>
            </> : <><h2 id="project-heading" tabIndex={-1}>Research Project</h2><p>{currentTarget.project !== undefined ? "Select an available research project to view its details." : workspace.groups.length ? "No research projects yet." : "Your Adviser must assign you to a research group before you can create a project."}</p></>}
        </section>
        {project && <StudentAcademicStatus key={`academic-status-${project.id}`} paperId={project.id} />}
        <section className={`dashboard-panel ${styles.submissionsPanel}`} aria-label="Research submissions">
            <div className={styles.submissionToolbar}><div role="tablist" aria-label="Research submissions" className={styles.researchTabs}>
                {choices.map((choice, index) => <button key={choice} ref={element => { tabs.current[index] = element; }} id={`research-${choice}-tab`} type="button" role="tab" aria-controls={panels[choice]} aria-selected={tab === choice} tabIndex={tab === choice ? 0 : -1}
                    onClick={() => { setTab(choice); setVisited(value => ({ ...value, [choice]: true })); }} onKeyDown={event => {
                        const next = event.key === "ArrowRight" ? (index + 1) % 2 : event.key === "ArrowLeft" ? (index + 1) % 2 : event.key === "Home" ? 0 : event.key === "End" ? 1 : null;
                        if (next !== null) { event.preventDefault(); tabs.current[next]?.focus(); }
                    }}>{choice === "history" ? "History" : "Revisions"}</button>)}
            </div><div className={styles.submissionActions}>{project && !project.archivedAt && <button type="button" className={styles.toggle} data-milestones-opener onClick={event => { setMilestonesOpener(event.currentTarget); }}><NavigationIcon name="checklist" size={18} />Milestones</button>}
            {project && canSubmit && lifecycleAllows && <button type="button" className={styles.primary} disabled={preparingSubmission} onClick={() => {
                if (document.querySelector('[data-research-pending="true"]')) { confirmResearchNavigation(); return; }
                setPreparingSubmission(true); setSubmissionRequest(value => ({ paperId: project.id, attempt: value.attempt + 1 })); setVisited(value => ({ ...value, revisions: true }));
            }}><NavigationIcon name="document" size={18} />{preparingSubmission ? "Checking revisions…" : "Submit PDF"}</button>}</div></div>
            {project && !project.archivedAt && (!canSubmit || !lifecycleAllows) && <p className="research-notice">{!capability ? "Submission permission could not be verified. Reload to try again." : !canSubmit ? !capability.leaderPresent ? "Awaiting Group Leader. PDF submission permissions are suspended." : "Submit PDFs permission is required to upload." : "A new version can be submitted after the latest version is marked Revision Required."} <Link href="/dashboard/student/group">View My Group <span aria-hidden="true">→</span></Link></p>}
            <div id="research-history" role="tabpanel" aria-labelledby="research-history-tab" hidden={tab !== "history"} className={styles.tabPanel}>
            <h2 id="history-heading" className={`${styles.historyHeading} dashboard-label`}><NavigationIcon name="history" size={18} />Submission History</h2>
            {!history.length ? <p>{project ? canSubmit ? "Not yet submitted. Submit a PDF for this project’s first version." : "Not yet submitted. A group member with PDF submission permission can submit the first version. Check My Group for your current permissions." : "Submission versions will appear here after you create a project and submit a PDF."}</p> :
                <ol className={styles.history}>{history.map(submission => <li key={submission.id}>
                    <h3><button type="button" className={styles.row} aria-expanded={expanded === submission.id} aria-controls={`version-${submission.id}`} onClick={() => setExpanded(expanded === submission.id ? null : submission.id)}>
                        <strong>{submission.version}</strong><time dateTime={submission.submittedAt}>{new Date(submission.submittedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</time><span className={`${styles.badge} academic-status`} data-status={submission.status}>{submission.status}</span><span className={styles.expandLabel} aria-hidden="true"><NavigationIcon name={expanded === submission.id ? "chevron-up" : "chevron-down"} size={18} /></span>
                    </button></h3>
                    <div id={`version-${submission.id}`} hidden={expanded !== submission.id} className={styles.body}>
                        <h4>Submission remarks</h4><p className="research-comments">{submission.remarks || "No remarks provided."}</p>
                        <DownloadSubmissionButton submissionId={submission.id} />
                        <h4>Adviser Feedback · {submission.version}</h4>
                        {submission.feedbackUnavailable ? <p role="alert">Feedback could not be retrieved. Reload to try again.</p> : !submission.feedback.length ? <p>No feedback recorded for this version yet.</p> : submission.feedback.map(item => <div key={item.id} className={styles.feedbackEntry}>
                            <p><strong>Decision: {item.decision}</strong> · <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString("en-PH", { timeZone: "Asia/Manila" })}</time></p>
                            <p className={styles.feedbackPreview}>{feedbackPlainText(item.comments).slice(0, 180)}{feedbackPlainText(item.comments).length > 180 ? "…" : ""}</p>
                            <div className={styles.feedbackActions}>
                                <button id={`feedback-${item.id}`} type="button" className={`${styles.toggle} action-with-icon`} onClick={() => setFeedback({ submissionId: submission.id, feedbackId: item.id })} aria-label={`Feedback for ${submission.version}`} title={`View feedback for ${submission.version}`}><NavigationIcon name="feedback" size={18} />Feedback</button>
                                {item.evaluationState === "available" && <button type="button" className={`${styles.toggle} action-with-icon`} onClick={() => setEvaluation({ paperId: submission.paperId, submissionId: submission.id, version: submission.version, feedbackId: item.id })} aria-label={`Evaluation for ${submission.version}`} title={`View evaluation for ${submission.version}`}><NavigationIcon name="checklist" size={18} />Evaluation</button>}
                            </div>
                            {item.evaluationState === "none" && <p className="form-help">No criteria-based evaluation for this review.</p>}
                        </div>)}
                    </div>
                </li>)}</ol>}
            </div>
            <div id="research-revisions-panel" role="tabpanel" aria-labelledby="research-revisions-tab" tabIndex={-1} hidden={tab !== "revisions"} className={styles.tabPanel}>
                {project ? (visited.revisions || tab === "revisions") && <RevisionChecklist key={project.id} paperId={project.id} submissionRequest={submissionRequest.paperId === project.id ? submissionRequest.attempt : 0}
                    onSubmissionReady={expected => { setRevisionExpected(expected); setUploadPaperId(project.id); setSubmissionRequest({ paperId: project.id, attempt: 0 }); setPreparingSubmission(false); setModal("upload"); }}
                    onSubmissionBlocked={() => { setSubmissionRequest({ paperId: project.id, attempt: 0 }); setPreparingSubmission(false); setTab("revisions"); }} /> : <>
                    <h3>Revision Checklist</h3><p>{currentTarget.project !== undefined ? "Select an available project to view its revision checklist." : workspace.groups.length
                        ? "Create a research project first. Finalized revision items will appear here when your Adviser returns a manuscript with corrections."
                        : "Your Adviser must assign you to a research group before a project’s revision checklist is available."}</p>
                </>}
            </div>
        </section>
        {milestonesOpener && project && !project.archivedAt && !modal && !evaluation && !feedback && <QuickMilestonePanel key={`milestones-${project.id}`} paper={project} opener={milestonesOpener} onClose={() => setMilestonesOpener(null)} />}
        {evaluation && <StudentEvaluationDialog request={evaluation} onClose={() => setEvaluation(null)} />}
        {viewedSubmission && viewedFeedback && <StudentFeedbackDialog version={viewedSubmission.version} decision={viewedFeedback.decision} reviewedAt={viewedFeedback.createdAt} comments={viewedFeedback.comments} onClose={() => {
            setFeedback(null); requestAnimationFrame(() => document.getElementById(`feedback-${viewedFeedback.id}`)?.focus());
        }} />}
        {modal === "create" && <ResearchDialog title="Create Research Project" submitLabel="Create project" className={createStyles.dialog} showCancel cancelFirst initialFocus="first" action={createStudentResearchAction} onSuccess={success} onClose={() => setModal(null)}>
            <div className={createStyles.body}>
                <p className={createStyles.intro}>Create a project for your research group. Research group, title and abstract are required.</p>
                <div className={createStyles.primaryFields}>
                    <div><label htmlFor="groupId">Research Group</label><select id="groupId" name="groupId" required defaultValue={workspace.groups[0]?.id}>{workspace.groups.map(group => <option key={group.id} value={group.id}>{group.groupName}</option>)}</select></div>
                    <div><label htmlFor="title">Research Title</label><input id="title" name="title" required maxLength={200} placeholder="Enter your research title" /></div>
                </div>
                <div><div className={createStyles.fieldHeading}><label htmlFor="abstract">Abstract</label><span id="abstract-help">Summarize your project’s purpose and approach.</span></div><textarea id="abstract" name="abstract" rows={6} required aria-describedby="abstract-help" /></div>
                <div className={createStyles.optionalFields}>
                    <div><label htmlFor="category">Category <span>(optional)</span></label><input id="category" name="category" maxLength={100} /></div>
                    <div><label htmlFor="keywords">Keywords <span>(optional)</span></label><input id="keywords" name="keywords" maxLength={500} /></div>
                </div>
            </div>
        </ResearchDialog>}
        {modal === "upload" && project && uploadPaperId === project.id && <SubmissionUploadDialog key={`submission-upload-${project.id}`} project={project} revision={revisionExpected} onSuccess={() => success()} onClose={() => setModal(null)} />}
    </>;
}
