import "server-only";
import { count, eq, sql } from "drizzle-orm";
import * as schema from "@/db/schema";
import type { RevisionTransaction } from "./revision-round.repository";
import { createAcademicResultRepository } from "./academic-result.repository";
import { milestoneCompletionSql } from "./research-progress-predicate";
import type { ClearanceEvidence } from "@/lib/academic-clearance";
import type { AcademicResultsView } from "@/lib/academic-results";

/** Reusable within AC-A.3's transaction; caller owns current authority and project locks. No writes. */
export async function readAcademicClearanceEvidence(tx: RevisionTransaction, paperId: number, archived: boolean): Promise<ClearanceEvidence> {
    const { researchPapers: papers, submissions, feedbacks, revisionItems: items, revisionGroupResponses: responses, researchMilestones: milestones } = schema;
    const [paper] = await tx.select({ templateId: papers.milestoneTemplateId }).from(papers).where(eq(papers.id, paperId));
    if (!paper) throw new Error("Project unavailable");
    const history = await tx.select({ id: submissions.id, paperId: submissions.paperId, version: submissions.version, status: submissions.status })
        .from(submissions).where(eq(submissions.paperId, paperId));
    const decisions = await tx.select({ id: feedbacks.id, submissionId: feedbacks.submissionId, decision: feedbacks.decision })
        .from(feedbacks).innerJoin(submissions, eq(submissions.id, feedbacks.submissionId)).where(eq(submissions.paperId, paperId));
    const correctionRows = await tx.select({ id: items.id, feedbackId: items.feedbackId, sourceSubmissionId: submissions.id,
        actionTaken: responses.actionTaken, revision: responses.revision, frozenBySubmissionId: responses.frozenBySubmissionId })
        .from(items).innerJoin(feedbacks, eq(feedbacks.id, items.feedbackId)).innerJoin(submissions, eq(submissions.id, feedbacks.submissionId))
        .leftJoin(responses, eq(responses.itemId, items.id)).where(eq(submissions.paperId, paperId));
    const [tracker] = await tx.select({ assigned: count(), verified: sql<number>`coalesce(sum(case when ${milestoneCompletionSql()} then 1 else 0 end), 0)`.mapWith(Number) })
        .from(milestones).where(eq(milestones.paperId, paperId));
    const official = (submissionId: number) => decisions.filter(row => row.submissionId === submissionId);
    return { paperId, archived, templateAssigned: paper.templateId !== null, submissions: history, tracker,
        revisionHistoryValid: history.filter(row => row.status === "Revision Required").every(row => {
            const records = official(row.id); return records.length === 1 && records[0].decision === "Revision Required";
        }),
        corrections: correctionRows.map(row => {
            const records = official(row.sourceSubmissionId);
            return { id: row.id, sourceSubmissionId: row.sourceSubmissionId,
                official: records.length === 1 && records[0].id === row.feedbackId && records[0].decision === "Revision Required",
                response: row.actionTaken === null || row.revision === null ? null : {
                    actionTaken: row.actionTaken, revision: row.revision, frozenBySubmissionId: row.frozenBySubmissionId } };
        }) };
}
export function createAcademicClearanceRepository(repository: ReturnType<typeof createAcademicResultRepository>) {
    return { async withMain<T>(actorId: number, paperId: number, work: (snapshot: {
        academic: AcademicResultsView;
        evidence: ClearanceEvidence;
    }) => Promise<T>) {
        return repository.withMain(actorId, paperId, async scope => {
            const academic = await scope.read(); // Same authoritative current result as readAcademicResults; never reconstruct history.
            return work({ academic, evidence: await readAcademicClearanceEvidence(scope.transaction, paperId, academic.archived) });
        });
    } };
}
