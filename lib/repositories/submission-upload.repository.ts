// Explicit database injection also permits read-only operator inspection without runtime credentials.
import { and, asc, eq, gt, inArray, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";
import type { UploadContext, UploadIntent, UploadRepository, UploadTransaction } from "@/lib/uploads/contract";
import { UploadFailure, authorizeUploadContext, nextUploadVersion } from "@/lib/uploads/contract";
import { managedGroupAuthority } from "@/lib/auth/group-permissions";
import { SUBMISSION_LOCK_NAMESPACE } from "@/lib/constants/submission-lock";
import { freezeRevisionResponses } from "./revision.repository";
import { readRevisionRound, freezeOfficialRevisionResponses } from "./revision-round.repository";
import { assertRevisionSubmission } from "@/lib/revision-workflow";
import { revisionPreconditionSchema } from "@/lib/validations/revision";

type Database = PostgresJsDatabase<typeof schema>;
const intents = schema.submissionUploadIntents;
export function createSubmissionUploadRepository(database: Database): UploadRepository {
    return {
        async owned(id, studentId) {
            const [intent] = await database.select().from(intents).where(and(eq(intents.id, id), eq(intents.studentId, studentId)));
            return intent;
        },
        async locked(studentId, paperId, operation, signal) {
            const checkDeadline = () => { if (signal?.aborted) throw new UploadFailure("unavailable"); };
            checkDeadline();
            return database.transaction(async tx => {
                await tx.execute(sql`set local lock_timeout = '3s'`);
                await tx.execute(sql`set local statement_timeout = '5s'`);
                // Same namespace as withPaperSubmissionLock; no Storage I/O occurs in this callback.
                await tx.execute(sql`select pg_advisory_xact_lock(${SUBMISSION_LOCK_NAMESPACE}, ${paperId})`);
                checkDeadline();
                const [scope] = await tx.select({ groupId: schema.researchPapers.groupId }).from(schema.researchPapers).where(eq(schema.researchPapers.id, paperId));
                const [groupHint] = scope ? await tx.select({ leaderMemberId: schema.researchGroups.leaderMemberId }).from(schema.researchGroups)
                    .where(eq(schema.researchGroups.id, scope.groupId)) : [];
                const [leaderHint] = groupHint?.leaderMemberId == null ? [] : await tx.select({ userId: schema.groupMembers.userId }).from(schema.groupMembers)
                    .where(and(eq(schema.groupMembers.id, groupHint.leaderMemberId), eq(schema.groupMembers.groupId, scope!.groupId)));
                // Lock every required account before the group, never after discovering a changed leader.
                const accountIds = [...new Set([studentId, ...(leaderHint ? [leaderHint.userId] : [])])];
                const accounts = await tx.select({ id: schema.users.id, roleId: schema.users.roleId, isActive: schema.users.isActive,
                    emailVerificationRequired: schema.users.emailVerificationRequired, emailVerifiedAt: schema.users.emailVerifiedAt })
                    .from(schema.users).where(inArray(schema.users.id, accountIds)).orderBy(asc(schema.users.id)).for("update");
                const account = accounts.find(a => a.id === studentId);
                const [group] = scope ? await tx.select({ id: schema.researchGroups.id, status: schema.researchGroups.status, adviserId: schema.researchGroups.adviserId,
                    permissionMode: schema.researchGroups.permissionMode, leaderMemberId: schema.researchGroups.leaderMemberId })
                    .from(schema.researchGroups).where(eq(schema.researchGroups.id, scope.groupId)).for("share") : [];
                const members = group ? await tx.select({ id: schema.groupMembers.id, userId: schema.groupMembers.userId,
                    canManageTasks: schema.groupMembers.canManageTasks, canSubmitPdfs: schema.groupMembers.canSubmitPdfs, canSendMessages: schema.groupMembers.canSendMessages }).from(schema.groupMembers)
                    .where(and(eq(schema.groupMembers.groupId, group.id), inArray(schema.groupMembers.userId, accountIds))).orderBy(asc(schema.groupMembers.id)).for("share") : [];
                // Match Adviser decision ordering: submission rows before the paper row.
                const existing = await tx.select().from(schema.submissions).where(eq(schema.submissions.paperId, paperId)).for("share");
                const [paper] = await tx.select({ id: schema.researchPapers.id, groupId: schema.researchPapers.groupId, title: schema.researchPapers.title, archivedAt: schema.researchPapers.archivedAt })
                    .from(schema.researchPapers).where(eq(schema.researchPapers.id, paperId)).for("share");
                const context: UploadContext = { account, group, paper, member: members.some(m => m.userId === studentId) && paper?.groupId === group?.id,
                    authority: managedGroupAuthority(studentId, group, members, accounts), submissions: existing };
                const clock = async () => {
                    checkDeadline();
                    const [row] = await tx.execute<{ now: Date | string }>(sql`select clock_timestamp() as now`);
                    const now = new Date(row.now); if (!Number.isFinite(now.getTime())) throw new UploadFailure("unavailable");
                    return now;
                };
                const operations: UploadTransaction = {
                    context, now: clock,
                    async intent(id) {
                        checkDeadline();
                        const [row] = await tx.select().from(intents).where(and(eq(intents.id, id), eq(intents.studentId, studentId), eq(intents.paperId, paperId))).for("update");
                        return row;
                    },
                    async byRequest(key) {
                        const [row] = await tx.select().from(intents).where(and(eq(intents.studentId, studentId), eq(intents.requestKey, key))).for("update");
                        return row;
                    },
                    async recent() {
                        const cutoff = new Date((await clock()).getTime() - 3600000);
                        return tx.select().from(intents).where(and(eq(intents.studentId, studentId), gt(intents.createdAt, cutoff)));
                    },
                    async insert(intent) {
                        checkDeadline();
                        const [row] = await tx.insert(intents).values(intent).returning();
                        if (!row) throw new UploadFailure("unavailable"); return row;
                    },
                    async patch(id, data) {
                        checkDeadline();
                        const [row] = await tx.update(intents).set(data).where(and(eq(intents.id, id), eq(intents.studentId, studentId), eq(intents.paperId, paperId))).returning();
                        if (!row) throw new UploadFailure("unavailable"); return row;
                    },
                    async submit(intent: UploadIntent, version, revision) {
                        checkDeadline();
                        authorizeUploadContext(context);
                        if (version !== nextUploadVersion(context.submissions)) throw new UploadFailure("conflict");
                        if (!intent.finalPath) throw new UploadFailure("unavailable");
                        const round = await readRevisionRound(tx, paperId);
                        assertRevisionSubmission(round, revisionPreconditionSchema.optional().parse(revision));
                        const [row] = await tx.insert(schema.submissions).values({ paperId, submittedBy: studentId, version, fileUrl: intent.finalPath,
                            // Stamp successful persistence, not upload initiation; the naive column stores UTC.
                            remarks: intent.remarks, status: "Submitted", submittedAt: sql<Date>`(clock_timestamp() at time zone 'UTC')` }).returning();
                        if (!row) throw new UploadFailure("unavailable");
                        await freezeOfficialRevisionResponses(tx, round, row.id);
                        await freezeRevisionResponses(tx, paperId, row.id);
                        await tx.insert(schema.activityLogs).values({ userId: studentId, action: "Research Submission Created",
                            description: `Paper ${paperId}; submission ${row.id}; version ${row.version}.` });
                        return row;
                    },
                };
                const result = await operation(operations);
                checkDeadline();
                return result;
            });
        },
    };
}
