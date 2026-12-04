/** Shared, pure academic rules. Expected revisions are preconditions, never authority. */
export type RevisionPrecondition = {
    sourceSubmissionId: number | null;
    feedbackId: number | null;
    responses: { itemId: number; revision: number }[];
};
export type RevisionGate = RevisionPrecondition & { eligible: boolean; complete: boolean };
export type RevisionRound = {
    sourceSubmissionId: number | null; version: string | null; feedbackId: number | null;
    eligible: boolean; items: { id: number; correction: string; reference: string; position: number }[];
    responses: { itemId: number; revision: number; actionTaken: string; frozenBySubmissionId: number | null }[];
};
export class RevisionGateFailure extends Error {
    constructor(public readonly kind: "incomplete" | "conflict" | "closed") {
        super(kind === "incomplete" ? "Save an official group response for every correction before submitting."
            : kind === "conflict" ? "Revision responses changed. Review the current saved responses before submitting."
            : "This manuscript is not available for revised submission. Reload its current status.");
    }
}
export function latestRevisionSubmission<T extends { id: number; version: string; status: string }>(history: T[]) {
    return history.reduce<T | undefined>((latest, row) => /^v[1-9][0-9]*$/.test(row.version)
        && (!latest || Number(row.version.slice(1)) > Number(latest.version.slice(1))) ? row : latest, undefined);
}
export function revisionGate(round: RevisionRound): RevisionGate {
    return { sourceSubmissionId: round.sourceSubmissionId, feedbackId: round.feedbackId, eligible: round.eligible,
        complete: round.eligible && round.items.every(item => round.responses.some(response => response.itemId === item.id
            && response.actionTaken.trim().length > 0 && response.frozenBySubmissionId === null)),
        responses: round.items.map(item => ({ itemId: item.id, revision: round.responses.find(response => response.itemId === item.id)?.revision ?? 0 })) };
}
export function revisionPrecondition(gate: RevisionGate): RevisionPrecondition {
    return { sourceSubmissionId: gate.sourceSubmissionId, feedbackId: gate.feedbackId, responses: gate.responses.map(row => ({ ...row })) };
}
export function assertRevisionSubmission(round: RevisionRound, expected?: RevisionPrecondition): void {
    const gate = revisionGate(round);
    if (!gate.eligible) throw new RevisionGateFailure("closed");
    if (!gate.complete) throw new RevisionGateFailure("incomplete");
    // Old clients may bypass only a round without structured corrections.
    if (!expected && gate.responses.length) throw new RevisionGateFailure("conflict");
    if (expected && (expected.sourceSubmissionId !== gate.sourceSubmissionId || expected.feedbackId !== gate.feedbackId
        || expected.responses.length !== gate.responses.length || new Set(expected.responses.map(row => row.itemId)).size !== expected.responses.length
        || gate.responses.some(row => !expected.responses.some(other => row.itemId === other.itemId && row.revision === other.revision)))) {
        throw new RevisionGateFailure("conflict");
    }
}
export function noteRevisionAssociation(round: RevisionRound, expectedSubmissionId: number, itemId: number | null) {
    if (!round.eligible || !round.sourceSubmissionId || round.sourceSubmissionId !== expectedSubmissionId
        || itemId !== null && !round.items.some(item => item.id === itemId)) throw new RevisionGateFailure("conflict");
    return { revisionSubmissionId: round.sourceSubmissionId, revisionItemId: itemId };
}
