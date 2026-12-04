import "server-only";
import { and, asc, count, countDistinct, eq, inArray, isNull, sql } from "drizzle-orm";
import { milestoneCompletionSql } from "./research-progress-predicate";
import { db } from "@/lib/db";
import { mainAdviserDesignation, researchGroups, researchPapers, submissions, researchMilestones } from "@/db/schema";
import { summarizeMilestoneBuckets } from "@/lib/reporting/analytics";
import { currentMainAdviserPredicate } from "./research-supervision.repository";
import { SUBMISSION_STATUS } from "@/lib/constants/submission-status";
import type { MainReportSectionId, MainReportSnapshot } from "@/lib/reporting/main-adviser-report";

export async function readMainAdviserReportSnapshot(actorId: number, sections: MainReportSectionId[]): Promise<MainReportSnapshot | null> {
    return db.transaction(async tx => {
        const scope = currentMainAdviserPredicate(actorId);
        const [authorized] = await tx.select({ id: mainAdviserDesignation.id }).from(mainAdviserDesignation)
            .where(and(eq(mainAdviserDesignation.id, 1), scope));
        if (!authorized) return null;
        const snapshot: MainReportSnapshot = {};
        if (sections.includes("groups")) snapshot.groups = await tx.select({ status: researchGroups.status, count: count() })
            .from(researchGroups).where(scope).groupBy(researchGroups.status);
        if (sections.includes("papers")) snapshot.papers = await tx.select({ status: researchPapers.status, count: count() })
            .from(researchPapers).innerJoin(researchGroups, eq(researchPapers.groupId, researchGroups.id))
            .where(scope).groupBy(researchPapers.status);
        if (sections.includes("papers")) {
            const activeScope = and(scope, eq(researchGroups.status, "active"), isNull(researchPapers.archivedAt));
            const [papers] = await tx.select({ total: countDistinct(researchPapers.id), configured: countDistinct(researchMilestones.paperId) })
                .from(researchPapers).innerJoin(researchGroups, eq(researchPapers.groupId, researchGroups.id))
                .leftJoin(researchMilestones, eq(researchMilestones.paperId, researchPapers.id)).where(activeScope);
            const [counts] = await tx.select({ configured: count(), verified: sql<number>`coalesce(sum(case when ${milestoneCompletionSql()} then 1 else 0 end),0)`.mapWith(Number) })
                .from(researchMilestones).innerJoin(researchPapers, eq(researchMilestones.paperId, researchPapers.id))
                .innerJoin(researchGroups, eq(researchPapers.groupId, researchGroups.id)).where(activeScope);
            const configured = Number(counts?.configured ?? 0), verified = Number(counts?.verified ?? 0);
            snapshot.milestoneProgress = summarizeMilestoneBuckets([{ completed: true, count: verified }, { completed: false, count: configured - verified }], Number(papers?.total ?? 0), Number(papers?.configured ?? 0));
        }
        if (sections.includes("submissions") || sections.includes("revisions")) snapshot.submissions = await tx.select({ status: submissions.status, count: count() })
            .from(submissions).innerJoin(researchPapers, eq(submissions.paperId, researchPapers.id))
            .innerJoin(researchGroups, eq(researchPapers.groupId, researchGroups.id)).where(scope).groupBy(submissions.status);
        if (sections.includes("group-summary")) {
            const groupPapers = tx.select({ id: researchPapers.id }).from(researchPapers)
                .where(eq(researchPapers.groupId, researchGroups.id));
            snapshot.groupRows = await tx.select({
                id: researchGroups.id, status: researchGroups.status,
                // Builder subqueries preserve outer-group correlation and avoid join multiplication.
                projects: tx.$count(researchPapers, eq(researchPapers.groupId, researchGroups.id)),
                pending: tx.$count(submissions, and(inArray(submissions.paperId, groupPapers),
                    inArray(submissions.status, [SUBMISSION_STATUS.SUBMITTED, SUBMISSION_STATUS.UNDER_REVIEW]))),
                revisionRequired: tx.$count(submissions, and(inArray(submissions.paperId, groupPapers),
                    eq(submissions.status, SUBMISSION_STATUS.REVISION_REQUIRED))),
            }).from(researchGroups).where(scope).orderBy(asc(researchGroups.id));
        }
        return snapshot;
    }, { isolationLevel: "repeatable read", accessMode: "read only" });
}
