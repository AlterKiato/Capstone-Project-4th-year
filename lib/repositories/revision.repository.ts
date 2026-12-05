import "server-only";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";
import { lockGroupReviewAdviser } from "./research-adviser.repository";
import { SUBMISSION_LOCK_NAMESPACE } from "@/lib/constants/submission-lock";
import { ROLE_IDS } from "@/lib/auth/roles";
import type { RevisionChecklist } from "@/lib/revisions";
import { managedGroupAuthority, eligibleGroupStudent } from "@/lib/auth/group-permissions";
import { readRevisionRound } from "./revision-round.repository";
import { revisionGate } from "@/lib/revision-workflow";

type Database = PostgresJsDatabase<typeof schema>;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
const { users, researchPapers, researchGroups, groupMembers, submissions, feedbacks, revisionItems: items, revisionResponses: responses, revisionGroupResponses: official, activityLogs } = schema;
export type RevisionScope = {
    read(submissionId?: number): Promise<RevisionChecklist>;
    respond(itemId: number, expectedRevision: number, actionTaken: string): Promise<"saved" | "stale" | "closed" | "unavailable">;
};

/** Called by BOTH existing manuscript persistence paths inside their paper advisory lock.
 * No Storage work and no extra submission lifecycle. Failure rolls back the manuscript too. */
export async function freezeRevisionResponses(tx: Transaction, paperId: number, submissionId: number) {
    const origins = await tx.select({ id: items.id }).from(items)
        .innerJoin(feedbacks, eq(feedbacks.id, items.feedbackId))
        .innerJoin(submissions, eq(submissions.id, feedbacks.submissionId))
        .where(and(eq(submissions.paperId, paperId), eq(feedbacks.decision, "Revision Required")));
    if (origins.length) await tx.update(responses).set({ frozenBySubmissionId: submissionId })
        .where(and(inArray(responses.itemId, origins.map(row => row.id)), isNull(responses.frozenBySubmissionId)));
}

