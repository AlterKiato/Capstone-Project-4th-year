"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { readRevisionsAction, respondToRevisionAction } from "@/lib/actions/revision.action";
import { revisionCounts, type RevisionChecklist as Checklist, type RevisionItem } from "@/lib/revisions";
import ContextHelp from "./context-help";
import ReloadControl from "./reload-control";
import { confirmResearchNavigation } from "@/lib/utils/research-navigation";
import styles from "./revisions.module.css";

function ResponseEditor({ item, paperId, editable, onSaved }: { item: RevisionItem; paperId: number; editable: boolean; onSaved: (data: Checklist) => void }) {
    const saved = item.responses[0];
    const [value, setValue] = useState(saved?.actionTaken ?? "");
    const [message, setMessage] = useState("");
    const [uncertain, setUncertain] = useState(false);
    const [pending, startTransition] = useTransition();
    const lock = useRef(false);
    return <form className={styles.response} aria-busy={pending} data-research-dirty={value !== (saved?.actionTaken ?? "")} data-research-pending={pending} onSubmit={event => {
        event.preventDefault(); if (lock.current || uncertain) return;
        lock.current = true;
        startTransition(async () => {
            try {
                const result = await respondToRevisionAction({ paperId, itemId: item.id, expectedRevision: saved?.revision ?? 0, actionTaken: value });
                setMessage(result.message);
                if (result.success && result.data) onSaved(result.data); else setUncertain(true);
            } catch { setUncertain(true); setMessage("The save could not be confirmed. Reload revisions before retrying."); }
            finally { lock.current = false; }
        });
    }}>
        {editable && !saved?.frozenBySubmissionId ? <><label htmlFor={`action-taken-${item.id}`}>Action Taken</label>
            <p id={`action-help-${item.id}`} className={styles.responseHelp}>Describe what you changed and where to find it.</p>
            <textarea id={`action-taken-${item.id}`} name="actionTaken" aria-describedby={`action-help-${item.id}`} value={value} maxLength={2000} rows={3} placeholder="Example: Clarified the research objectives on page 3." disabled={pending || uncertain} onChange={event => setValue(event.target.value)} />
            <div className={styles.responseFooter}><span>{value !== (saved?.actionTaken ?? "") ? "Unsaved changes" : saved?.actionTaken ? "Response saved" : "No response yet"}</span>
            <button disabled={pending || uncertain || value === (saved?.actionTaken ?? "")} type="submit">{pending ? "Saving…" : "Save response"}</button></div></> : <><p className={styles.responseLabel}>Recorded response · Read-only</p><p className={styles.text}>{saved?.actionTaken || "No action recorded."}</p></>}
        <p role="status">{message}</p>
    </form>;
}

export default function RevisionChecklist({ paperId, submissionId }: { paperId: number; submissionId?: number }) {
    // Parent keys isolate project changes. Effect also clears previous scope before an async read.
    const [data, setData] = useState<Checklist | null>(null);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [generation, setGeneration] = useState(0);
    useEffect(() => {
        let active = true;
        readRevisionsAction({ paperId, ...(submissionId === undefined ? {} : { submissionId }) }).then(result => {
            if (!active) return;
            setData(result.success ? result.data ?? null : null); setMessage(result.success ? "" : result.message); setLoading(false);
        }).catch(() => { if (active) { setData(null); setMessage("Revisions could not be loaded. Reload to try again."); setLoading(false); } });
        return () => { active = false; };
    }, [paperId, submissionId, generation]);
    function reload() { setData(null); setLoading(true); setGeneration(value => value + 1); }
    return <section id="revision-checklist" className={`${styles.checklist} ${data && !data.canManage ? styles.studentChecklist : ""}`} aria-labelledby="revision-checklist-heading" aria-busy={loading}>
        <div className={styles.heading}><h3 id="revision-checklist-heading">Revision Checklist</h3>
            <ContextHelp label="About Action Taken">Each group member records their own response. Addressed means a response was saved; it does not mean Approved. Responses become read-only when the next manuscript version is submitted.</ContextHelp>
            <ReloadControl label="Reload revisions" loading={loading} onClick={() => { if (confirmResearchNavigation()) reload(); }} /></div>
        {data && !data.canManage && data.cycles.length > 0 && <p className={styles.guidance}>Review each correction, update your manuscript, then save your response. Addressed means recorded, not adviser approval.</p>}
        {loading ? <p role="status">Loading revisions…</p> : message ? <p role="alert">{message}</p> : !data?.cycles.length ? <p>No finalized revision items for this {submissionId ? "version" : "project"}.</p> : data.cycles.map(cycle => {
            const counts = revisionCounts(cycle);
            return <details key={cycle.feedbackId} open={data.cycles[0] === cycle} className={styles.cycle}>
                <summary>{data.canManage ? `${cycle.version} · ${cycle.items.length} corrections` : <><span className={styles.cycleVersion}>{cycle.version}</span><span className={styles.cycleCounts}>{cycle.items.length} corrections · {counts.addressed} Addressed · {counts.pending} Pending</span></>}</summary>
                {!cycle.editable && <p className="form-help">Recorded cycle · Read-only</p>}
                <ol className={styles.items}>{cycle.items.map(item => <li key={item.id} className={styles.item}>
                    {data.canManage ? <><p className={styles.text}><strong>{item.position + 1}. {item.correction}</strong></p>
                        {item.reference && <p className="form-help">{item.reference}</p>}</> : <div className={styles.correction}>
                    <div className={styles.correctionHeading}><span className={styles.itemNumber} aria-label={`Correction ${item.position + 1}`}>{item.position + 1}</span>
                        <span className={`${styles.responseStatus} ${item.responses[0]?.actionTaken ? styles.addressed : ""}`}>{item.responses[0]?.actionTaken ? "Addressed" : "Pending"}</span></div>
                    <p className={styles.text}><strong>{item.correction}</strong></p>
                    {item.reference && <p className={styles.reference}><strong>Reference:</strong> {item.reference}</p>}
                    </div>}
                    {data.canManage ? (item.responses.length ? item.responses.map(response => <div key={response.studentId}>
                        <p className="form-help">{response.studentName} · {response.actionTaken ? "Addressed" : "Pending"}{response.frozenBySubmissionId ? " · Frozen" : ""}</p><p className={styles.text}>{response.actionTaken || "No action recorded."}</p>
                    </div>) : <p className="form-help">No Student responses yet.</p>) : <>
                        <ResponseEditor key={item.id} item={item} paperId={paperId} editable={cycle.editable} onSaved={setData} />
                    </>}
                </li>)}</ol>
            </details>;
        })}
    </section>;
}
