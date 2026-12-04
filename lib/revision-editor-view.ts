import type { RevisionCycle, RevisionItem } from "./revisions";

export type CorrectionFilter = "all" | "unanswered" | "answered";
export type EditorCorrection = { cycle: RevisionCycle; item: RevisionItem };

export type RevisionNoteFilter = "all" | "revision" | "ordinary";
type NoteAssociation = { revisionSubmissionId: number | null; revisionItemId: number | null };
export function matchesRevisionNoteFilter(note: NoteAssociation, filter: RevisionNoteFilter) {
    return filter === "all" || (note.revisionSubmissionId !== null) === (filter === "revision");
}
export function revisionNoteContext(note: NoteAssociation, submissionId: number, itemId: number) {
    if (note.revisionSubmissionId === null) return "Research note";
    if (note.revisionSubmissionId !== submissionId) return "Revision note · Another reviewed version";
    if (note.revisionItemId === null) return "Revision note · General for this version";
    return note.revisionItemId === itemId ? "Revision note · This correction" : "Revision note · Another correction";
}

export function filterCorrections(rows: EditorCorrection[], query: string, filter: CorrectionFilter) {
    const search = query.trim().toLocaleLowerCase();
    return rows.filter(({ cycle, item }) => {
        const answered = Boolean(item.officialResponse?.actionTaken.trim());
        return (filter === "all" || answered === (filter === "answered"))
            && `${cycle.version} ${item.position + 1} ${item.correction} ${item.reference}`.toLocaleLowerCase().includes(search);
    });
}

/** Append only: neither selection nor a long Note may replace or truncate a response. */
export function appendRevisionNote(response: string, note: string): string | null {
    if (!note.trim()) return response;
    const combined = response + (response ? "\n\n" : "") + note.trim();
    return combined.length <= 2000 ? combined : null;
}
