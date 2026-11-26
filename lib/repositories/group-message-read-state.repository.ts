import "server-only";
import { asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { researchGroups, researchPapers, submissions } from "@/db/schema";
import { groupMessageReadingAccess } from "./group-message-access";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Call before assignment row locks. Account/designation locks precede these group locks. */
export async function lockMessageGroupForSubmission(tx: Transaction, submissionId: number) {
    const [paper] = await tx.select({ groupId: researchPapers.groupId }).from(submissions)
        .innerJoin(researchPapers, eq(researchPapers.id, submissions.paperId)).where(eq(submissions.id, submissionId));
    if (!paper) throw Error("Conversation scope unavailable.");
    await tx.select({ id: researchGroups.id }).from(researchGroups).where(eq(researchGroups.id, paper.groupId)).for("update");
    return paper.groupId;
}

/** Existing current readers keep their cursor. Lost access deletes disposable metadata;
 * new readers start at the committed group watermark, never at their first summary.
 * Caller holds the affected group UPDATE locks, or the designation UPDATE lock (which
 * excludes all B2 sends), and relevant account locks until COMMIT. No late account locks. */
export async function reconcileMessageReaders(tx: Transaction, groupIds?: number[], userId?: number) {
    if (groupIds?.length === 0) return;
    const groups = await tx.select({ id: researchGroups.id }).from(researchGroups)
        .where(groupIds ? inArray(researchGroups.id, groupIds) : undefined).orderBy(asc(researchGroups.id)).for("update");
    if (!groups.length) return;
    const ids = groups.map(g => g.id);
    await tx.execute(sql`delete from group_message_read_states rs using ${researchGroups}
        where rs.group_id = ${researchGroups.id} and ${inArray(researchGroups.id, ids)}
        and (${userId ?? null}::int is null or rs.user_id = ${userId ?? null})
        and not (${groupMessageReadingAccess(sql`rs.user_id`)})`);
    await tx.execute(sql`insert into group_message_read_states (user_id,group_id,last_read_message_id)
        select recipient.id, ${researchGroups.id}, (select max(m.id) from group_messages m where m.group_id = ${researchGroups.id})
        from ${researchGroups} cross join users recipient where ${inArray(researchGroups.id, ids)}
        and (${userId ?? null}::int is null or recipient.id = ${userId ?? null})
        and ${groupMessageReadingAccess(sql`recipient.id`)} on conflict (user_id,group_id) do nothing`);
}

/** Account-scoped eligibility changes need only groups with an existing relationship.
 * Account UPDATE blocks B2 sends in these memberships; designation UPDATE is held by
 * Admin role/status changes. Lock groups in ascending order before metadata writes. */
export async function reconcileAccountMessageReaders(tx: Transaction, userId: number) {
    const groups = await tx.execute<{ id: number }>(sql`select distinct id from research_groups where
        exists (select 1 from group_members gm where gm.group_id=research_groups.id and gm.user_id=${userId})
        or exists (select 1 from group_message_read_states rs where rs.group_id=research_groups.id and rs.user_id=${userId})
        or exists (select 1 from co_adviser_review_assignments ca join submissions s on s.id=ca.submission_id
            join research_papers p on p.id=s.paper_id where p.group_id=research_groups.id and ca.co_adviser_id=${userId})
        or exists (select 1 from main_adviser_designation d where d.id=1 and d.main_adviser_id=${userId})`);
    await reconcileMessageReaders(tx, groups.map(g => g.id), userId);
}
