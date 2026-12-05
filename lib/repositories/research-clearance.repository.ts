import "server-only";
import { desc, eq } from "drizzle-orm";
import { researchClearances, users, activityLogs } from "@/db/schema";
import type { RevisionTransaction } from "./revision-round.repository";
import type { ClearanceGrantInput, ResearchClearance } from "@/lib/research-clearance";

export async function readResearchClearances(tx: RevisionTransaction, paperId: number): Promise<ResearchClearance[]> {
    const rows = await tx.select({ record: researchClearances, firstName: users.firstName, lastName: users.lastName })
        .from(researchClearances).innerJoin(users, eq(users.id, researchClearances.clearedBy))
        .where(eq(researchClearances.paperId, paperId)).orderBy(desc(researchClearances.id));
    return rows.map(({ record, firstName, lastName }) => ({ ...record, adviser: `${firstName} ${lastName}`,
        clearedAt: record.clearedAt.toISOString(), invalidatedAt: record.invalidatedAt?.toISOString() ?? null }));
}
/** Caller owns the authorized academic project scope and has rechecked AC-A.2 in this transaction. */
export async function insertResearchClearance(tx: RevisionTransaction, input: ClearanceGrantInput, actorId: number) {
    const { expectedLatestId: _expected, ...record } = input;
    void _expected;
    const [saved] = await tx.insert(researchClearances).values({ ...record, clearedBy: actorId }).returning({ id: researchClearances.id });
    await tx.insert(activityLogs).values({ userId: actorId, action: "Final Research Clearance Granted",
        description: `Clearance ${saved.id}; project ${input.paperId}; submission ${input.submissionId}; academic result ${input.academicResultId}.` });
    return saved.id;
}
