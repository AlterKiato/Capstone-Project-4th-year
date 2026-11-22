import {
    createActivityLog, readAdminActivityHistory,
} from "@/lib/repositories/activity-log.repository";
import { getCurrentAccount } from "@/lib/auth/current-account";
import { ROLE_IDS } from "@/lib/auth/roles";
import { ACTIVITY_MAX_PAGE, ACTIVITY_PAGE_SIZE, activityCategory, adminActivityQuerySchema, safeActivityDescription, safeActivityLabel, type AdminActivityResult } from "@/lib/validations/admin-activity";

/** Caller identity is never accepted in filter input; current authority is checked twice. */
export async function getAdminActivityLogs(input: unknown): Promise<AdminActivityResult> {
    const denied = { success: false, kind: "denied", message: "Activity history requires an active Admin account." } as const;
    try {
        const actor = await getCurrentAccount();
        if (!actor || actor.roleId !== ROLE_IDS.ADMIN || !Number.isSafeInteger(actor.userId) || actor.userId <= 0) return denied;
        const parsed = adminActivityQuerySchema.safeParse(input);
        if (!parsed.success) return { success: false, kind: "invalid", message: "Choose a valid page, category and search of at most 100 characters." };
        const history = await readAdminActivityHistory(actor.userId, parsed.data);
        const current = await getCurrentAccount();
        if (!history || !current || current.userId !== actor.userId || current.roleId !== ROLE_IDS.ADMIN) return denied;
        return { success: true, query: parsed.data, total: history.total,
            hasPrevious: parsed.data.page > 1,
            hasNext: parsed.data.page < ACTIVITY_MAX_PAGE && parsed.data.page * ACTIVITY_PAGE_SIZE < history.total,
            records: history.records.map(row => ({ id: row.id, actorId: row.actorId,
                actorName: safeActivityLabel(row.actorName, 160),
                action: safeActivityLabel(row.action, 100) ?? "Other recorded event",
                category: activityCategory(row.action), description: safeActivityDescription(row.action, row.description),
                recordedAt: row.recordedAt,
            })),
        };
    } catch { return { success: false, kind: "unavailable", message: "Activity history is unavailable. Refresh to try again." }; }
}

/**
 * Records a system activity.
 *
 * This service should be called after important
 * system actions are successfully completed.
 */
export async function logActivity(
    userId: number,
    action: string,
    description?: string
) {
    await createActivityLog({
        userId,
        action,
        description,
    });
}
