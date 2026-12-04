import type { RevisionChecklist, RevisionCycle, RevisionItem } from "./revisions";

export type AdviserRevisionScope = "submitted" | "current" | "history";
export type AdviserRevisionRow = { cycle: RevisionCycle; item: RevisionItem };

/** Submitted means an actual frozen association, never the newest saved draft by inference. */
export function adviserRevisionRows(data: RevisionChecklist, submissionId: number, scope: AdviserRevisionScope): AdviserRevisionRow[] {
    if (!data.canManage) return [];
    return data.cycles.flatMap(cycle => {
        if (scope === "current" && cycle.submissionId !== submissionId) return [];
        return cycle.items.flatMap(item => {
            if (scope !== "submitted") return [{ cycle, item }];
            const officialResponse = item.officialResponse?.frozenBySubmissionId === submissionId ? item.officialResponse : null;
            const responses = item.responses.filter(response => response.frozenBySubmissionId === submissionId);
            return officialResponse || responses.length ? [{ cycle, item: { ...item, officialResponse, responses } }] : [];
        });
    });
}

export function filterAdviserRevisions(rows: AdviserRevisionRow[], query: string, filter: "all" | "answered" | "unanswered") {
    const search = query.trim().toLocaleLowerCase();
    return rows.filter(({ cycle, item }) => (filter === "all" || Boolean(item.officialResponse?.actionTaken.trim()) === (filter === "answered"))
        && [cycle.version, item.correction, item.reference, item.officialResponse?.actionTaken,
            ...item.responses.map(response => response.actionTaken)].join(" ").toLocaleLowerCase().includes(search));
}
