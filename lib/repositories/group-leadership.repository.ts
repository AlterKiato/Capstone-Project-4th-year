import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { activityLogs, groupMembers, researchGroups, users, mainAdviserDesignation } from "@/db/schema";
import { lockCurrentMainAdviser } from "./research-supervision.repository";
import { GROUP_PERMISSION_FIELDS, type GroupPermission } from "@/lib/validations/group-leadership";

/** Call only after the requesting member/Main has passed group authorization. */
export async function readGroupMainAdviserName() {
    const [row] = await db.select({ firstName: users.firstName, lastName: users.lastName }).from(mainAdviserDesignation)
        .innerJoin(users, eq(users.id, mainAdviserDesignation.mainAdviserId))
        .where(and(eq(mainAdviserDesignation.id, 1), eq(users.roleId, 2), eq(users.isActive, true)));
    return row ? `${row.firstName} ${row.lastName}`.trim() : "Not configured";
}

/** Account hints -> accounts ascending -> Main singleton (if applicable) -> group -> memberships.
 * Never discover and acquire another account lock after locking the group. Concurrent new
 * memberships outside the hints fail closed and require a refresh instead of a lock inversion.
 */
export async function withGroupLeadershipScope<T>(actorId: number, groupId: number, operation: (scope: GroupLeadershipScope) => Promise<T>) {
    return db.transaction(async tx => {
        await tx.execute(sql`set local lock_timeout = '3s'`);
        await tx.execute(sql`set local statement_timeout = '5s'`);
        const hints = await tx.select({ userId: groupMembers.userId }).from(groupMembers).where(eq(groupMembers.groupId, groupId));
        const accounts = await tx.select({ id: users.id, firstName: users.firstName, lastName: users.lastName, roleId: users.roleId, isActive: users.isActive,
            emailVerificationRequired: users.emailVerificationRequired, emailVerifiedAt: users.emailVerifiedAt }).from(users)
            .where(inArray(users.id, [...new Set([actorId, ...hints.map(m => m.userId)])])).orderBy(asc(users.id)).for("update");
        const actor = accounts.find(a => a.id === actorId);
        if (!actor?.isActive) return null;
        const isMain = actor.roleId === 2 && Boolean(await lockCurrentMainAdviser(tx, actorId));
        if (!isMain && actor.roleId !== 3) return null;
        const [group] = await tx.select().from(researchGroups).where(eq(researchGroups.id, groupId)).for("update");
        if (!group) return null;
        const members = await tx.select().from(groupMembers).where(eq(groupMembers.groupId, groupId)).orderBy(asc(groupMembers.id)).for("update");
        if (members.some(m => !accounts.some(a => a.id === m.userId))) return null;
        return operation({ actor, accounts, group, members, isMain,
            async leader(memberId) {
                const [saved] = await tx.update(researchGroups).set({ leaderMemberId: memberId, updatedAt: new Date() })
                    .where(eq(researchGroups.id, groupId)).returning({ id: researchGroups.id });
                if (!saved) throw new Error("Leadership change unconfirmed.");
            },
            async permission(memberId, permission, granted) {
                const [saved] = await tx.update(groupMembers).set({ [GROUP_PERMISSION_FIELDS[permission]]: granted })
                    .where(and(eq(groupMembers.id, memberId), eq(groupMembers.groupId, groupId))).returning({ id: groupMembers.id });
                if (!saved) throw new Error("Delegation change unconfirmed.");
            },
            async convert() {
                const [saved] = await tx.update(researchGroups).set({ permissionMode: "leader_managed", updatedAt: new Date() })
                    .where(and(eq(researchGroups.id, groupId), eq(researchGroups.permissionMode, "legacy"))).returning({ id: researchGroups.id });
                if (!saved) throw new Error("Group conversion unconfirmed.");
            },
            async audit(action, description) { await tx.insert(activityLogs).values({ userId: actorId, action, description }); },
        });
    });
}

type Account = Pick<typeof users.$inferSelect, "id" | "firstName" | "lastName" | "roleId" | "isActive" | "emailVerificationRequired" | "emailVerifiedAt">;
export type GroupLeadershipScope = {
    actor: Account; accounts: Account[]; group: typeof researchGroups.$inferSelect; members: (typeof groupMembers.$inferSelect)[]; isMain: boolean;
    leader(memberId: number | null): Promise<void>;
    permission(memberId: number, permission: GroupPermission, granted: boolean): Promise<void>;
    convert(): Promise<void>;
    audit(action: string, description: string): Promise<void>;
};
