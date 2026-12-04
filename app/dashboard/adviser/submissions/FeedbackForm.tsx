"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createAdviserFeedbackAction } from "@/lib/actions/adviser-feedback.action";
import { createReviewConfirmation, matchesReviewConfirmation, type ReviewConfirmation } from "@/lib/utils/review-confirmation";
import { useReviewDraft, useReviewDraftStatus } from "./ReviewDraftBoundary";
import styles from "./review-workspace.module.css";
import FeedbackEditor from "./FeedbackEditor";
import FeedbackContent from "@/components/feedback-content";
import { validateFeedback } from "@/lib/utils/feedback-content";
import UnsavedFeedbackToast from "./UnsavedFeedbackToast";
import { useOfficialFeedbackDraft } from "./OfficialFeedbackDraft";
import { appendRecommendation } from "@/lib/utils/recommendation-import";
import { useRevisionDraft } from "./RevisionDraft";
import { revisionDraftsSchema } from "@/lib/validations/revision";
import ContextHelp from "@/components/dashboard/context-help";
import NavigationIcon from "@/components/dashboard/navigation-icon";
import SubmissionEvaluation, { EvaluationConfirmation, useSubmissionEvaluation } from "@/components/dashboard/submission-evaluation";
import { assessEvaluation } from "@/lib/submission-evaluation";

export default function FeedbackForm({ submissionId }: { submissionId: number }) {
    return <VersionFeedbackForm key={submissionId} submissionId={submissionId} />;
}

