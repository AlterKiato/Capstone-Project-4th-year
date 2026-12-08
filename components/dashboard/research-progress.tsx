"use client";
import Link from "next/link";
import { useDesktopTools, AvailabilityLink } from "./platform-availability";
import { useEffect, useId, useRef, useState } from "react";
import { readResearchProgressAction, mutateResearchProgressAction } from "@/lib/actions/research-progress.action";
import { milestoneCompleted, milestoneOverdue, milestoneStatus, researchProgressSummary, type ProgressMilestone, type ResearchProgress as Progress } from "@/lib/research-progress";
import type { ProgressMutation } from "@/lib/validations/research-progress";
import { taskDueDate } from "@/lib/workspace/task-board-view";
import ResearchDialog from "./research-dialog";
import ReloadControl from "./reload-control";
import NavigationIcon from "./navigation-icon";
import { ProgressCardSkeleton } from "./dashboard-skeleton";
import VerifiedMilestoneRing from "./verified-milestone-ring";
import studentStyles from "./student-research-tracker.module.css";
import styles from "./research-tracker.module.css";
import { confirmResearchNavigation } from "@/lib/utils/research-navigation";
import { usePageRefresh } from "@/lib/hooks/use-page-refresh";

type Operation = ProgressMutation["operation"];
export default function ResearchProgress({ paperId, onChanged, presentation = "default", quick = false, embedded = false, targetMilestoneId, refreshKey = 0, showReload = true, returnHref, autoRefresh = false }: {
    paperId: number; onChanged?: () => void; presentation?: "default" | "student"; quick?: boolean; embedded?: boolean; targetMilestoneId?: number; refreshKey?: number; showReload?: boolean; returnHref?: string; autoRefresh?: boolean;
}) {
    return <ProgressPanel key={`${paperId}:${targetMilestoneId ?? "all"}:${refreshKey}`} paperId={paperId} onChanged={onChanged} student={presentation === "student"} quick={quick} embedded={embedded} targetMilestoneId={targetMilestoneId} showReload={showReload} returnHref={returnHref} autoRefresh={autoRefresh} />;
}
function ProgressPanel({ paperId, onChanged, student, quick, embedded, targetMilestoneId, showReload, returnHref, autoRefresh }: {
    paperId: number; onChanged?: () => void; student: boolean; quick: boolean; embedded: boolean; targetMilestoneId?: number; showReload: boolean; returnHref?: string; autoRefresh: boolean;
}) {
    const desktop = useDesktopTools();
    const id = useId();
    const panel = useRef<HTMLElement>(null);
    const [progress, setProgress] = useState<Progress | null>(null), [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [modal, setModal] = useState<{ operation: Operation; row?: ProgressMilestone } | null>(null);
    const [reload, setReload] = useState(0);
    const reads = useRef(0);
    useEffect(() => {
        let active = true;
        reads.current++;
        readResearchProgressAction({ paperId }).then(result => {
            if (!active) return;
            setProgress(result.success ? result.data ?? null : null); setMessage(result.success ? "" : result.message); setLoading(false);
        }).catch(() => { if (active) { setMessage("Research progress could not be loaded. Reload to try again."); setLoading(false); } }).finally(() => { reads.current--; });
        return () => { active = false; };
    }, [paperId, reload]);
    usePageRefresh(() => { setReload(value => value + 1); }, autoRefresh && !modal,
        () => !loading && reads.current === 0, String(paperId));
    function refresh() { setLoading(true); setProgress(null); setModal(null); setReload(value => value + 1); }
    function saved() { refresh(); onChanged?.(); }
    const summary = progress ? researchProgressSummary(progress) : null;
    const approved = progress?.submissions.filter(row => row.status === "Approved") ?? [];
    const Requirements = student ? "ol" : "ul";
    const titles: Record<Operation, string> = { create: "Create requirement", edit: "Edit requirement", extend: "Extend deadline", link: "Link Approved evidence",
        verify: "Verify manuscript requirement", request: "Request completion verification", "verify-manual": "Verify manual requirement", return: "Return verification request" };
    return <section ref={panel} data-quick-progress={student && quick ? "" : undefined} className={`dashboard-panel ${styles.panel} ${student ? `${studentStyles.progress} ${!quick ? studentStyles.fullProgress : ""}` : ""}`} aria-labelledby={id} aria-busy={loading}>
        <div className={styles.toolbar}><h2 id={id}>{targetMilestoneId ? "Review milestone" : "Research Progress"}</h2>{showReload && <ReloadControl label="Reload progress" loading={loading} onClick={() => { if (!panel.current || confirmResearchNavigation(panel.current)) refresh(); }} />}</div>
        {loading && !progress ? <ProgressCardSkeleton label="Loading research progress…" student={student} quick={quick} />
            : <p role={student && message && !loading ? "alert" : "status"} aria-live="polite">{loading ? "Updating research progress…" : message}</p>}
        {progress && summary && !modal && <>
            {progress.paper && targetMilestoneId && <p><strong>{progress.paper.title}</strong> · {progress.paper.groupName}</p>}
            {!targetMilestoneId && (student ? summary.total ? <div data-quick-summary={quick ? "" : undefined} className={`${studentStyles.progressSummary} ${quick ? studentStyles.quickSummary : ""}`}>
                <div className={studentStyles.summaryContent}><p className={studentStyles.count}>{summary.completed} / {summary.total} verified</p><p className="form-help">Configured milestones verified by your Main Adviser.</p>
                    {quick && <progress aria-label="Verified milestones" value={summary.completed} max={summary.total} />}
                    <dl className={studentStyles.counts}><div><dt>Awaiting verification</dt><dd>{progress.milestones.filter(row => milestoneStatus(row) === "Awaiting verification").length}</dd></div>
                        <div><dt>Overdue requirements</dt><dd>{summary.overdue}</dd></div></dl>
                    {!quick && <p className="form-help">Next deadline: {summary.next ? <>{summary.next.title} · {taskDueDate(summary.next.effectiveDueDate ?? summary.next.dueDate)}</> : "No upcoming deadline"}</p>}
                </div>{!quick && <div className={studentStyles.progressRing}><VerifiedMilestoneRing completed={summary.completed} total={summary.total} /></div>}
            </div> : <p>Milestones are not configured. Your Main Adviser will configure requirements for this project.</p>
                : <p className={styles.summary}>{summary.total ? `${summary.completed} / ${summary.total} verified · ${Math.round(summary.percent ?? 0)}%` : "Not configured"}</p>)}
            {!quick && !targetMilestoneId && <p className="form-help">Deadlines use Manila dates. Overdue and verified completion are independent.</p>}
            {progress.readOnly && <p role="status">Archived research progress is read-only.</p>}
            {desktop && progress.canCreate && !targetMilestoneId && <button type="button" onClick={() => setModal({ operation: "create" })}>Create requirement</button>}
            {targetMilestoneId && !progress.milestones.some(row => row.id === targetMilestoneId) && <p role="alert">This milestone is unavailable for the selected paper. Return to the queue and reload.</p>}
            <Requirements className={`${styles.requirements} ${student ? studentStyles.requirements : ""}`}>{progress.milestones.filter(row => !targetMilestoneId || row.id === targetMilestoneId).map(row => <li key={row.id} data-completed={student && quick ? milestoneCompleted(row) : undefined}>
                <div data-milestone-overview={student && quick ? "" : undefined} className={student ? studentStyles.rowOverview : undefined}>
                <div className={styles.toolbar}><h3>{row.title}</h3>{!student && <span className={styles.badge}>{row.verificationType === "manual" ? "Manual verification" : "Approved manuscript"}</span>}</div>
                {!student && <RequirementDescription row={row} />}
                <p className={student ? studentStyles.rowStatus : undefined}><strong>{milestoneStatus(row)}</strong>{milestoneOverdue(row, progress.today) && <span className={student ? studentStyles.overdue : undefined}> · Overdue</span>}</p>
                <p className={student ? studentStyles.rowDeadline : undefined}>Effective deadline: <time dateTime={row.effectiveDueDate ?? row.dueDate}>{taskDueDate(row.effectiveDueDate ?? row.dueDate)}</time>
                    {!student && row.baselineDueDate && row.baselineDueDate !== (row.effectiveDueDate ?? row.dueDate) && <> · Baseline: <time dateTime={row.baselineDueDate}>{taskDueDate(row.baselineDueDate)}</time></>}</p>
                {!student && row.extensionReason && <p className={styles.prose}>Extension reason: {row.extensionReason}</p>}
                {row.evidence && <p>Evidence: {row.evidence.version} · {row.evidence.status}</p>}
                {progress.canManage && row.evidence && <AvailabilityLink href={`/dashboard/adviser/submissions/${row.evidence.id}?returnTo=${encodeURIComponent(returnHref ?? `/dashboard/adviser/tracker?paper=${paperId}`)}`}>Review linked manuscript →</AvailabilityLink>}
                {!student && row.verifiedAt && <p>Verified <time dateTime={row.verifiedAt}>{new Date(row.verifiedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</time></p>}
                {!student && row.pendingAttempt && <p className={styles.prose}>Student request: {row.pendingAttempt.notes}</p>}
                {student && row.attempts?.[0]?.state === "Returned" && !milestoneCompleted(row) && <p className={studentStyles.returned}>Returned: {row.attempts[0].returnReason}</p>}
                {row.canMutate && desktop && <div className={`${styles.actions} ${student ? studentStyles.rowActions : ""}`}>{progress.canManage ? <>
                    {desktop && progress.canConfigure && !targetMilestoneId && <><button type="button" onClick={() => setModal({ operation: "edit", row })}>Edit {row.title}</button>
                    <button type="button" onClick={() => setModal({ operation: "extend", row })}>Extend deadline</button></>}
                    {!milestoneCompleted(row) && <button type="button" disabled={row.verificationType !== "manual" && row.evidence?.status !== "Approved"}
                        onClick={() => setModal({ operation: row.verificationType === "manual" ? "verify-manual" : "verify", row })}>Verify completion</button>}
                    {row.pendingAttempt && <button type="button" onClick={() => setModal({ operation: "return", row })}>Return request</button>}
                </> : !milestoneCompleted(row) && (row.verificationType === "manual" ? !row.pendingAttempt && <button type="button"
                    className={student ? studentStyles.milestoneAction : undefined}
                    aria-label={`${row.attempts?.[0]?.state === "Returned" ? "Resubmit request" : "Request verification"} for ${row.title}`}
                    onClick={() => setModal({ operation: "request", row })}>{student && <NavigationIcon name="send" size={18} />}{row.attempts?.[0]?.state === "Returned" ? "Resubmit request" : "Request verification"}</button>
                    : approved.length > 0 && <button type="button" className={student ? studentStyles.milestoneAction : undefined}
                        aria-label={`${row.submissionId ? "Replace evidence" : "Link evidence"} for ${row.title}`}
                        onClick={() => setModal({ operation: "link", row })}>{student && <NavigationIcon name="link" size={18} />}{student ? row.submissionId ? "Replace evidence" : "Link evidence" : row.submissionId ? "Replace linked evidence" : "Link Approved evidence"}</button>)}</div>}
                {student && !milestoneCompleted(row) && row.verificationType !== "manual" && !approved.length && <Link className={`${studentStyles.rowActions} ${studentStyles.milestoneAction}`} href={`/dashboard/student/submissions?project=${paperId}`} aria-label={`View submissions for ${row.title}`} title="View submissions / revision feedback"><NavigationIcon name="document" size={18} />View submissions</Link>}
                </div>
                <div className={student ? studentStyles.disclosures : undefined}>
                {student && <details><summary>Requirement details</summary><div className={studentStyles.detailBody}><RequirementDescription row={row} />
                    {row.canMutate && desktop && !progress.canManage && milestoneCompleted(row) && row.verificationType === "manuscript" && approved.some(evidence => evidence.id !== row.submissionId) && <button type="button" className={studentStyles.milestoneAction} aria-label={`Replace evidence for ${row.title}`} onClick={() => setModal({ operation: "link", row })}><NavigationIcon name="link" size={18} />Replace evidence</button>}
                    {!quick && <><p>{row.verificationType === "manual" ? "Manual verification" : "Approved manuscript evidence"}</p>
                    {row.baselineDueDate && row.baselineDueDate !== (row.effectiveDueDate ?? row.dueDate) && <p>Original deadline: {taskDueDate(row.baselineDueDate)}</p>}
                    {row.extensionReason && <p className={styles.prose}>Extension: {row.extensionReason}</p>}
                    {row.verifiedAt && <p>Verified {new Date(row.verifiedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</p>}
                    {row.pendingAttempt && <p className={styles.prose}>Request notes: {row.pendingAttempt.notes}</p>}</>}
                </div></details>}
                {!quick && Boolean(row.attempts?.length) && <details><summary>Verification history ({row.attempts?.length})</summary><ol>{row.attempts?.map(attempt => <li key={attempt.id}>
                    <p><strong>{attempt.state}</strong> · <time dateTime={attempt.requestedAt}>{new Date(attempt.requestedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</time></p>
                    <p className={styles.prose}>Notes: {attempt.notes}</p>{attempt.returnReason && <p className={styles.prose}>Returned: {attempt.returnReason}</p>}
                    {attempt.verificationNotes && <p className={styles.prose}>Main verification notes: {attempt.verificationNotes}</p>}
                </li>)}</ol></details>}
                </div>
            </li>)}</Requirements>
            {!quick && progress.historyLimited && <p className="form-help">Showing the latest 100 historical attempts for this paper, plus current and pending references. Earlier records remain preserved.</p>}
        </>}
        {desktop && modal && progress && <ResearchDialog embedded={embedded} title={titles[modal.operation]} submitLabel={modal.operation === "verify" || modal.operation === "verify-manual" ? "Confirm verification" : "Save"}
            showCancel initialFocus="first" onClose={() => setModal(null)} onSuccess={saved} action={async form => {
                const base = { operation: modal.operation, paperId, ...(modal.row ? { milestoneId: modal.row.id, expectedRevision: modal.row.revision } : {}) };
                const fields = modal.operation === "create" || modal.operation === "edit" ? { title: form.get("title"), description: form.get("description"),
                    completionCriteria: form.get("completionCriteria"), verificationType: form.get("verificationType"), displaySequence: form.get("displaySequence") === "" ? null : Number(form.get("displaySequence")) } : {};
                return mutateResearchProgressAction({ ...base, ...fields,
                    ...(modal.operation === "create" || modal.operation === "extend" ? { dueDate: form.get("dueDate") } : {}),
                    ...(modal.operation === "extend" || modal.operation === "return" ? { reason: form.get("reason") } : {}),
                    ...(modal.operation === "request" ? { notes: form.get("notes") } : {}),
                    ...(modal.operation === "verify-manual" ? { verificationNotes: form.get("verificationNotes") } : {}),
                    ...(modal.operation === "link" ? { submissionId: Number(form.get("submissionId")), confirmReplacement: form.get("confirmReplacement") === "on" } : {}),
                    ...(modal.operation === "return" ? { attemptId: modal.row?.pendingAttempt?.id, expectedAttemptRevision: modal.row?.pendingAttempt?.revision } : {}) });
            }}>
            {progress.paper && <p>{progress.paper.title} · {progress.paper.groupName}</p>}
            {modal.row && <><p><strong>{modal.row.title}</strong> · {milestoneStatus(modal.row)}</p><RequirementDescription row={modal.row} />
                {modal.row.pendingAttempt && <p className={styles.prose}>Student request: {modal.row.pendingAttempt.notes}</p>}
                {modal.row.evidence && <p>Linked evidence: {modal.row.evidence.version} · {modal.row.evidence.status}</p>}</>}
            {(modal.operation === "create" || modal.operation === "edit") && <>
                <label htmlFor={`${id}-title`}>Requirement title</label><input id={`${id}-title`} name="title" required maxLength={200} defaultValue={modal.row?.title} />
                <label htmlFor={`${id}-description`}>Description</label><textarea id={`${id}-description`} name="description" maxLength={2000} defaultValue={modal.row?.description} />
                <label htmlFor={`${id}-criteria`}>Completion criteria</label><textarea id={`${id}-criteria`} name="completionCriteria" maxLength={2000} defaultValue={modal.row?.completionCriteria} />
                <label htmlFor={`${id}-type`}>Verification type</label><select id={`${id}-type`} name="verificationType" defaultValue={modal.row?.verificationType ?? "manuscript"}><option value="manuscript">Approved manuscript</option><option value="manual">Manual</option></select>
                <label htmlFor={`${id}-order`}>Display sequence (0–999)</label><input id={`${id}-order`} name="displaySequence" type="number" min={0} max={999} defaultValue={modal.row?.displaySequence ?? 0} />
                {modal.operation === "edit" && <p>Substantive title, description, criteria or type changes clear verification and supersede pending requests. Sequence-only changes preserve verification.</p>}
            </>}
            {(modal.operation === "create" || modal.operation === "extend") && <><label htmlFor={`${id}-due`}>Deadline (Asia/Manila)</label><input id={`${id}-due`} name="dueDate" type="date" required min="1900-01-01" max="9999-12-31" defaultValue={modal.row?.effectiveDueDate ?? modal.row?.dueDate} /></>}
            {(modal.operation === "extend" || modal.operation === "return") && <><label htmlFor={`${id}-reason`}>Reason (required)</label><textarea id={`${id}-reason`} name="reason" required maxLength={2000} /></>}
            {modal.operation === "extend" && <p>The original baseline and completed verification will be preserved.</p>}
            {modal.operation === "request" && <><label htmlFor={`${id}-notes`}>Request notes (required)</label><textarea id={`${id}-notes`} name="notes" required maxLength={2000} /></>}
            {modal.operation === "verify-manual" && <><label htmlFor={`${id}-verification`}>Main verification notes (required)</label><textarea id={`${id}-verification`} name="verificationNotes" required maxLength={2000} /><p>Any pending request is resolved with this verification.</p></>}
            {modal.operation === "link" && <><label htmlFor={`${id}-evidence`}>Approved submission from this paper</label><select id={`${id}-evidence`} name="submissionId" required defaultValue={modal.row?.submissionId ?? approved[0]?.id}>{approved.map(row => <option key={row.id} value={row.id}>{row.version} · {row.status}</option>)}</select>
                {modal.row?.verifiedAt && <label><input name="confirmReplacement" type="checkbox" required /> I understand replacing this evidence clears completion and requires Main verification again.</label>}</>}
            {modal.operation === "verify" && <p>Confirm completion using the linked Approved submission {modal.row?.evidence?.version}. This does not change the official manuscript decision.</p>}
        </ResearchDialog>}
    </section>;
}

function RequirementDescription({ row }: { row: ProgressMilestone }) {
    return <>{row.description && <p className={styles.prose}>{row.description}</p>}
        {row.completionCriteria && <p className={styles.prose}><strong>Completion criteria: </strong>{row.completionCriteria}</p>}</>;
}
