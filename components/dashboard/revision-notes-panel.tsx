"use client";
import { useEffect, useRef, useState } from "react";
import { readWorkspaceRevisionReferencesAction } from "@/lib/actions/collaborative-workspace.action";
import type { NoteData, WorkspaceResult } from "@/lib/workspace/contract";
import { NoteDialog } from "./student-research-notes";
import NavigationIcon from "./navigation-icon";
import { matchesRevisionNoteFilter, revisionNoteContext, type RevisionNoteFilter } from "@/lib/revision-editor-view";
import styles from "./revision-editor.module.css";

type References = { submissionId: number | null; version: string | null; corrections: { id: number; correction: string; position: number }[]; notes: NoteData[] };
export default function RevisionNotesPanel({ paperId, submissionId, itemId, canInsert, onInsert, onBusyChange }: {
    paperId: number; submissionId: number; itemId: number; canInsert: boolean;
    onInsert: (text: string) => void; onBusyChange: (busy: boolean) => void;
}) {
    const [data, setData] = useState<References | null>(null), [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true), [creating, setCreating] = useState(false);
    const [pending, setPending] = useState(false), [unconfirmed, setUnconfirmed] = useState(false);
    const [reload, setReload] = useState(0), [excerpt, setExcerpt] = useState<{ noteId: number; text: string } | null>(null);
    const [noteFilter, setNoteFilter] = useState<RevisionNoteFilter>("all");
    const lock = useRef(false);
    useEffect(() => { onBusyChange(creating || pending || unconfirmed); return () => onBusyChange(false); }, [creating, pending, unconfirmed, onBusyChange]);
    useEffect(() => {
        let active = true;
        readWorkspaceRevisionReferencesAction({ paperId, expectedSubmissionId: submissionId, itemId }).then(result => {
            if (!active) return;
            if (result.success) { setData(result.data); setMessage(""); }
            else { setData(null); setMessage(result.message); }
            setLoading(false);
        }).catch(() => { if (active) { setData(null); setMessage("Notes could not be loaded. Try checking again."); setLoading(false); } });
        return () => { active = false; };
    }, [paperId, submissionId, itemId, reload]);
    // Render no stale references while a different correction's request is in flight.
    const [context, setContext] = useState(itemId);
    if (context !== itemId) { setContext(itemId); setData(null); setLoading(true); setExcerpt(null); }
    async function invoke(operation: () => Promise<WorkspaceResult<NoteData>>): Promise<WorkspaceResult<NoteData>> {
        if (lock.current || unconfirmed) return { success: false, kind: "infrastructure", message: "Check Notes before another change." };
        lock.current = true; setPending(true);
        try {
            const result = await operation();
            if (result.kind === "infrastructure" || result.success && result.refreshRequired) setUnconfirmed(true);
            return result;
        } catch {
            setUnconfirmed(true);
            return { success: false, kind: "infrastructure", message: "The Note save could not be confirmed. Check Notes before retrying." };
        } finally { lock.current = false; setPending(false); }
    }
    return <details className={styles.notesPanel}>
        <summary><NavigationIcon name="book" size={20} /> Research Notes</summary>
        <div className={styles.notesBody}>
            <p className="form-help">Internal group Notes support your response; they are not official feedback.</p>
            <div className={styles.toolbar}>
                <button type="button" className={styles.iconButton} aria-label="New related Note" title="New related Note" disabled={creating || pending || unconfirmed || !data} onClick={() => setCreating(true)}><NavigationIcon name="plus" /></button>
                <button type="button" className={styles.iconButton} aria-label="Check latest Notes" title="Check latest Notes" disabled={pending || creating || loading}
                    onClick={() => { setLoading(true); setUnconfirmed(false); setData(null); setExcerpt(null); setReload(x => x + 1); }}><NavigationIcon name="refresh" /></button>
            </div>
            <label>Show reference Notes
                <select value={noteFilter} onChange={event => { setNoteFilter(event.target.value as RevisionNoteFilter); setExcerpt(null); }}>
                    <option value="all">All Notes · Relevant first</option><option value="revision">Revision notes</option><option value="ordinary">Research notes (unmarked)</option>
                </select>
            </label>
            <p role="status">{loading ? "Loading Notes…" : message}</p>
            {unconfirmed && <p role="alert">The Note save could not be confirmed. Close the form, then check latest Notes and verify before retrying.</p>}
            {creating && data && <NoteDialog modal={{ kind: "create" }} paperId={paperId} tasks={[]} embedded busy={pending} unconfirmed={unconfirmed} invoke={invoke}
                revision={{ expectedSubmissionId: submissionId, version: data.version ?? "Current", itemId, corrections: data.corrections }}
                onClose={() => setCreating(false)} onSuccess={() => { setCreating(false); setLoading(true); setReload(x => x + 1); }} />}
            {!loading && data && !data.notes.length && <p>No project Notes yet. Create one for this correction.</p>}
            {!loading && data && data.notes.length > 0 && !data.notes.some(note => matchesRevisionNoteFilter(note, noteFilter)) && <p>No Notes match this filter.</p>}
            {data?.notes.filter(note => matchesRevisionNoteFilter(note, noteFilter)).map(note => <details className={styles.note} key={note.id} data-revision-note={note.revisionSubmissionId !== null}>
                <summary>{note.title}<small>{note.revisionSubmissionId !== null && <NavigationIcon name="bookmark-check" size={16} />} {revisionNoteContext(note, submissionId, itemId)}</small></summary>
                <label htmlFor={`revision-note-${note.id}`}>Select text for an excerpt</label>
                <textarea id={`revision-note-${note.id}`} name="noteReference" readOnly rows={4} value={note.content}
                    onSelect={e => { const el = e.currentTarget; setExcerpt({ noteId: note.id, text: el.value.slice(el.selectionStart, el.selectionEnd) }); }} />
                {canInsert && excerpt?.noteId === note.id && excerpt.text.trim() && <div className={styles.excerpt} role="status"><small>Selected excerpt</small><blockquote>{excerpt.text}</blockquote></div>}
                {canInsert && <div className={styles.toolbar}>
                    <button type="button" disabled={pending || creating} onClick={() => onInsert(note.content)}>Insert full Note</button>
                    <button type="button" disabled={pending || creating || excerpt?.noteId !== note.id || !excerpt.text.trim()} onClick={() => onInsert(excerpt!.text)}>Insert excerpt</button>
                </div>}
            </details>)}
        </div>
    </details>;
}
