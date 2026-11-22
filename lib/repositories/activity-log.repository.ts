import { db } from "@/lib/db";

import { activityLogs, users } from "@/db/schema";
import { and, count, desc, eq, ilike, inArray, notInArray, or, sql } from "drizzle-orm";
import { ROLE_IDS } from "@/lib/auth/roles";
import { ACTIVITY_ACTIONS, ACTIVITY_DESCRIPTION_RULES, ACTIVITY_PAGE_SIZE, KNOWN_ACTIVITY_ACTIONS, type AdminActivityQuery } from "@/lib/validations/admin-activity";

/** Read-only history; preserve recorded naive timestamp text without guessing its timezone. */
export async function readAdminActivityHistory(actorId: number, query: AdminActivityQuery) {
    return db.transaction(async tx => {
        const [admin] = await tx.select({ id: users.id }).from(users)
            .where(and(eq(users.id, actorId), eq(users.roleId, ROLE_IDS.ADMIN), eq(users.isActive, true)));
        if (!admin) return null;
        const category = query.category === "all" ? undefined : query.category === "other"
            ? notInArray(activityLogs.action, KNOWN_ACTIVITY_ACTIONS)
            : inArray(activityLogs.action, ACTIVITY_ACTIONS[query.category]);
        const pattern = `%${query.q.replace(/[\\%_]/g, "\\$&")}%`;
        const search = query.q ? or(ilike(activityLogs.action, pattern),
            ilike(sql<string>`concat_ws(' ', ${users.firstName}, ${users.lastName})`, pattern),
            ilike(sql<string>`${activityLogs.userId}::text`, pattern)) : undefined;
        const filter = and(category, search);
        const description = sql<string | null>`case ${sql.join(ACTIVITY_DESCRIPTION_RULES.map(rule =>
            sql`when ${inArray(activityLogs.action, rule.actions)} and ${activityLogs.description} ~ ${rule.pattern}
                then left(${activityLogs.description}, 400)`), sql` `)} else null end`;
        const records = await tx.select({ id: activityLogs.id, actorId: activityLogs.userId,
            actorName: sql<string | null>`nullif(trim(concat_ws(' ', ${users.firstName}, ${users.lastName})), '')`,
            action: activityLogs.action, description,
            recordedAt: sql<string>`to_char(${activityLogs.createdAt}, 'YYYY-MM-DD HH24:MI:SS.US')`,
        }).from(activityLogs).leftJoin(users, eq(users.id, activityLogs.userId)).where(filter)
            .orderBy(desc(activityLogs.createdAt), desc(activityLogs.id)).limit(ACTIVITY_PAGE_SIZE)
            .offset((query.page - 1) * ACTIVITY_PAGE_SIZE);
        const [total] = await tx.select({ count: count() }).from(activityLogs)
            .leftJoin(users, eq(users.id, activityLogs.userId)).where(filter);
        return { records, total: total.count };
    }, { isolationLevel: "repeatable read", accessMode: "read only" });
}

/**
 * Data required to create an activity log.
 */
export interface CreateActivityLogData {
    userId: number;

    action: string;

    description?: string;

    ipAddress?: string;
}

/**
 * Creates a new activity log record.
 */
export async function createActivityLog(
    data: CreateActivityLogData
) {
    const [activityLog] = await db
        .insert(activityLogs)
        .values({
            userId: data.userId,

            action: data.action,

            description: data.description,

            ipAddress: data.ipAddress,
        })
        .returning();

    return activityLog;
}
