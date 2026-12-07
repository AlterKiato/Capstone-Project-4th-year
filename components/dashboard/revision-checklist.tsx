"use client";
import { useEffect, useRef, useState } from "react";
import { readRevisionsAction, respondToRevisionAction } from "@/lib/actions/revision.action";
import { revisionCounts, type RevisionChecklist as Checklist } from "@/lib/revisions";
import { revisionPrecondition, type RevisionPrecondition } from "@/lib/revision-workflow";
import ContextHelp from "./context-help";
import ReloadControl from "./reload-control";
import RevisionEditor from "./revision-editor";
import { PanelSkeleton } from "./dashboard-skeleton";
import styles from "./revisions.module.css";

export type RevisionDraft = { value: string; expectedRevision: number; kind?: "stale" | "closed" | "unavailable" | "uncertain" | "validation" };
type Props = { paperId: number; submissionId?: number; submissionRequest?: number; frozenOnly?: boolean;
    onSubmissionReady?: (expected: RevisionPrecondition) => void; onSubmissionBlocked?: () => void };

export default function RevisionChecklist({ paperId, submissionId, submissionRequest = 0, frozenOnly = false, onSubmissionReady, onSubmissionBlocked }: Props) {
    const [data, setData] = useState<Checklist | null>(null), [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [drafts, setDrafts] = useState<Record<number, RevisionDraft>>({});
    const [pending, setPending] = useState(false), [confirmSubmission, setConfirmSubmission] = useState(false);
    const [notesBusy, setNotesBusy] = useState(false);
    const draftRef = useRef(drafts), dataRef = useRef(data), lock = useRef(false);
    const callbacks = useRef({ onSubmissionReady, onSubmissionBlocked });
    useEffect(() => { callbacks.current = { onSubmissionReady, onSubmissionBlocked }; });
    useEffect(() => {
        const discard = () => { draftRef.current = {}; setDrafts({}); setConfirmSubmission(false); };
        document.addEventListener("thesishs:discard-research", discard);
        return () => document.removeEventListener("thesishs:discard-research", discard);
    }, []);
    function updateDrafts(value: Record<number, RevisionDraft>) { draftRef.current = value; setDrafts(value); }
    function received(value: Checklist) { dataRef.current = value; setData(value); }
    function proceed(value: Checklist) {
        if (!value.gate.eligible || !value.gate.complete) {
            setMessage("Save an official group response for every applicable correction before submitting.");
            callbacks.current.onSubmissionBlocked?.(); return;
        }
        setConfirmSubmission(false); callbacks.current.onSubmissionReady?.(revisionPrecondition(value.gate));
    }
    useEffect(() => {
        if (!submissionRequest && dataRef.current) return;
        let active = true;
        readRevisionsAction({ paperId, ...(submissionId === undefined ? {} : { submissionId }) }).then(result => {
            if (!active) return;
            if (submissionRequest && notesBusy) {
                setMessage("Finish or close the related Note form before PDF submission."); callbacks.current.onSubmissionBlocked?.(); return;
            }
            if (result.success && result.data) {
                dataRef.current = result.data; setData(result.data); setMessage("");
                if (submissionRequest) {
                    if (Object.keys(draftRef.current).length) { setConfirmSubmission(true); callbacks.current.onSubmissionBlocked?.(); }
                    else if (result.data.gate.eligible && result.data.gate.complete) callbacks.current.onSubmissionReady?.(revisionPrecondition(result.data.gate));
                    else { setMessage("Save an official group response for every applicable correction before submitting."); callbacks.current.onSubmissionBlocked?.(); }
                }
            } else { setMessage(result.message); if (submissionRequest) callbacks.current.onSubmissionBlocked?.(); }
            setLoading(false);
        }).catch(() => { if (active) { setMessage("Revisions could not be loaded. Check the latest saved responses before continuing."); setLoading(false); if (submissionRequest) callbacks.current.onSubmissionBlocked?.(); } });
        return () => { active = false; };
    }, [paperId, submissionId, submissionRequest, notesBusy]);
    async function save(itemId: number): Promise<boolean> {
        const draft = draftRef.current[itemId];
        if (!draft || lock.current || draft.kind && draft.kind !== "validation") return false;
        lock.current = true; setPending(true);
        try {
            const result = await respondToRevisionAction({ paperId, itemId, expectedRevision: draft.expectedRevision, actionTaken: draft.value });
            setMessage(result.message);
            if (result.success && result.data) {
                received(result.data);
                const next = { ...draftRef.current }; delete next[itemId]; updateDrafts(next); return true;
            }
            updateDrafts({ ...draftRef.current, [itemId]: { ...draft, kind: result.kind && result.kind !== "success" ? result.kind : "uncertain" } });
            return false;
        } catch {
            updateDrafts({ ...draftRef.current, [itemId]: { ...draft, kind: "uncertain" } });
            setMessage("The save could not be confirmed. Check the latest saved response before retrying."); return false;
        } finally { lock.current = false; setPending(false); }
    }
    async function checkLatest() {
        if (lock.current || notesBusy) return;
        lock.current = true; setPending(true);
        try {
            const result = await readRevisionsAction({ paperId, ...(submissionId === undefined ? {} : { submissionId }) });
            if (!result.success || !result.data) { setMessage(result.message); return; }
            received(result.data);
            const next = { ...draftRef.current };
            for (const [key, draft] of Object.entries(next)) {
                const item = result.data.cycles.flatMap(cycle => cycle.items).find(item => item.id === Number(key));
                const saved = item?.officialResponse;
                if (draft.kind === "uncertain" && saved?.actionTaken === draft.value.trim()) delete next[Number(key)];
                else if (draft.kind) next[Number(key)] = { ...draft, kind: saved?.frozenBySubmissionId ? "closed" : "stale" };
            }
            updateDrafts(next); setMessage("Latest saved responses loaded. Your remaining drafts are retained for comparison.");
        } catch { setMessage("The latest response could not be checked. Your draft is retained."); }
        finally { lock.current = false; setPending(false); }
    }
    async function saveAndContinue() {
        for (const key of Object.keys(draftRef.current)) if (!await save(Number(key))) return;
        if (dataRef.current) proceed(dataRef.current);
    }
    const hasUnknown = Object.values(drafts).some(draft => draft.kind === "uncertain");
    return <section id="revision-checklist" className={`${styles.checklist} ${data && !data.canManage ? styles.studentChecklist : ""}`}
        aria-labelledby="revision-checklist-heading" aria-busy={loading || pending} data-research-dirty={Object.keys(drafts).length > 0} data-research-pending={pending}
        >
        <div className={styles.heading}><h3 id="revision-checklist-heading">Revision Checklist</h3>
            <ContextHelp label="About official revision responses">One official group response is saved per correction. Current PDF submitters may edit it. Saved means recorded, never Approved. Submitting the next manuscript freezes these responses.</ContextHelp>
            <ReloadControl label="Check latest revision responses" loading={loading || pending || notesBusy} onClick={() => void checkLatest()} /></div>
        <p role="status">{message}</p>
        {confirmSubmission && <div className={`${styles.submissionPrompt} research-notice`}><p>Resolve unsaved responses before PDF submission.</p>
            <button type="button" disabled={pending || hasUnknown} onClick={() => void saveAndContinue()}>Save responses and continue</button>{" "}
            <button type="button" disabled={pending || hasUnknown} onClick={() => {
                if (window.confirm("Discard all unsaved official-response changes and use the saved responses?")) {
                    updateDrafts({}); if (dataRef.current) proceed(dataRef.current);
                }
            }}>Discard changes and continue</button>{" "}
            <button type="button" disabled={pending} onClick={() => setConfirmSubmission(false)}>Stay in revisions</button>
            {hasUnknown && <p>Check the latest saved responses to resolve the unknown save outcome first.</p>}
        </div>}
        {data?.canManage && data.frozenResponses.length > 0 && <div><h4>Responses submitted with this manuscript</h4>
            {data.frozenResponses.map(row => <article key={row.response.id}><p><strong>{row.version}: {row.correction}</strong></p>
                {row.reference && <p>{row.reference}</p>}<p className={styles.text}>{row.response.actionTaken}</p>
                <p className="form-help">Created by {row.response.creatorName} · Last edited by {row.response.editorName} · Frozen</p></article>)}
        </div>}
        {loading && !data ? <PanelSkeleton label="Loading revisions…" rows={3} /> : !data ? <p role="alert">Revisions are unavailable. Check the latest responses before continuing.</p>
            : frozenOnly ? !data.frozenResponses.length && <p>No official revision responses were frozen with this manuscript.</p>
            : !data.cycles.length ? <p>No finalized revision items for this {submissionId ? "version" : "project"}.</p>
            : !data.canManage ? <RevisionEditor paperId={paperId} data={data} drafts={drafts} pending={pending}
                onNoteBusyChange={setNotesBusy}
                onSave={itemId => { void save(itemId); }}
                onChange={(itemId, value) => {
                    const saved = dataRef.current?.cycles.flatMap(c => c.items).find(item => item.id === itemId)?.officialResponse;
                    const next = { ...draftRef.current };
                    if (value === (saved?.actionTaken ?? "")) delete next[itemId];
                    else next[itemId] = { value, expectedRevision: next[itemId]?.expectedRevision ?? saved?.revision ?? 0 };
                    updateDrafts(next);
                }}
                onKeepDraft={itemId => {
                    const saved = dataRef.current?.cycles.flatMap(c => c.items).find(item => item.id === itemId)?.officialResponse;
                    const draft = draftRef.current[itemId];
                    if (draft) updateDrafts({ ...draftRef.current, [itemId]: { value: draft.value, expectedRevision: saved?.revision ?? 0 } });
                }}
                onUseSaved={itemId => { const next = { ...draftRef.current }; delete next[itemId]; updateDrafts(next); }} />
            : data.cycles.map((cycle, index) => {
                const counts = revisionCounts(cycle);
                return <details key={cycle.feedbackId} open={index === 0} className={styles.cycle}>
                    <summary>{cycle.version} · {cycle.items.length} corrections · {counts.addressed} Answered · {counts.pending} Unanswered</summary>
                    {!cycle.editable && <p className="form-help">Read-only · Editing requires current PDF submission authority and the active revision round.</p>}
                    <ol className={styles.items}>{cycle.items.map(item => {
                        const saved = item.officialResponse, draft = drafts[item.id], value = draft?.value ?? saved?.actionTaken ?? "";
                        return <li key={item.id} className={styles.item}><div className={styles.correction}><p className={styles.text}><strong>{item.position + 1}. {item.correction}</strong></p>
                            {item.reference && <p className={styles.reference}>Reference: {item.reference}</p>}</div>
                            {cycle.editable && !saved?.frozenBySubmissionId ? <div className={styles.response}>
                                <label htmlFor={`action-taken-${item.id}`}>Official group response · Action Taken</label>
                                <textarea id={`action-taken-${item.id}`} name="actionTaken" maxLength={2000} rows={3} value={value} disabled={pending || Boolean(draft?.kind && draft.kind !== "validation")}
                                    onChange={event => {
                                        const next = { ...draftRef.current };
                                        if (event.target.value === (saved?.actionTaken ?? "")) delete next[item.id];
                                        else next[item.id] = { value: event.target.value, expectedRevision: draft?.expectedRevision ?? saved?.revision ?? 0 };
                                        updateDrafts(next);
                                    }} />
                                <div className={styles.responseFooter}><span>{draft ? "Unsaved response" : saved?.actionTaken ? "Response saved" : "Unanswered"}</span>
                                    <button type="button" disabled={pending || !draft || Boolean(draft.kind && draft.kind !== "validation")} onClick={() => void save(item.id)}>Save response</button></div>
                                {draft?.kind && <div role="alert"><p>{draft.kind === "uncertain" ? "Save outcome unknown. Check the latest saved response before continuing." : "This draft needs review against the current saved response."}</p>
                                    <p className={styles.text}>Latest saved response: {saved?.actionTaken || "No response"}</p>
                                    {draft.kind === "stale" && <button type="button" disabled={pending} onClick={() => updateDrafts({ ...draftRef.current, [item.id]: { value: draft.value, expectedRevision: saved?.revision ?? 0 } })}>Keep my draft for editing</button>}{" "}
                                    {draft.kind !== "uncertain" && <button type="button" disabled={pending} onClick={() => { const next = { ...draftRef.current }; delete next[item.id]; updateDrafts(next); }}>Use saved response</button>}
                                </div>}
                            </div> : <div className={styles.response}><p className={styles.responseLabel}>Official group response · Read-only</p><p className={styles.text}>{saved?.actionTaken || "No official group response saved."}</p></div>}
                            {saved && <p className={`${styles.attribution} form-help`}>Created by {saved.creatorName} · Last edited by {saved.editorName}{saved.frozenBySubmissionId ? " · Frozen" : ""}</p>}
                            {item.responses.length > 0 && <details><summary>Historical individual responses</summary>{item.responses.map(response => <div key={response.studentId}>
                                <p className="form-help">{response.studentName} · Historical · Read-only</p><p className={styles.text}>{response.actionTaken || "No action recorded."}</p>
                            </div>)}</details>}
                        </li>;
                    })}</ol>
                </details>;
            })}
    </section>;
}
