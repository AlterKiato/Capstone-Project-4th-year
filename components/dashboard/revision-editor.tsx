"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { RevisionChecklist } from "@/lib/revisions";
import { appendRevisionNote, filterCorrections, type CorrectionFilter } from "@/lib/revision-editor-view";
import type { RevisionDraft } from "./revision-checklist";
import RevisionNotesPanel from "./revision-notes-panel";
import NavigationIcon from "./navigation-icon";
import styles from "./revision-editor.module.css";

export default function RevisionEditor({ paperId, data, drafts, pending, onChange, onSave, onKeepDraft, onUseSaved, onNoteBusyChange }: {
    paperId: number; data: RevisionChecklist; drafts: Record<number, RevisionDraft>; pending: boolean;
    onChange: (itemId: number, value: string) => void; onSave: (itemId: number) => void;
    onKeepDraft: (itemId: number) => void; onUseSaved: (itemId: number) => void;
    onNoteBusyChange?: (busy: boolean) => void;
}) {
    const [selected, setSelected] = useState<number | null>(null), [query, setQuery] = useState("");
    const [filter, setFilter] = useState<CorrectionFilter>("all"), [navigatorOpen, setNavigatorOpen] = useState(true);
    const [notesBusy, setNotesBusy] = useState(false), [message, setMessage] = useState("");
    const heading = useRef<HTMLHeadingElement>(null), id = useId();
    useEffect(() => { onNoteBusyChange?.(notesBusy); return () => onNoteBusyChange?.(false); }, [notesBusy, onNoteBusyChange]);
    const rows = data.cycles.flatMap(cycle => cycle.items.map(item => ({ cycle, item })));
    const visible = filterCorrections(rows, query, filter);
    // An acknowledged save can change filter membership, never the selected editor context.
    const active = rows.find(row => row.item.id === selected) ?? rows[0];
    const index = active ? visible.findIndex(row => row.item.id === active.item.id) : -1;
    const item = active?.item, cycle = active?.cycle, draft = item ? drafts[item.id] : undefined;
    const saved = item?.officialResponse, value = draft?.value ?? saved?.actionTaken ?? "";
    const editable = Boolean(cycle?.editable && !saved?.frozenBySubmissionId);
    const blocked = pending || Boolean(draft?.kind && draft.kind !== "validation");
    function choose(itemId: number) {
        if (notesBusy) return;
        setSelected(itemId); setNavigatorOpen(false); setMessage("");
        requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
    }
    function insert(text: string) {
        if (!item || !editable || blocked) return;
        const next = appendRevisionNote(value, text);
        if (next === null) setMessage("This insertion would exceed 2,000 characters. Select a shorter excerpt. Your response is unchanged.");
        else { onChange(item.id, next); setMessage("Note text appended to your draft. Review it and save the response."); }
    }
    if (!active || !item || !cycle) return <p>No finalized corrections for this project or selected version.</p>;
    return <div className={styles.editorLayout}>
        <nav aria-label="Corrections" className={`${styles.navigator} ${navigatorOpen ? styles.navigatorOpen : ""}`}>
            <div className={styles.search}><NavigationIcon name="search" size={20} /><input aria-label="Search corrections" name="correctionSearch" type="search" autoComplete="off"
                placeholder="Search corrections…" value={query} disabled={notesBusy} onChange={e => setQuery(e.target.value)} /></div>
            <div className={styles.filters}><NavigationIcon name="filter" size={18} /><label className={styles.srOnly} htmlFor={`${id}-filter`}>Correction filter</label>
                <select id={`${id}-filter`} name="correctionFilter" value={filter} disabled={notesBusy} onChange={e => setFilter(e.target.value as CorrectionFilter)}>
                    <option value="all">All</option><option value="unanswered">Unanswered</option><option value="answered">Answered</option>
                </select><span className={styles.resultCount} aria-label={`${visible.length} matching corrections`}>{visible.length}</span>
            </div>
            <ol className={styles.correctionList}>{visible.map(row => <li key={row.item.id}>
                <button type="button" aria-current={row.item.id === item.id ? "true" : undefined} disabled={notesBusy} onClick={() => choose(row.item.id)}>
                    <span>{row.cycle.version} · {row.item.position + 1}. {row.item.correction}</span>
                    <small>{row.item.officialResponse?.actionTaken.trim() ? "Answered" : "Unanswered"}{drafts[row.item.id] ? " · Unsaved" : ""}</small>
                </button>
            </li>)}</ol>
            {!visible.length && <p>No matching corrections. Change the search or filter.</p>}
        </nav>
        <div className={styles.focused}>
            <div className={styles.toolbar}>
                <button type="button" className={`${styles.iconButton} ${styles.listToggle}`} aria-expanded={navigatorOpen} aria-label={navigatorOpen ? "Hide correction list" : "Show correction list"}
                    title={navigatorOpen ? "Hide correction list" : "Show correction list"} disabled={notesBusy} onClick={() => setNavigatorOpen(x => !x)}><NavigationIcon name="checklist" /></button>
                <span>{cycle.version} · Correction {item.position + 1}</span>
                <div className={styles.paging}>
                    <button type="button" className={styles.iconButton} aria-label="Previous correction" title="Previous correction" disabled={notesBusy || index <= 0} onClick={() => choose(visible[index - 1].item.id)}><NavigationIcon name="chevron-left" /></button>
                    <button type="button" className={styles.iconButton} aria-label="Next correction" title="Next correction" disabled={notesBusy || !visible.length || index >= visible.length - 1} onClick={() => choose(visible[index + 1].item.id)}><NavigationIcon name="chevron-right" /></button>
                </div>
            </div>
            <h4 ref={heading} tabIndex={-1} className={styles.correction}>{item.correction}</h4>
            {item.reference && <p className={styles.reference}>Reference: {item.reference}</p>}
            {index === -1 && <p className="form-help">Current correction is outside this filter. Choose a matching correction to switch.</p>}
            {!editable && <p className="form-help">Read-only · Editing requires PDF submission permission and the current revision round.</p>}
            <div className={styles.response}>
                <label htmlFor={`${id}-response`}>Official group response · Action Taken</label>
                {editable ? <textarea id={`${id}-response`} name="actionTaken" rows={7} maxLength={2000} value={value} disabled={blocked}
                    onChange={e => onChange(item.id, e.target.value)} aria-describedby={`${id}-count`} />
                    : <p className={`${styles.text} ${styles.readOnlyResponse}`}>{saved?.actionTaken || "No official group response saved."}</p>}
                <div className={styles.saveBar}>
                    <span id={`${id}-count`}>{draft ? "Unsaved" : saved?.actionTaken.trim() ? "Saved" : "Unanswered"} · {value.length}/2,000</span>
                    {editable && <button type="button" className={styles.iconButton} aria-label={pending ? "Saving response" : "Save response"} title={pending ? "Saving response" : "Save response"} aria-busy={pending} disabled={blocked || !draft} onClick={() => onSave(item.id)}><NavigationIcon name="save" /></button>}
                </div>
                {draft?.kind && <div role="alert"><p>{draft.kind === "uncertain" ? "Save outcome unknown. Check latest revision responses before continuing." : "Review this draft against the latest saved response."}</p>
                    <p className={styles.text}>Latest saved response: {saved?.actionTaken || "No response"}</p>
                    {draft.kind === "stale" && <button type="button" disabled={pending} onClick={() => onKeepDraft(item.id)}>Keep my draft for editing</button>}
                    {draft.kind !== "uncertain" && <button type="button" disabled={pending} onClick={() => onUseSaved(item.id)}>Use saved response</button>}
                </div>}
            </div>
            <p role="status">{message}</p>
            {saved && <p className="form-help">Created by {saved.creatorName} · Last edited by {saved.editorName}{saved.frozenBySubmissionId ? " · Frozen" : ""}</p>}
            {data.gate.eligible && data.gate.sourceSubmissionId === cycle.submissionId && <RevisionNotesPanel key={cycle.submissionId} paperId={paperId} submissionId={cycle.submissionId} itemId={item.id}
                canInsert={editable && !blocked} onInsert={insert} onBusyChange={setNotesBusy} />}
            {item.responses.length > 0 && <details className={styles.history}><summary>Historical individual responses</summary>{item.responses.map(response => <div key={response.studentId}>
                <p className="form-help">{response.studentName} · Historical · Read-only</p><p className={styles.text}>{response.actionTaken || "No action recorded."}</p>
            </div>)}</details>}
        </div>
    </div>;
}
