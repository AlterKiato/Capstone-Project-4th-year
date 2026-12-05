import "server-only";
import { and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "@/db/schema";
import { lockGroupReviewAdviser } from "./research-adviser.repository";
import { SUBMISSION_LOCK_NAMESPACE } from "@/lib/constants/submission-lock";
import { ROLE_IDS } from "@/lib/auth/roles";

const { users, researchGroups, groupMembers, researchPapers, researchMilestones: milestones, submissions,
    researchMilestoneVerificationAttempts: attempts, activityLogs } = schema;
type Database = PostgresJsDatabase<typeof schema>;
export type Milestone = typeof milestones.$inferSelect;
export type Attempt = typeof attempts.$inferSelect;
type Changes = Partial<Pick<Milestone, "title" | "description" | "completionCriteria" | "verificationType" | "displaySequence" |
    "dueDate" | "baselineDueDate" | "effectiveDueDate" | "extensionReason" | "extendedBy" | "extendedAt" |
    "submissionId" | "verifiedBy" | "verifiedAt" | "currentManualAttemptId">>;
export type ProgressScope = {
    paper: { id: number; title: string; groupName: string };
    canManage: boolean; canConfigure: boolean; templateAssigned: boolean; readOnly: boolean;
    list(): Promise<{ milestones: Milestone[]; submissions: { id: number; paperId: number; version: string; status: string }[]; attempts: Attempt[]; historyLimited: boolean }>;
    milestone(id: number): Promise<Milestone | undefined>;
    evidence(id: number): Promise<{ id: number; paperId: number; status: string } | undefined>;
    create(title: string, dueDate: string, fields?: Pick<Milestone, "description" | "completionCriteria" | "verificationType" | "displaySequence">): Promise<Milestone>;
    patch(row: Milestone, data: Changes): Promise<Milestone>;
    pending(milestoneId: number): Promise<Attempt | undefined>;
    attempt(id: number, milestoneId: number): Promise<Attempt | undefined>;
    addAttempt(data: typeof attempts.$inferInsert): Promise<Attempt>;
    patchAttempt(row: Attempt, data: Partial<Pick<Attempt, "state" | "returnReason" | "resolvedBy" | "resolvedAt" | "verificationNotes">>): Promise<Attempt>;
    log(action: string, row: Milestone, previous?: Milestone, details?: string): Promise<void>;
};

export function createResearchProgressRepository(database: Database) {
    return {
        async withPaper<T>(actorId: number, roleId: number, paperId: number, operation: (scope: ProgressScope) => Promise<T>, allowArchivedRead = false): Promise<T | null> {
            return database.transaction(async tx => {
                await tx.execute(sql`set local lock_timeout = '3s'`);
                await tx.execute(sql`set local statement_timeout = '5s'`);
                await tx.execute(sql`select pg_advisory_xact_lock(${SUBMISSION_LOCK_NAMESPACE}, ${paperId})`);
                const [hint] = await tx.select({ groupId: researchPapers.groupId }).from(researchPapers).where(eq(researchPapers.id, paperId));
                if (!hint) return null;
                let adviser: "main" | "research" | null = null;
                if (roleId === ROLE_IDS.ADVISER) {
                    adviser = await lockGroupReviewAdviser(tx, actorId, hint.groupId);
                    if (!adviser) return null;
                } else if (roleId === ROLE_IDS.STUDENT) {
                    const [actor] = await tx.select({ id: users.id, roleId: users.roleId, isActive: users.isActive })
                        .from(users).where(eq(users.id, actorId)).for("update");
                    if (!actor?.isActive || actor.roleId !== ROLE_IDS.STUDENT) return null;
                } else return null;
                const [group] = await tx.select().from(researchGroups).where(eq(researchGroups.id, hint.groupId)).for("share");
                if (!group || (group.status !== "active" && !(allowArchivedRead && roleId === ROLE_IDS.ADVISER && group.status === "archived"))) return null;
                let readOnly = group.status !== "active";
                if (roleId === ROLE_IDS.STUDENT) {
                    const [member] = await tx.select({ id: groupMembers.id }).from(groupMembers)
                        .where(and(eq(groupMembers.groupId, group.id), eq(groupMembers.userId, actorId))).for("share");
                    if (!member) return null;
                }
                // Official decisions take submission locks before their paper lock.
                await tx.select({ id: submissions.id }).from(submissions).where(eq(submissions.paperId, paperId)).orderBy(asc(submissions.id)).for("share");
                const [paper] = await tx.select({ title: researchPapers.title, groupId: researchPapers.groupId, milestoneTemplateId: researchPapers.milestoneTemplateId, archivedAt: researchPapers.archivedAt })
                    .from(researchPapers).where(eq(researchPapers.id, paperId)).for("share");
                if (paper?.groupId !== group.id || paper.archivedAt && !(allowArchivedRead && roleId === ROLE_IDS.ADVISER)) return null;
                readOnly ||= Boolean(paper.archivedAt);
                function writable() { if (readOnly) throw new Error("Archived progress is read-only."); }
                return operation({
                    paper: { id: paperId, title: paper.title, groupName: group.groupName },
                    canManage: roleId === ROLE_IDS.ADVISER && !readOnly, canConfigure: adviser === "main" && !readOnly, templateAssigned: paper.milestoneTemplateId !== null,
                    readOnly,
                    async list() {
                        const rows = await tx.select().from(milestones).where(eq(milestones.paperId, paperId)).orderBy(asc(milestones.displaySequence), asc(milestones.id)).limit(1001);
                        if (rows.length > 1000) throw new Error("Paper milestone limit exceeded.");
                        const ids = rows.map(row => row.id), evidenceIds = rows.flatMap(row => row.submissionId === null ? [] : [row.submissionId]);
                        const currentIds = rows.flatMap(row => row.currentManualAttemptId === null ? [] : [row.currentManualAttemptId]);
                        const recentEvidence = await tx.select({ id: submissions.id, paperId: submissions.paperId, version: submissions.version, status: submissions.status })
                            .from(submissions).where(eq(submissions.paperId, paperId)).orderBy(desc(submissions.submittedAt), desc(submissions.id)).limit(100);
                        const linkedEvidence = evidenceIds.length ? await tx.select({ id: submissions.id, paperId: submissions.paperId, version: submissions.version, status: submissions.status })
                            .from(submissions).where(and(eq(submissions.paperId, paperId), inArray(submissions.id, evidenceIds))).limit(1000) : [];
                        const recent = ids.length ? await tx.select().from(attempts).where(inArray(attempts.milestoneId, ids)).orderBy(desc(attempts.id)).limit(101) : [];
                        const current = ids.length ? await tx.select().from(attempts).where(and(inArray(attempts.milestoneId, ids),
                            or(eq(attempts.state, "Pending"), currentIds.length ? inArray(attempts.id, currentIds) : sql`false`))).limit(2000) : [];
                        return { milestones: rows, submissions: [...new Map([...recentEvidence, ...linkedEvidence].map(row => [row.id, row])).values()],
                            attempts: [...new Map([...current, ...recent.slice(0, 100)].map(row => [row.id, row])).values()].sort((a, b) => b.id - a.id), historyLimited: recent.length > 100 };
                    },
                    async milestone(id) {
                        const [row] = await tx.select().from(milestones).where(and(eq(milestones.id, id), eq(milestones.paperId, paperId))).for("update"); return row;
                    },
                    async evidence(id) {
                        const [row] = await tx.select({ id: submissions.id, paperId: submissions.paperId, status: submissions.status }).from(submissions)
                            .where(and(eq(submissions.id, id), eq(submissions.paperId, paperId))).for("share"); return row;
                    },
                    async create(title, dueDate, fields) {
                        writable();
                        if (adviser !== "main" || paper.milestoneTemplateId !== null) throw new Error("Template-assigned papers cannot add individual milestones.");
                        const [row] = await tx.insert(milestones).values({ paperId, title, dueDate, ...fields }).returning();
                        if (!row) throw new Error("Milestone write unconfirmed."); return row;
                    },
                    async patch(row, data) {
                        writable();
                        const [saved] = await tx.update(milestones).set({ ...data, revision: row.revision + 1, updatedAt: sql`clock_timestamp()` })
                            .where(and(eq(milestones.id, row.id), eq(milestones.paperId, paperId), eq(milestones.revision, row.revision))).returning();
                        if (!saved) throw new Error("Milestone write unconfirmed."); return saved;
                    },
                    async pending(milestoneId) {
                        const [row] = await tx.select().from(attempts).where(and(eq(attempts.milestoneId, milestoneId), eq(attempts.state, "Pending"))).for("update"); return row;
                    },
                    async attempt(id, milestoneId) {
                        const [row] = await tx.select().from(attempts).where(and(eq(attempts.id, id), eq(attempts.milestoneId, milestoneId))).for("update"); return row;
                    },
                    async addAttempt(data) {
                        writable(); const [row] = await tx.insert(attempts).values(data).returning();
                        if (!row) throw new Error("Attempt write unconfirmed."); return row;
                    },
                    async patchAttempt(row, data) {
                        writable(); const [saved] = await tx.update(attempts).set({ ...data, revision: row.revision + 1 })
                            .where(and(eq(attempts.id, row.id), eq(attempts.milestoneId, row.milestoneId), eq(attempts.revision, row.revision), eq(attempts.state, row.state))).returning();
                        if (!saved) throw new Error("Attempt write unconfirmed."); return saved;
                    },
                    async log(action, row, previous, details = "") {
                        writable(); await tx.insert(activityLogs).values({ userId: actorId, action,
                            description: `Paper ${paperId}; milestone ${row.id}; revision ${previous?.revision ?? "new"} -> ${row.revision}; evidence ${previous?.submissionId ?? "none"} -> ${row.submissionId ?? "none"}; verification ${previous?.verifiedBy ?? "none"}/${previous?.verifiedAt?.toISOString() ?? "none"} -> ${row.verifiedBy ?? "none"}/${row.verifiedAt?.toISOString() ?? "none"}; ${details}` });
                    },
                });
            }, allowArchivedRead ? { isolationLevel: "repeatable read" } : undefined);
        },
    };
}