export function createRevisionRepository(database: Database) {
    return {
        async withPaper<T>(actorId: number, roleId: number, paperId: number, operation: (scope: RevisionScope) => Promise<T>): Promise<T | null> {
            if (roleId !== ROLE_IDS.STUDENT && roleId !== ROLE_IDS.ADVISER) return null;
            return database.transaction(async tx => {
                await tx.execute(sql`set local lock_timeout = '3s'`);
                await tx.execute(sql`set local statement_timeout = '5s'`);
                // Same lock and order as upload finalization: advisory -> account -> group -> submission -> paper.
                await tx.execute(sql`select pg_advisory_xact_lock(${SUBMISSION_LOCK_NAMESPACE}, ${paperId})`);
                const main = roleId === ROLE_IDS.ADVISER;
                const [hint] = await tx.select({ groupId: researchPapers.groupId }).from(researchPapers).where(eq(researchPapers.id, paperId));
                if (!hint) return null;
                const [groupHint] = await tx.select({ leaderMemberId: researchGroups.leaderMemberId }).from(researchGroups).where(eq(researchGroups.id, hint.groupId));
                const [leaderHint] = groupHint?.leaderMemberId == null ? [] : await tx.select({ userId: groupMembers.userId }).from(groupMembers)
                    .where(and(eq(groupMembers.id, groupHint.leaderMemberId), eq(groupMembers.groupId, hint.groupId)));
                const accountIds = [...new Set([actorId, ...(!main && leaderHint ? [leaderHint.userId] : [])])].sort((a, b) => a - b);
                if (main) { if (!await lockGroupReviewAdviser(tx, actorId, hint.groupId)) return null; }
                const accounts = main ? [] : await tx.select({ id: users.id, roleId: users.roleId, isActive: users.isActive,
                    emailVerificationRequired: users.emailVerificationRequired, emailVerifiedAt: users.emailVerifiedAt }).from(users)
                    .where(inArray(users.id, accountIds)).orderBy(asc(users.id)).for("update");
                if (!main && !eligibleGroupStudent(accounts.find(actor => actor.id === actorId))) return null;
                const [group] = await tx.select({ id: researchGroups.id, status: researchGroups.status,
                    permissionMode: researchGroups.permissionMode, leaderMemberId: researchGroups.leaderMemberId }).from(researchGroups).where(eq(researchGroups.id, hint.groupId)).for("share");
                if (!group || group.status !== "active") return null;
                const members = main ? [] : await tx.select({ id: groupMembers.id, userId: groupMembers.userId, canSubmitPdfs: groupMembers.canSubmitPdfs }).from(groupMembers)
                    .where(and(eq(groupMembers.groupId, group.id), inArray(groupMembers.userId, accountIds))).orderBy(asc(groupMembers.id)).for("share");
                if (!main && !members.some(member => member.userId === actorId)) return null;
                const canRespond = !main && (group.permissionMode === "legacy"
                    || managedGroupAuthority(actorId, group, members, accounts).canSubmitPdfs);
                const history = await tx.select({ id: submissions.id, version: submissions.version, status: submissions.status }).from(submissions)
                    .where(eq(submissions.paperId, paperId)).orderBy(asc(submissions.id)).for("share");
                const latest = history.reduce<typeof history[number] | undefined>((best, row) => {
                    const version = /^v(\d+)$/.exec(row.version);
                    return version && (!best || Number(version[1]) > Number(best.version.slice(1))) ? row : best;
                }, undefined);
                const [paper] = await tx.select({ groupId: researchPapers.groupId, archivedAt: researchPapers.archivedAt }).from(researchPapers).where(eq(researchPapers.id, paperId)).for("share");
                if (paper?.groupId !== group.id) return null;
                const round = await readRevisionRound(tx, paperId);
                const rows = await tx.select({ item: items, feedbackId: feedbacks.id, submissionId: submissions.id, version: submissions.version, createdAt: feedbacks.createdAt })
                    .from(items).innerJoin(feedbacks, eq(feedbacks.id, items.feedbackId)).innerJoin(submissions, eq(submissions.id, feedbacks.submissionId))
                    .where(and(eq(submissions.paperId, paperId), eq(feedbacks.decision, "Revision Required"), eq(submissions.status, "Revision Required")))
                    .orderBy(desc(submissions.id), desc(feedbacks.id), asc(items.position));
                return operation({
                    async read(submissionId) {
                        const selected = rows.filter(row => submissionId === undefined || row.submissionId === submissionId);
                        const saved = selected.length ? await tx.select({ response: responses, firstName: users.firstName, lastName: users.lastName }).from(responses)
                            .innerJoin(users, eq(users.id, responses.studentId))
                            .where(and(inArray(responses.itemId, selected.map(row => row.item.id)), main ? undefined : eq(responses.studentId, actorId)))
                            .orderBy(asc(responses.studentId)) : [];
                        const cycles: RevisionChecklist["cycles"] = [];
                        const allOfficial = rows.length ? await tx.select().from(official).where(inArray(official.itemId, rows.map(row => row.item.id))) : [];
                        const peopleIds = [...new Set(allOfficial.flatMap(row => [row.createdBy, row.updatedBy]))];
                        const people = peopleIds.length ? await tx.select({ id: users.id, firstName: users.firstName, lastName: users.lastName })
                            .from(users).where(inArray(users.id, peopleIds)) : [];
                        const name = (id: number) => { const person = people.find(row => row.id === id); return person ? `${person.firstName} ${person.lastName}` : "Former member"; };
                        const serialized = (row: typeof official.$inferSelect) => ({ ...row, creatorName: name(row.createdBy), editorName: name(row.updatedBy),
                            createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() });
                        for (const row of selected) {
                            let cycle = cycles.find(c => c.feedbackId === row.feedbackId);
                            if (!cycle) {
                                cycle = { feedbackId: row.feedbackId, submissionId: row.submissionId, version: row.version, createdAt: row.createdAt.toISOString(),
                                    editable: !paper.archivedAt && canRespond && latest?.id === row.submissionId && latest.status === "Revision Required" && round.feedbackId === row.feedbackId, items: [] };
                                cycles.push(cycle);
                            }
                            cycle.items.push({ id: row.item.id, correction: row.item.correction, reference: row.item.reference, position: row.item.position,
                                officialResponse: allOfficial.some(response => response.itemId === row.item.id) ? serialized(allOfficial.find(response => response.itemId === row.item.id)!) : null,
                                responses: saved.filter(r => r.response.itemId === row.item.id).map(r => ({ studentId: r.response.studentId,
                                    studentName: main ? `${r.firstName} ${r.lastName}` : "Your response", actionTaken: r.response.actionTaken,
                                    revision: r.response.revision, frozenBySubmissionId: r.response.frozenBySubmissionId, updatedAt: r.response.updatedAt.toISOString() })) });
                        }
                        return { canManage: main, cycles, gate: revisionGate(await readRevisionRound(tx, paperId)), frozenResponses: main && submissionId !== undefined
                            ? allOfficial.filter(response => response.frozenBySubmissionId === submissionId).map(response => {
                                const origin = rows.find(row => row.item.id === response.itemId)!;
                                return { version: origin.version, correction: origin.item.correction, reference: origin.item.reference, response: serialized(response) };
                            }) : [] };
                    },
                    async respond(itemId, expectedRevision, actionTaken) {
                        const item = rows.find(row => row.item.id === itemId);
                        if (!canRespond || paper.archivedAt) return "unavailable";
                        if (!item || latest?.id !== item.submissionId || latest.status !== "Revision Required" || round.feedbackId !== item.feedbackId) return "closed";
                        const [old] = await tx.select().from(official).where(eq(official.itemId, itemId)).for("update");
                        if (old?.frozenBySubmissionId) return "closed";
                        if ((old?.revision ?? 0) !== expectedRevision) return "stale";
                        if (old?.actionTaken === actionTaken || !old && !actionTaken) return "saved";
                        if (old) {
                            const updated = await tx.update(official).set({ actionTaken, revision: old.revision + 1, updatedBy: actorId, updatedAt: sql`clock_timestamp()` })
                                .where(and(eq(official.id, old.id), eq(official.revision, expectedRevision), isNull(official.frozenBySubmissionId))).returning({ id: official.id });
                            if (updated.length !== 1) return "stale";
                        } else await tx.insert(official).values({ itemId, createdBy: actorId, updatedBy: actorId, actionTaken });
                        await tx.insert(activityLogs).values({ userId: actorId, action: "Official Revision Response Saved",
                            description: `Paper ${paperId}; feedback ${item.feedbackId}; correction ${itemId}; response revision ${expectedRevision} -> ${expectedRevision + 1}; ${actionTaken ? "Addressed" : "Pending"}.` });
                        return "saved";
                    },
                });
            });
        },
    };
}
