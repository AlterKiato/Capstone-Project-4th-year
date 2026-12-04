import "server-only";
import { z } from "zod";
import { getCurrentAccount } from "@/lib/auth/current-account";
import { db } from "@/lib/db";
import { createProjectArchiveRepository } from "@/lib/repositories/project-archive.repository";
import { sendNotification } from "@/lib/services/notification.service";
import { getMainAdviserNotificationRecipient } from "@/lib/auth/main-adviser";
import { NOTIFICATION_TITLE } from "@/lib/constants/notification";

const inputSchema = z.object({ paperId: z.number().int().positive().max(2147483647), archive: z.boolean(), expectedArchived: z.boolean(),
    expectedStatus: z.enum(["Draft", "In Review", "Revision Required", "Approved"]),
    confirmation: z.literal("ARCHIVE").optional(), reason: z.string().trim().min(1).max(500).optional(),
}).strict().refine(input => !input.archive || input.confirmation === "ARCHIVE" && Boolean(input.reason), { message: "Type ARCHIVE and provide an archive reason of 1–500 characters." });
export function createProjectArchiveService(repository: ReturnType<typeof createProjectArchiveRepository>, account = getCurrentAccount,
    notifyArchived = async (paperId: number) => {
        const audience = await repository.archiveAudience(paperId);
        if (!audience) return false;
        const main = await getMainAdviserNotificationRecipient();
        const recipients = [...new Set([...audience.studentIds, ...(main === null ? [] : [main])])];
        const results = await Promise.allSettled(recipients.map(id => sendNotification(id, NOTIFICATION_TITLE.PROJECT_ARCHIVED,
            `Research project "${audience.title}" was archived for your group. Research records are preserved. Open the project management view for its history.`)));
        return main !== null && results.every(result => result.status === "fulfilled" && result.value.success);
    }) {
    return async (raw: unknown) => {
        const parsed = inputSchema.safeParse(raw), actor = await account();
        if (!actor || ![2, 3].includes(actor.roleId)) return { success: false, message: "Project lifecycle permission is required." };
        if (!parsed.success) return { success: false, message: "Type ARCHIVE and provide an archive reason of 1–500 characters. Reload if the project state changed." };
        let outcome: Awaited<ReturnType<typeof repository.change>>;
        try {
            outcome = await repository.change(actor.userId, actor.roleId, parsed.data);
        } catch { return { success: false, uncertain: true, message: "The change could not be confirmed. Reload and verify before another attempt." }; }
        // The transaction has committed. Delivery errors cannot change its outcome or invite mutation retries.
        if (outcome === "saved" && parsed.data.archive) {
            let notified = false;
            try { notified = await notifyArchived(parsed.data.paperId); } catch { /* Best-effort delivery after commit. */ }
            return { success: true, notificationWarning: !notified, message: notified ? "Project archived for the group."
                : "Project archived for the group. Some notifications could not be delivered. The archive is saved; do not archive again." };
        }
        return { success: outcome === "saved" || outcome === "unchanged", message: outcome === "unchanged" ? "Project already has this archive state." : outcome === "saved" ? "Project restored."
                : outcome === "pending" ? "Finish or cancel the open PDF upload before archiving."
                    : outcome === "ineligible" ? "Only Draft or Approved projects without a pending manuscript review may be archived."
                        : outcome === "stale" ? "This project changed. Reload and review its current state." : "Current Group Leader permission is required; the Main Adviser may restore projects." };
    };
}
export const changeProjectArchive = createProjectArchiveService(createProjectArchiveRepository(db));
