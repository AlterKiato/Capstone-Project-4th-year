import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";
import { lockCurrentMainAdviser } from "./research-supervision.repository";
import { SUBMISSION_LOCK_NAMESPACE } from "@/lib/constants/submission-lock";
import type { AcademicResult, AcademicResultInput, AcademicResultsView } from "@/lib/academic-results";

export function createAcademicResultRepository(database: PostgresJsDatabase<typeof schema>) {
    return { async withMain<T>(actorId: number, paperId: number, work: (scope: {
        transaction: Parameters<Parameters<typeof database.transaction>[0]>[0];
        read(): Promise<AcademicResultsView>;
        append(input: AcademicResultInput, transition: { version: number; requiresRedefense: boolean }): Promise<void>;
    }) => Promise<T>): Promise<T | null> {
        return database.transaction(async tx => {
            await tx.execute(sql`set local lock_timeout = '3s'`);
            await tx.execute(sql`set local statement_timeout = '5s'`);
            await tx.execute(sql`select pg_advisory_xact_lock(${SUBMISSION_LOCK_NAMESPACE}, ${paperId})`);
            if (!await lockCurrentMainAdviser(tx, actorId)) return null;
            const { researchPapers: papers, researchGroups: groups, submissions, academicEvaluationResults: results } = schema;
            const [hint] = await tx.select({ groupId: papers.groupId }).from(papers).where(eq(papers.id, paperId));
            if (!hint) return null;
            const [group] = await tx.select({ status: groups.status }).from(groups).where(eq(groups.id, hint.groupId)).for("share");
            const versions = await tx.select({ id: submissions.id, version: submissions.version }).from(submissions)
                .where(eq(submissions.paperId, paperId)).orderBy(asc(submissions.id)).for("share");
            const [paper] = await tx.select().from(papers).where(and(eq(papers.id, paperId), eq(papers.groupId, hint.groupId))).for("update");
            if (!paper || !group) return null;
            const archived = Boolean(paper.archivedAt) || group.status !== "active";
            async function read(): Promise<AcademicResultsView> {
                const history = await readAcademicResultRecords(tx, paperId);
                return { paperId, title: paper!.title, archived, submissions: versions, results: history, current: history[0] ?? null };
            }
            return work({ transaction: tx, read, async append(input, transition) {
                if (archived || input.paperId !== paperId || !versions.some(version => version.id === input.submissionId))
                    throw new Error("Academic result project unavailable");
                const [saved] = await tx.insert(results).values({ paperId, submissionId: input.submissionId, ...transition, kind: input.kind,
                    evaluationDate: input.evaluationDate, score: input.score === null ? null : input.score.toFixed(2),
                    recommendation: input.recommendation, remarks: input.remarks, recordedBy: actorId }).returning({ id: results.id });
                await tx.insert(schema.activityLogs).values({ userId: actorId, action: "Academic Evaluation Result Recorded",
                    description: `Academic result ${saved.id}; project ${paperId}; version ${transition.version}; kind ${input.kind}.` });
            } });
        });
    } };
}

/** Shared authoritative history/current ordering; callers enforce resource access. */
export async function readAcademicResultRecords(tx: import("./revision-round.repository").RevisionTransaction, paperId: number): Promise<AcademicResult[]> {
    const { academicEvaluationResults: results, users } = schema;
    const rows = await tx.select({ record: results, firstName: users.firstName, lastName: users.lastName }).from(results)
        .innerJoin(users, eq(users.id, results.recordedBy)).where(eq(results.paperId, paperId)).orderBy(desc(results.version));
    return rows.map(({ record, firstName, lastName }) => ({ ...record, score: record.score === null ? null : Number(record.score),
        kind: record.kind as AcademicResult["kind"], recommendation: record.recommendation as AcademicResult["recommendation"],
        recordedAt: record.recordedAt.toISOString(), recorder: `${firstName} ${lastName}` }));
}