function VersionFeedbackForm({ submissionId }: { submissionId: number }) {
    const router = useRouter();
    const [phase, setPhase] = useState<"editing" | "confirming" | "submitting" | "submitted" | "unknown">("editing");
    const [confirmation, setConfirmation] = useState<ReviewConfirmation | null>(null);
    const [comments, setComments] = useState("");
    const [decision, setDecision] = useState("Revision Required");
    const [message, setMessage] = useState("");
    const [failed, setFailed] = useState(false);
    const [editorError, setEditorError] = useState("");
    const revisions = useRevisionDraft();
    const revisionItems = revisions?.items;
    const setRevisionLocked = revisions?.setLocked;
    const draft = useReviewDraft();
    const draftStatus = useReviewDraftStatus();
    const evaluation = useSubmissionEvaluation(submissionId);
    const submitting = useRef(false);
    const active = useRef(false);
    const generation = useRef(0);
    const confirmed = useRef<ReviewConfirmation | null>(null);
    const submitButton = useRef<HTMLButtonElement>(null);
    const backButton = useRef<HTMLButtonElement>(null);
    const sendingStatus = useRef<HTMLParagraphElement>(null);
    const focusSubmit = useRef(false);
    const isSubmitting = phase === "submitting";
    const locked = isSubmitting || phase === "submitted" || phase === "unknown";
    const dirty = comments !== "" || decision !== "Revision Required" || !!revisionItems?.length || !!evaluation.assessments.length;
    const { register } = useOfficialFeedbackDraft();
    const imported = useRef(new Set<number>());
    useEffect(() => { setRevisionLocked?.(phase !== "editing"); }, [setRevisionLocked, phase]);

    useEffect(() => {
        register(phase === "editing" && !editorError ? source => {
            if (source.submissionId !== submissionId) return { success: false, message: "This recommendation belongs to another submission. Your draft has not changed." };
            if (imported.current.has(source.assignmentId)) return { success: false, message: "This recommendation has already been added to this draft." };
            const result = appendRecommendation(comments, source);
            if (!result.success) return result;
            imported.current.add(source.assignmentId);
            setComments(result.value);draft?.setDirty(true);
            return { success: true, message: "Recommendation appended to your editable draft. No feedback has been saved." };
        } : null);
        return () => register(null);
    },[register,phase,editorError,submissionId,comments,draft]);

    useEffect(() => {
        draft?.setDirty(dirty);
    }, [draft, dirty]);
    useEffect(() => { draft?.setPending(isSubmitting || evaluation.busy); }, [draft, isSubmitting, evaluation.busy]);

    useEffect(() => {
        active.current = true;
        const invalidate = () => { generation.current++; };
        const unregister = draft?.registerConfirmationCancel(() => {
            if (!confirmed.current) return;
            invalidate();
            confirmed.current = null; setConfirmation(null);
            setPhase("editing"); setMessage("Confirmation closed. Your feedback has not been submitted.");
        });
        return () => {
            if (confirmed.current) { setPhase("editing"); setMessage("Confirmation closed. Your feedback has not been submitted."); }
            else if (submitting.current) { setPhase("unknown"); setMessage("The previous request may have been sent. Reload this submission to check its status."); }
            active.current = false; invalidate();
            confirmed.current = null; setConfirmation(null);
            submitting.current = false;
            unregister?.(); draft?.setDirty(false); draft?.setPending(false);
        };
    }, [draft, submissionId]);

    useEffect(() => {
        if (phase === "confirming") backButton.current?.focus();
        if (phase === "submitting") sendingStatus.current?.focus();
        if (phase === "editing" && focusSubmit.current) { focusSubmit.current = false; submitButton.current?.focus(); }
    }, [phase]);

    function closeConfirmation(focus = true) {
        if (!confirmed.current) return;
        generation.current++;
        confirmed.current = null; setConfirmation(null);
        setPhase("editing"); setMessage("Confirmation closed. Your feedback has not been submitted.");
        focusSubmit.current = focus;
    }

    function changeDraft(nextComments: string, nextDecision: string) {
        closeConfirmation(false);
        setComments(nextComments);
        setDecision(nextDecision);
        draft?.setDirty(nextComments !== "" || nextDecision !== "Revision Required" || !!revisionItems?.length || !!evaluation.assessments.length);
    }

    function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (phase !== "editing" || submitting.current || confirmed.current || !event.currentTarget.reportValidity()) return;
        if (evaluation.busy || evaluation.error || !evaluation.assignment) { setFailed(true); setMessage("Load the current evaluation assignment before confirming."); return; }
        try { assessEvaluation(evaluation.assignment, evaluation.draft); }
        catch (error) { setFailed(true); setMessage(error instanceof Error ? error.message : "Complete the evaluation."); return; }
        const validation = editorError || validateFeedback(comments);
        if (validation) { setFailed(true); setMessage(validation); return; }
        if (decision === "Revision Required" && !revisionDraftsSchema.safeParse(revisionItems ?? []).success) {
            setFailed(true); setMessage("Check each correction in Revisions. Correction text is required (up to 2,000 characters); page or section is optional (up to 120). Maximum 30 items."); return;
        }
        const payload = createReviewConfirmation({ submissionId, comments, decision, revisionItems: revisionItems ?? [], evaluation: { assignment: evaluation.assignment, draft: evaluation.draft } });
        generation.current++;
        confirmed.current = payload;
        setConfirmation(payload); setPhase("confirming");
        setMessage("");
        setFailed(false);
    }

    function confirmAndSubmit() {
        const payload = confirmed.current;
        if (!active.current || phase !== "confirming" || submitting.current || !payload) return;
        if (!evaluation.assignment || !matchesReviewConfirmation(payload, { submissionId, comments, decision, revisionItems: revisionItems ?? [], evaluation: { assignment: evaluation.assignment, draft: evaluation.draft } })) { closeConfirmation(); return; }
        submitting.current = true;
        confirmed.current = null; setConfirmation(null);
        const attempt = ++generation.current;
        void send(payload, attempt);
    }

    async function send(payload: ReviewConfirmation, attempt: number) {
        draft?.setPending(true);
        setPhase("submitting");
        const current = () => active.current && attempt === generation.current;
        try {
            const formData = new FormData();
            formData.set("submissionId", String(payload.submissionId));
            formData.set("comments", payload.comments);
            formData.set("decision", payload.decision);
            formData.set("revisionItems", JSON.stringify(payload.decision === "Revision Required" ? payload.revisionItems ?? [] : []));
            if (payload.evaluation) formData.set("evaluation", JSON.stringify(payload.evaluation.draft));
            const result = await createAdviserFeedbackAction(formData);
            if (!current()) return;
            setMessage(result.message);
            setFailed(!result.success);
            if (result.success) {
                evaluation.setAssessments([]);
                revisions?.setItems([]);
                setPhase("submitted"); changeDraft("", "Revision Required");
                try { router.refresh(); } catch { setMessage("Feedback was saved. Reload this submission to view the recorded decision."); }
            }
            else { focusSubmit.current = true; setPhase(result.kind === "uncertain" ? "unknown" : "editing"); }
        } catch {
            if (!current()) return;
            focusSubmit.current = true; setPhase("unknown");
            setFailed(true);
            setMessage("The decision could not be confirmed. Your draft is retained. Reload this version to check its recorded decision before another attempt.");
        } finally {
            if (current()) { submitting.current = false; draft?.setPending(false); }
        }
    }

    return (
        <form onSubmit={handleSubmit} className={`dashboard-form ${styles.reviewForm}`} aria-busy={isSubmitting} aria-describedby="feedback-instructions feedback-message">
            <div id="feedback-instructions"><strong>Official feedback</strong> <ContextHelp label="About official feedback">Comments and a decision are required. Draft corrections are managed in Revisions and publish only with Revision Required.</ContextHelp></div>
            <p className={styles.draftIndicator} hidden={!draftStatus.dirty} aria-describedby="feedback-draft-guard-help">Unsaved changes</p>
            <span id="feedback-draft-guard-help" className={styles.srOnly}>Page links, logout and the version selector ask before discarding feedback and rubric ratings. Browser Back and other programmatic navigation may discard this draft. Feedback and ratings are not automatically saved.</span>
            <span className={styles.srOnly} role="status" aria-live="polite" aria-atomic="true">{draftStatus.dirty ? "Unsaved feedback. Leaving this review may discard your changes." : ""}</span>
            {draftStatus.dirty && <UnsavedFeedbackToast key={draftStatus.session} />}
            <FeedbackEditor value={comments} onChange={value => changeDraft(value, decision)} disabled={locked} onError={message => { setEditorError(message); if (message) closeConfirmation(false); }} />
            <SubmissionEvaluation evaluation={evaluation} disabled={locked} hidden={phase !== "editing"} onChange={() => closeConfirmation(false)} />
            <div className={styles.reviewDecision}>
                <label htmlFor="decision">Review Decision</label>
                <select id="decision" name="decision" value={decision} onChange={event => changeDraft(comments, event.target.value)}
                    required disabled={locked} aria-describedby="decision-help">
                    <option value="Revision Required">Revision Required</option>
                    <option value="Approved">Approved</option>
                </select>
                <p id="decision-help" className="form-help">Revision Required allows a revised submission. Approved records your approval of this version.</p>
                {!!revisionItems?.length && <p className="form-help">{decision === "Approved" ? "Draft corrections will not be published with Approved." : `${revisionItems.length} draft corrections will be finalized with this decision.`}</p>}
            </div>
            {phase === "confirming" && confirmation && <section className={styles.confirmation} aria-labelledby="review-confirmation-heading">
                <h3 id="review-confirmation-heading">Confirm decision: {confirmation.decision}</h3>
                <p role="status">Submission {confirmation.submissionId}. Review your feedback before submitting.</p>
                <h4>Feedback to submit</h4>
                <FeedbackContent value={confirmation.comments} />
                {confirmation.evaluation && <EvaluationConfirmation {...confirmation.evaluation} />}
                {confirmation.decision === "Revision Required" && !!confirmation.revisionItems?.length && <><h4>Corrections to finalize</h4><ol>{confirmation.revisionItems.map((item, i) => <li key={i}>{item.correction}{item.reference && ` (${item.reference})`}</li>)}</ol></>}
                <div className={styles.confirmationActions}>
                    <button ref={backButton} type="button" className={`${styles.neutral} ${styles.secondaryButton}`} onClick={() => closeConfirmation()}>Back to Edit</button>
                    <button type="button" className={styles.primaryButton} onClick={confirmAndSubmit}><NavigationIcon name="send" size={16} />Confirm &amp; Submit</button>
                </div>
            </section>}
            {isSubmitting && <p ref={sendingStatus} tabIndex={-1} role="status">Submitting feedback. The request has been sent and can no longer be canceled.</p>}
            <p id="feedback-message" aria-live="polite" aria-atomic="true" className={message ? (failed ? "form-message" : "research-notice") : undefined}>{message}</p>
            {phase === "unknown" && <p role="alert">Further decisions are paused. Copy any draft you need before reloading. <button type="button" className={styles.secondaryButton} onClick={() => window.location.reload()}>Reload to check recorded decision</button></p>}
            {phase !== "confirming" && <button ref={submitButton} className={styles.primaryButton} type="submit" disabled={phase !== "editing" || evaluation.busy || !!evaluation.error}>{isSubmitting ? "Submitting Feedback…" : phase === "submitted" ? "Feedback submitted" : phase === "unknown" ? "Review outcome unknown" : "Review & Confirm Decision"}</button>}
        </form>
    );
}
