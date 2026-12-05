import "server-only";
import { getCurrentAccount } from "@/lib/auth/current-account";
import { db } from "@/lib/db";
import { createResearchProgressRepository, type Milestone } from "@/lib/repositories/research-progress.repository";
import { progressMutationSchema, progressPaperSchema } from "@/lib/validations/research-progress";
import { manilaToday, type ResearchProgress, type ProgressAttempt } from "@/lib/research-progress";
import { SUBMISSION_STATUS } from "@/lib/constants/submission-status";

type Result<T = never> = { success: boolean; message: string; data?: T };
const denied = { success: false, message: "Research progress is unavailable for this account or paper." };
const invalidation = { verifiedBy: null, verifiedAt: null, currentManualAttemptId: null };
export function createResearchProgressService(repository: ReturnType<typeof createResearchProgressRepository>, account = getCurrentAccount) {
    return {
        async read(input: unknown): Promise<Result<ResearchProgress>> {
            try {
                const actor = await account(), parsed = progressPaperSchema.safeParse(input);
                if (!actor || !parsed.success) return denied;
                return await repository.withPaper(actor.userId, actor.roleId, parsed.data.paperId, async scope => {
                    const rows = await scope.list();
                    const attempts: ProgressAttempt[] = rows.attempts.map(row => ({ id: row.id, milestoneId: row.milestoneId, state: row.state,
                        notes: row.notes, verificationNotes: row.verificationNotes, returnReason: row.returnReason, requestedAt: row.requestedAt.toISOString(),
                        resolvedAt: row.resolvedAt?.toISOString() ?? null, resolvedBy: row.resolvedBy, revision: row.revision }));
                    return { success: true, message: "Research progress loaded.", data: {
                        canManage: scope.canManage, canConfigure: scope.canConfigure, canCreate: scope.canConfigure && !scope.templateAssigned, readOnly: scope.readOnly,
                        paper: scope.paper,
                        historyLimited: rows.historyLimited, today: manilaToday(), submissions: rows.submissions,
                        milestones: rows.milestones.map(row => ({ id: row.id, paperId: row.paperId, title: row.title, dueDate: row.dueDate, revision: row.revision,
                            description: row.description, completionCriteria: row.completionCriteria, verificationType: row.verificationType,
                            displaySequence: row.displaySequence, baselineDueDate: row.baselineDueDate, effectiveDueDate: row.effectiveDueDate,
                            extensionReason: row.extensionReason, currentManualAttemptId: row.currentManualAttemptId,
                            submissionId: row.submissionId, verifiedBy: row.verifiedBy, verifiedAt: row.verifiedAt?.toISOString() ?? null,
                            canMutate: !scope.readOnly, evidence: rows.submissions.find(item => item.id === row.submissionId) ?? null,
                            manualAttempt: attempts.find(item => item.id === row.currentManualAttemptId && item.milestoneId === row.id) ?? null,
                            pendingAttempt: attempts.find(item => item.milestoneId === row.id && item.state === "Pending") ?? null,
                            attempts: attempts.filter(item => item.milestoneId === row.id) })) } };
                }, true) ?? denied;
            } catch { return { success: false, message: "Research progress could not be loaded. Reload to try again." }; }
        },
        async mutate(input: unknown): Promise<Result> {
            try {
                const actor = await account(), parsed = progressMutationSchema.safeParse(input);
                if (!actor) return denied;
                if (!parsed.success) return { success: false, message: "Check the requirement, notes, deadline and selected evidence." };
                const data = parsed.data;
                return await repository.withPaper(actor.userId, actor.roleId, data.paperId, async scope => {
                    if (scope.readOnly || (["link", "request"].includes(data.operation) ? scope.canManage : !scope.canManage)) return denied;
                    if (["create", "edit", "extend"].includes(data.operation) && !scope.canConfigure) return denied;
                    if (data.operation === "create") {
                        if (scope.templateAssigned) return { success: false, message: "Template-assigned papers cannot add individual milestones." };
                        const row = await scope.create(data.title, data.dueDate, { description: data.description,
                            completionCriteria: data.completionCriteria, verificationType: data.verificationType, displaySequence: data.displaySequence });
                        await scope.log("Research Milestone Created", row); return { success: true, message: "Requirement created." };
                    }
                    const row = await scope.milestone(data.milestoneId);
                    if (!row) return denied;
                    if (row.revision !== data.expectedRevision) return { success: false, message: "This milestone changed. Reload progress before trying again." };
                    let saved: Milestone;
                    const now = new Date();
                    if (data.operation === "edit") {
                        if (scope.templateAssigned && data.displaySequence === null) return { success: false, message: "Assigned requirements need a display sequence." };
                        const substantive = row.title !== data.title || row.description !== data.description
                            || row.completionCriteria !== data.completionCriteria || row.verificationType !== data.verificationType;
                        if (!substantive && row.displaySequence === data.displaySequence) return { success: true, message: "Requirement is unchanged." };
                        const pending = substantive ? await scope.pending(row.id) : undefined;
                        if (pending) await scope.patchAttempt(pending, { state: "Superseded", resolvedBy: actor.userId, resolvedAt: now });
                        saved = await scope.patch(row, { title: data.title, description: data.description, completionCriteria: data.completionCriteria,
                            verificationType: data.verificationType, displaySequence: data.displaySequence,
                            ...(substantive ? { ...invalidation, ...(row.verificationType !== data.verificationType ? { submissionId: null } : {}) } : {}) });
                        await scope.log("Research Milestone Edited", saved, row, `substantive ${substantive}; superseded attempt ${pending?.id ?? "none"}`);
                    } else if (data.operation === "extend") {
                        const effective = row.effectiveDueDate ?? row.dueDate;
                        if (data.dueDate <= effective) return { success: false, message: "An extension must be later than the current effective deadline." };
                        saved = await scope.patch(row, { baselineDueDate: row.baselineDueDate ?? row.dueDate, effectiveDueDate: data.dueDate,
                            dueDate: data.dueDate, extensionReason: data.reason, extendedBy: actor.userId, extendedAt: now });
                        await scope.log("Research Milestone Deadline Extended", saved, row, `deadline ${effective} -> ${data.dueDate}; extension reason recorded`);
                    } else if (data.operation === "link") {
                        if (row.verificationType !== "manuscript") return denied;
                        const evidence = await scope.evidence(data.submissionId);
                        if (!evidence || evidence.status !== SUBMISSION_STATUS.APPROVED || evidence.paperId !== row.paperId)
                            return { success: false, message: "Choose an Approved submission from this paper." };
                        if (row.submissionId === data.submissionId) return { success: true, message: "This version is already linked." };
                        if (row.verifiedAt && !data.confirmReplacement) return { success: false, message: "Replacing verified evidence clears completion. Confirm the replacement first." };
                        saved = await scope.patch(row, { submissionId: evidence.id, ...invalidation });
                        await scope.log("Research Milestone Evidence Linked", saved, row);
                    } else if (data.operation === "verify") {
                        if (row.verificationType !== "manuscript") return denied;
                        const evidence = row.submissionId === null ? null : await scope.evidence(row.submissionId);
                        if (evidence?.status !== SUBMISSION_STATUS.APPROVED || evidence.paperId !== row.paperId)
                            return { success: false, message: "Link an Approved submission from this paper before verification." };
                        if (row.verifiedAt) return { success: true, message: "This milestone is already completed." };
                        saved = await scope.patch(row, { verifiedBy: actor.userId, verifiedAt: now });
                        await scope.log("Research Milestone Verified", saved, row);
                    } else {
                        if (row.verificationType !== "manual") return denied;
                        const pending = await scope.pending(row.id);
                        if (data.operation === "request") {
                            if (row.verifiedAt || pending) return { success: false, message: "This requirement is verified or already has a pending request." };
                            const attempt = await scope.addAttempt({ milestoneId: row.id, requestedBy: actor.userId, state: "Pending", notes: data.notes });
                            saved = await scope.patch(row, {});
                            await scope.log("Research Milestone Verification Requested", saved, row, `attempt ${attempt.id}`);
                        } else if (data.operation === "return") {
                            if (!pending || pending.id !== data.attemptId || pending.revision !== data.expectedAttemptRevision)
                                return { success: false, message: "This request changed. Reload the verification queue." };
                            await scope.patchAttempt(pending, { state: "Returned", returnReason: data.reason, resolvedBy: actor.userId, resolvedAt: now });
                            saved = await scope.patch(row, {});
                            await scope.log("Research Milestone Verification Returned", saved, row, `attempt ${pending.id}`);
                        } else {
                            if (row.verifiedAt) return { success: true, message: "This requirement is already verified." };
                            const resolution = { state: "Resolved", resolvedBy: actor.userId, resolvedAt: now, verificationNotes: data.verificationNotes };
                            const attempt = pending ? await scope.patchAttempt(pending, resolution) : await scope.addAttempt({ milestoneId: row.id,
                                requestedBy: null, notes: data.verificationNotes, ...resolution });
                            if (attempt.milestoneId !== row.id || attempt.state !== "Resolved" || attempt.resolvedBy !== actor.userId || !attempt.verificationNotes?.trim())
                                throw new Error("Manual resolution unconfirmed.");
                            saved = await scope.patch(row, { verifiedBy: actor.userId, verifiedAt: now, currentManualAttemptId: attempt.id, submissionId: null });
                            await scope.log("Research Milestone Manually Verified", saved, row, `attempt ${attempt.id}; pending resolved ${Boolean(pending)}`);
                        }
                    }
                    return { success: true, message: "Research progress saved." };
                }) ?? denied;
            } catch { return { success: false, message: "The change could not be confirmed. Reload and inspect saved progress before deliberately retrying." }; }
        },
    };
}
const service = createResearchProgressService(createResearchProgressRepository(db));
export const readResearchProgress = service.read;
export const mutateResearchProgress = service.mutate;
