"use client";
import { useId, useRef, useState } from "react";
import { readRevisionsAction } from "@/lib/actions/revision.action";
import { getWorkspaceNoteAction, markWorkspaceNoteRevisionAction, readWorkspaceRevisionReferencesAction } from "@/lib/actions/collaborative-workspace.action";
import type { NoteData } from "@/lib/workspace/contract";
import NavigationIcon from "./navigation-icon";
import styles from "./revision-editor.module.css";

export default function RevisionNoteBookmark({ paperId, note, disabled, onChange, compact = false }: {
    paperId: number; note: NoteData; disabled: boolean; onChange: (note: NoteData) => void; compact?: boolean;
}) {
    const [round, setRound] = useState<{ submissionId: number; version: string; items: { id: number; position: number; correction: string }[] } | null>(null), [itemId, setItemId] = useState("");
    const [pending, setPending] = useState(false), [message, setMessage] = useState("");
    const [unknown, setUnknown] = useState(false);
    const lock = useRef(false), id = useId();
    const marked = note.revisionSubmissionId !== null;
    async function toggle() {
        if (lock.current || disabled || unknown) return;
        lock.current = true; setPending(true); setMessage("");
        try {
            if (marked) {
                const result = await markWorkspaceNoteRevisionAction({ paperId, noteId: note.id, expectedVersion: note.version, revision: null });
                setMessage(result.message);
                if (result.success) onChange(result.data);
                else if (result.kind === "infrastructure" || result.kind === "conflict") setUnknown(true);
            } else {
                const result = await readRevisionsAction({ paperId });
                const sourceId = result.success && result.data?.gate.eligible ? result.data.gate.sourceSubmissionId : null;
                if (sourceId) {
                    const refs = await readWorkspaceRevisionReferencesAction({ paperId, expectedSubmissionId: sourceId, itemId: null });
                    if (refs.success) { setRound({ submissionId: sourceId, version: refs.data.version ?? "Current", items: refs.data.corrections }); setItemId(""); }
                    else setMessage(refs.message);
                } else setMessage("No current pending reviewed version is available for marking.");
            }
        } catch { setUnknown(true); setMessage("The result could not be confirmed. Reload Notes before another change."); }
        finally { lock.current = false; setPending(false); }
    }
    async function checkLatest() {
        if (lock.current) return;
        lock.current = true; setPending(true);
        try {
            const result = await getWorkspaceNoteAction({ paperId, noteId: note.id });
            if (result.success) { onChange(result.data); setUnknown(false); setRound(null); setMessage("Latest Note checked. Review its bookmark before another change."); }
            else setMessage(result.message);
        } catch { setMessage("The latest Note could not be checked. Try checking again."); }
        finally { lock.current = false; setPending(false); }
    }
    async function mark() {
        if (!round || lock.current || unknown) return;
        lock.current = true; setPending(true);
        try {
            const result = await markWorkspaceNoteRevisionAction({ paperId, noteId: note.id, expectedVersion: note.version,
                revision: { expectedSubmissionId: round.submissionId, itemId: itemId ? Number(itemId) : null } });
            setMessage(result.message);
            if (result.success) { onChange(result.data); setRound(null); }
            else if (result.kind === "infrastructure" || result.kind === "conflict") setUnknown(true);
        } catch { setUnknown(true); setMessage("The result could not be confirmed. Reload Notes before another change."); }
        finally { lock.current = false; setPending(false); }
    }
    return <div className={styles.bookmark} data-research-pending={pending}>
        <button type="button" className={styles.iconButton} aria-label={marked ? "Unmark revision Note" : "Mark as revision Note"}
            title={marked ? "Unmark revision Note" : "Mark as revision Note"} aria-pressed={marked} disabled={disabled || pending || unknown} onClick={() => void toggle()}>
            <NavigationIcon name={marked ? "bookmark-check" : "bookmark"} />
        </button>
        {!compact && <small>{marked ? "Revision note bookmarked" : "Bookmark for revision"}</small>}
        {round && <div className={styles.association}>
            <p>Reviewed version: <strong>{round.version}</strong> · Read-only</p>
            <label htmlFor={id}>Correction (optional)</label><select id={id} name="revisionItemId" value={itemId} disabled={pending || unknown} onChange={e => setItemId(e.target.value)}>
                <option value="">General revision Note</option>{round.items.map(item => <option key={item.id} value={item.id}>{item.position + 1}. {item.correction}</option>)}
            </select>
            <button type="button" disabled={pending || unknown} onClick={() => void mark()}>Mark Note</button>
            <button type="button" disabled={pending} onClick={() => setRound(null)}>Cancel</button>
        </div>}
        <p role="status">{message}{unknown && " Reload Notes and verify before retrying."}</p>
        {unknown && <button type="button" disabled={pending} onClick={() => void checkLatest()}>Check latest Note</button>}
    </div>;
}
