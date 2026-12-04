import "server-only";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";
import { latestRevisionSubmission, RevisionGateFailure, type RevisionRound } from "@/lib/revision-workflow";

type Database = PostgresJsDatabase<typeof schema>;
export type RevisionTransaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
const { submissions, feedbacks, revisionItems, revisionGroupResponses } = schema;

/** Caller holds paper advisory and current authority locks. Submission locks precede paper locks. */
export async function readRevisionRound(tx: RevisionTransaction, paperId: number): Promise<RevisionRound> {
    const history = await tx.select({ id: submissions.id, version: submissions.version, status: submissions.status })
        .from(submissions).where(eq(submissions.paperId, paperId)).orderBy(asc(submissions.id)).for("share");
    const latest = latestRevisionSubmission(history);
    const round: RevisionRound = { sourceSubmissionId: latest?.id ?? null, version: latest?.version ?? null,
        feedbackId: null, eligible: !latest || latest.status === "Revision Required", items: [], responses: [] };
    if (!latest || !round.eligible) return round;
    const decisions = await tx.select({ id: feedbacks.id, decision: feedbacks.decision }).from(feedbacks)
        .where(eq(feedbacks.submissionId, latest.id));
    // Official finalization writes one decision. Never pick an arbitrary legacy decision.
    if (decisions.length !== 1 || decisions[0].decision !== "Revision Required") throw new RevisionGateFailure("conflict");
    round.feedbackId = decisions[0].id;
    round.items = await tx.select({ id: revisionItems.id, correction: revisionItems.correction, reference: revisionItems.reference, position: revisionItems.position })
        .from(revisionItems).where(eq(revisionItems.feedbackId, round.feedbackId)).orderBy(asc(revisionItems.position));
    if (round.items.length) round.responses = await tx.select({ itemId: revisionGroupResponses.itemId, revision: revisionGroupResponses.revision,
        actionTaken: revisionGroupResponses.actionTaken, frozenBySubmissionId: revisionGroupResponses.frozenBySubmissionId }).from(revisionGroupResponses)
        .where(inArray(revisionGroupResponses.itemId, round.items.map(item => item.id))).orderBy(asc(revisionGroupResponses.itemId)).for("share");
    return round;
}

export async function freezeOfficialRevisionResponses(tx: RevisionTransaction, round: RevisionRound, submissionId: number) {
    if (!round.items.length) return;
    const frozen = await tx.update(revisionGroupResponses).set({ frozenBySubmissionId: submissionId })
        .where(and(inArray(revisionGroupResponses.itemId, round.items.map(item => item.id)), isNull(revisionGroupResponses.frozenBySubmissionId)))
        .returning({ id: revisionGroupResponses.id });
    if (frozen.length !== round.items.length) throw new RevisionGateFailure("conflict");
}
