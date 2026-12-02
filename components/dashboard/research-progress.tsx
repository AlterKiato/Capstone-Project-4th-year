"use client";
import { useEffect, useId, useState } from "react";
import { readResearchProgressAction, mutateResearchProgressAction } from "@/lib/actions/research-progress.action";
import { milestoneCompleted, milestoneOverdue, milestoneStatus, researchProgressSummary, type ProgressMilestone, type ResearchProgress as Progress } from "@/lib/research-progress";
import type { ProgressMutation } from "@/lib/validations/research-progress";
import { taskDueDate } from "@/lib/workspace/task-board-view";
import ResearchDialog from "./research-dialog";
import ReloadControl from "./reload-control";
import VerifiedMilestoneRing from "./verified-milestone-ring";
import studentStyles from "./student-research-tracker.module.css";
import styles from "./research-tracker.module.css";

type Operation = ProgressMutation["operation"];
export default function ResearchProgress({ paperId, onChanged, presentation = "default" }: { paperId: number; onChanged?: () => void; presentation?: "default" | "student" }) {
    return <ProgressPanel key={paperId} paperId={paperId} onChanged={onChanged} student={presentation === "student"} />;
}
function ProgressPanel({ paperId, onChanged, student }: { paperId: number; onChanged?: () => void; student: boolean }) {
    const id = useId();
    const [progress, setProgress] = useState<Progress | null>(null), [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [modal, setModal] = useState<{ operation: Operation; row?: ProgressMilestone } | null>(null);
    const [reload, setReload] = useState(0);
    useEffect(() => {
        let active = true;
        readResearchProgressAction({ paperId }).then(result => {
            if (!active) return;
            setProgress(result.success ? result.data ?? null : null); setMessage(result.success ? "" : result.message); setLoading(false);
        }).catch(() => { if (active) { setMessage("Research progress could not be loaded. Reload to try again."); setLoading(false); } });
        return () => { active = false; };
    }, [paperId, reload]);
    function refresh() { setLoading(true); setProgress(null); setModal(null); setReload(value => value + 1); }
    function saved() { refresh(); onChanged?.(); }
    const summary = progress ? researchProgressSummary(progress) : null;
    const approved = progress?.submissions.filter(row => row.status === "Approved") ?? [];
    const Requirements = student ? "ol" : "ul";
    const titles: Record<Operation, string> = { create: "Create requirement", edit: "Edit requirement", extend: "Extend deadline", link: "Link Approved evidence",
        verify: "Verify manuscript requirement", request: "Request completion verification", "verify-manual": "Verify manual requirement", return: "Return verification request" };
    return <section className={`dashboard-panel ${styles.panel} ${student ? studentStyles.progress : ""}`} aria-labelledby={id} aria-busy={loading}>
        <div className={styles.toolbar}><h2 id={id}>Research Progress</h2><ReloadControl label="Reload progress" loading={loading} onClick={refresh} /></div>
        <p role={student && message && !loading ? "alert" : "status"} aria-live="polite">{loading ? "Loading research progress…" : message}</p>
        {progress && summary && <>
            {student ? summary.total ? <div className={studentStyles.progressSummary}>
                <div><p className={studentStyles.count}>{summary.completed} / {summary.total} verified</p><p className="form-help">Configured milestones verified by your Main Adviser.</p>
                    <dl className={studentStyles.counts}><div><dt>Awaiting verification</dt><dd>{progress.milestones.filter(row => milestoneStatus(row) === "Awaiting verification").length}</dd></div>
                        <div><dt>Overdue requirements</dt><dd>{summary.overdue}</dd></div></dl>
                </div><VerifiedMilestoneRing completed={summary.completed} total={summary.total} />
            </div> : <p>Milestones are not configured. Your Main Adviser will configure requirements for this project.</p>
                : <p className={styles.summary}>{summary.total ? `${summary.completed} / ${summary.total} verified · ${Math.round(summary.percent ?? 0)}%` : "Not configured"}</p>}
            <p className="form-help">{summary.overdue} overdue. Overdue dates and verified completion are separate states. Deadlines use Asia/Manila dates.</p>
            {progress.readOnly && <p role="status">Archived research progress is read-only.</p>}
            {progress.canCreate && <button type="button" onClick={() => setModal({ operation: "create" })}>Create requirement</button>}
            {student && summary.total > 0 && <h3 className={studentStyles.requirementsTitle}>Milestone requirements</h3>}
            <Requirements className={`${styles.requirements} ${student ? studentStyles.requirements : ""}`}>{progress.milestones.map(row => <li key={row.id}>
                <div className={styles.toolbar}><h3>{row.title}</h3><span className={styles.badge}>{row.verificationType === "manual" ? "Manual verification" : "Approved manuscript"}</span></div>
                {student ? (row.description || row.completionCriteria) && <details><summary>Requirement details</summary><RequirementDescription row={row} /></details> : <RequirementDescription row={row} />}
                <p><strong>{milestoneStatus(row)}</strong>{milestoneOverdue(row, progress.today) && <span className={student ? studentStyles.overdue : undefined}> · Overdue</span>}</p>
                <p>Effective deadline: <time dateTime={row.effectiveDueDate ?? row.dueDate}>{taskDueDate(row.effectiveDueDate ?? row.dueDate)}</time>
                    {row.baselineDueDate && <> · Baseline: <time dateTime={row.baselineDueDate}>{taskDueDate(row.baselineDueDate)}</time></>}</p>
                {row.extensionReason && <p className={styles.prose}>Extension reason: {row.extensionReason}</p>}
                {row.evidence && <p>Evidence: {row.evidence.version} · {row.evidence.status}</p>}
                {row.verifiedAt && <p>Verified <time dateTime={row.verifiedAt}>{new Date(row.verifiedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</time></p>}
                {row.pendingAttempt && <p className={styles.prose}>Pending request: {row.pendingAttempt.notes}</p>}
                {row.canMutate && <div className={styles.actions}>{progress.canManage ? <>
                    <button type="button" onClick={() => setModal({ operation: "edit", row })}>Edit {row.title}</button>
                    <button type="button" onClick={() => setModal({ operation: "extend", row })}>Extend deadline</button>
                    {!milestoneCompleted(row) && <button type="button" disabled={row.verificationType !== "manual" && row.evidence?.status !== "Approved"}
                        onClick={() => setModal({ operation: row.verificationType === "manual" ? "verify-manual" : "verify", row })}>Verify completion</button>}
                    {row.pendingAttempt && <button type="button" onClick={() => setModal({ operation: "return", row })}>Return request</button>}
                </> : row.verificationType === "manual" ? <button type="button" disabled={Boolean(row.pendingAttempt) || milestoneCompleted(row)}
                    onClick={() => setModal({ operation: "request", row })}>{row.attempts?.[0]?.state === "Returned" ? "Resubmit request" : "Request verification"}</button>
                    : <button type="button" disabled={!approved.length} onClick={() => setModal({ operation: "link", row })}>{row.submissionId ? "Replace linked evidence" : "Link Approved evidence"}</button>}</div>}
                {Boolean(row.attempts?.length) && <details><summary>Verification history ({row.attempts?.length})</summary><ol>{row.attempts?.map(attempt => <li key={attempt.id}>
                    <p><strong>{attempt.state}</strong> · <time dateTime={attempt.requestedAt}>{new Date(attempt.requestedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</time></p>
                    <p className={styles.prose}>Notes: {attempt.notes}</p>{attempt.returnReason && <p className={styles.prose}>Returned: {attempt.returnReason}</p>}
                    {attempt.verificationNotes && <p className={styles.prose}>Main verification notes: {attempt.verificationNotes}</p>}
                </li>)}</ol></details>}
            </li>)}</Requirements>
            {progress.historyLimited && <p className="form-help">Showing the latest 100 historical attempts for this paper, plus current and pending references. Earlier records remain preserved.</p>}
        </>}
        {modal && progress && <ResearchDialog title={titles[modal.operation]} submitLabel={modal.operation === "verify" || modal.operation === "verify-manual" ? "Confirm verification" : "Save"}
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
            {modal.row && <p>{modal.row.title}</p>}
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
