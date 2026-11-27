import {
    createActivityLog, readAdminActivityHistory, recordAdminActivityExport,
} from "@/lib/repositories/activity-log.repository";
import { getCurrentAccount } from "@/lib/auth/current-account";
import { ROLE_IDS } from "@/lib/auth/roles";
import { ACTIVITY_MAX_PAGE, ACTIVITY_PAGE_SIZE, ACTIVITY_EXPORT_LIMITS, activityCategory, adminActivityQuerySchema, adminActivityExportSchema, safeActivityDescription, safeActivityLabel, type AdminActivityResult, type AdminActivityRecord } from "@/lib/validations/admin-activity";
import { currentReportAdmin } from "./admin-report.service";
import type { SuccessfulReport } from "@/lib/reporting/report-response";
import type { ActivityLogExportReport } from "@/lib/reporting/activity-log-export";

function safeRecords(records: Omit<AdminActivityRecord, "category">[]) {
    return records.map(row => ({ id: row.id, actorId: row.actorId,
        actorName: safeActivityLabel(row.actorName, 160),
        action: safeActivityLabel(row.action, 100) ?? "Other recorded event",
        category: activityCategory(row.action), description: safeActivityDescription(row.action, row.description),
        recordedAt: row.recordedAt,
    }));
}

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
            records: safeRecords(history.records),
        };
    } catch { return { success: false, kind: "unavailable", message: "Activity history is unavailable. Refresh to try again." }; }
}

export async function getAdminActivityExport(input: unknown) {
    try {
        const actor = await currentReportAdmin();
        if (!actor) return { ok: false, status: 403, message: "Activity log exports require an active Admin account." } as const;
        const parsed = adminActivityExportSchema.safeParse(input);
        if (!parsed.success) return { ok: false, status: 400, message: "Choose a valid export format, category and search." } as const;
        const { format, q, category } = parsed.data;
        const limit = ACTIVITY_EXPORT_LIMITS[format];
        const history = await readAdminActivityHistory(actor, { q, category, page: 1 }, limit);
        if (!history || await currentReportAdmin() !== actor) return { ok: false, status: 403, message: "Activity log exports require an active Admin account." } as const;
        if (history.overLimit) return { ok: false, status: 422, message: `This export exceeds ${limit.toLocaleString("en-PH")} records. Narrow the search or category filters and try again.` } as const;
        if (!history.total) return { ok: false, status: 422, message: "No activity records match the applied filters. Change the filters and try again." } as const;
        const report: ActivityLogExportReport = { reportType: "activity-log", title: "ThesiSHS AI - Admin Activity Logs",
            generatedAt: new Date().toISOString(), query: { q, category }, records: safeRecords(history.records) };
        return { ok: true, actor, format, report } as const;
    } catch { return { ok: false, status: 503, message: "Activity log export is unavailable. Try again." } as const; }
}

export async function recordActivityExportGeneration(result: SuccessfulReport) {
    if (result.report.reportType !== "activity-log" || result.format === "preview" || await currentReportAdmin() !== result.actor) return false;
    return recordAdminActivityExport(result.actor, result.format, result.report.records.length, result.report.query.category);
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
