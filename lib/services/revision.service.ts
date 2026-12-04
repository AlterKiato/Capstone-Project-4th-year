import "server-only";
import { getCurrentAccount } from "@/lib/auth/current-account";
import { db } from "@/lib/db";
import { createRevisionRepository } from "@/lib/repositories/revision.repository";
import { revisionReadSchema, revisionResponseSchema } from "@/lib/validations/revision";
import { ROLE_IDS } from "@/lib/auth/roles";
import type { RevisionChecklist } from "@/lib/revisions";

type Result<T = never> = { success: boolean; message: string; data?: T; kind?: "success" | "validation" | "stale" | "closed" | "unavailable" | "uncertain" };
const denied = { success: false, kind: "unavailable" as const, message: "Revisions are unavailable for this account or paper." };
export function createRevisionService(repository: ReturnType<typeof createRevisionRepository>, account = getCurrentAccount) {
    return {
        async read(input: unknown): Promise<Result<RevisionChecklist>> {
            try {
                const actor = await account(), parsed = revisionReadSchema.safeParse(input);
                if (!actor || !parsed.success) return denied;
                return await repository.withPaper(actor.userId, actor.roleId, parsed.data.paperId, async scope => ({
                    success: true, message: "Revisions loaded.", data: await scope.read(parsed.data.submissionId),
                })) ?? denied;
            } catch { return { success: false, message: "Revisions could not be loaded. Reload to try again." }; }
        },
        async respond(input: unknown): Promise<Result<RevisionChecklist>> {
            try {
                const actor = await account(), parsed = revisionResponseSchema.safeParse(input);
                if (!actor || actor.roleId !== ROLE_IDS.STUDENT) return denied;
                if (!parsed.success) return { success: false, kind: "validation", message: "Enter at most 2,000 characters for the official response." };
                const data = parsed.data;
                return await repository.withPaper(actor.userId, actor.roleId, data.paperId, async scope => {
                    const outcome = await scope.respond(data.itemId, data.expectedRevision, data.actionTaken);
                    return outcome === "saved" ? { success: true, kind: "success", message: "Official group response saved.", data: await scope.read() } : { success: false, kind: outcome,
                        message: outcome === "stale" ? "This response changed. Check the latest response; your draft is retained."
                            : outcome === "unavailable" ? "Current PDF submission permission is required to edit official responses." : "This revision cycle is read-only. Check its current history." };
                }) ?? denied;
            } catch { return { success: false, kind: "uncertain", message: "The save could not be confirmed. Check the latest saved response before retrying." }; }
        },
    };
}
const service = createRevisionService(createRevisionRepository(db));
export const readRevisions = service.read;
export const respondToRevision = service.respond;
