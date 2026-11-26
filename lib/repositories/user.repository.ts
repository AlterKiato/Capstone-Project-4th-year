import { reconcileAccountMessageReaders } from "./group-message-read-state.repository";
// Database layer, can do CRUD only

import { db } from "@/lib/db";
import { activityLogs, mainAdviserDesignation, users } from "@/db/schema";
import { eq, desc, inArray, asc, sql } from "drizzle-orm";

// Explicit insert columns preserve managed-account defaults and legacy fields.
const legacyUserColumns = {
    id: users.id, firstName: users.firstName, lastName: users.lastName,
    email: users.email, password: users.password, roleId: users.roleId,
    emailVerificationRequired: users.emailVerificationRequired,
    profileImage: users.profileImage, isActive: users.isActive, lastLogin: users.lastLogin,
    createdAt: users.createdAt, updatedAt: users.updatedAt,
};
type LegacyUserInsert = Omit<typeof users.$inferInsert, "emailVerifiedAt">;

export async function findUserByEmail(email: string) {
    return db.query.users.findFirst({
        where: eq(users.email, email),
    });
}

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function findUserById(id: number, executor: typeof db | DbTransaction = db) {
    return executor.query.users.findFirst({
        where: eq(users.id, id),
    });
}

/** Match Admin mutation ordering: serialize current-account checks with revocation. */
export async function findUserByIdForUpdate(id: number, tx: DbTransaction) {
    const [account] = await tx.select({ roleId: users.roleId, isActive: users.isActive,
        emailVerificationRequired: users.emailVerificationRequired, emailVerifiedAt: users.emailVerifiedAt })
        .from(users).where(eq(users.id, id)).for("update");
    return account;
}

export async function findAllUsers() {
    return db
        .select({
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
            emailVerifiedAt: users.emailVerifiedAt,
            roleId: users.roleId,
            profileImage: users.profileImage,
            isActive: users.isActive,
            lastLogin: users.lastLogin,
            createdAt: users.createdAt,
            updatedAt: users.updatedAt,
        })
        .from(users)
        .orderBy(desc(users.createdAt));
}

export async function createUser(
    data: LegacyUserInsert
) {
    return db.transaction(async tx => {
        const { id } = await insertLegacyUser(data, tx);
        const user = await findUserById(id, tx);
        if (!user) throw new Error("Account creation could not be confirmed.");
        return user;
    });
}

// Drizzle includes every table column even when .values() omits it. Use its
// parameterized SQL builder to keep managed creation off email verification timestamps.
async function insertLegacyUser(data: LegacyUserInsert, executor: DbTransaction) {
    const entries = Object.entries(legacyUserColumns);
    const values = entries.map(([key, column]) => {
        const value = data[key as keyof LegacyUserInsert];
        return value === undefined ? sql`default` : sql.param(value, column);
    });
    const [created] = await executor.execute<{ id: number }>(sql`insert into ${users}
        (${sql.join(entries.map(([, column]) => sql.identifier(column.name)), sql`, `)})
        values (${sql.join(values, sql`, `)}) returning ${users.id} as "id"`);
    if (!created) throw new Error("Account creation could not be confirmed.");
    return created;
}

/**
 * Updates the active status of a user.
 */
export async function updateUserStatus(
    userId: number,
    isActive: boolean
) {
    const [updatedUser] = await db
        .update(users)
        .set({
            isActive,
            updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning({
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
            roleId: users.roleId,
            isActive: users.isActive,
        });

    return updatedUser;
}

/**
 * Updates the role assigned to a user.
 */
export async function updateUserRole(
    userId: number,
    roleId: number
) {
    const [updatedUser] = await db
        .update(users)
        .set({
            roleId,
            updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning({
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
            roleId: users.roleId,
            isActive: users.isActive,
        });

    return updatedUser;
}

/**
 * Finds all users assigned to a specific role.
 */
export async function findUsersByRoleId(
    roleId: number
) {
    return await db
        .select(legacyUserColumns)
        .from(users)
        .where(
            eq(
                users.roleId,
                roleId
            )
        );
}
// Privileged creation locks and rechecks the acting Admin in the same transaction.
export async function createManagedUserForAdmin(data: LegacyUserInsert, actorId: number) {
    return db.transaction(async tx => {
        const [actor] = await tx.select({roleId: users.roleId, isActive: users.isActive}).from(users).where(eq(users.id, actorId)).for("update");
        if (!actor?.isActive || actor.roleId !== 1) return null;
        const created = await insertLegacyUser(data, tx);
        await tx.insert(activityLogs).values({ userId: actorId, action: "User Account Created",
            description: `User ${created.id}; role ${data.roleId}.` });
        return created;
    });
}

// Lock both accounts in ID order so actor deactivation or role changes cannot
// pass authorization and then race a privileged write.
export async function updateManagedUserForAdmin(actorId: number, userId: number, change: { roleId: number } | { isActive: boolean }) {
    return db.transaction(async tx => {
        const accounts = await tx.select({ id: users.id, roleId: users.roleId, isActive: users.isActive })
            .from(users).where(inArray(users.id, [actorId, userId])).orderBy(asc(users.id)).for("update");
        const actor = accounts.find(account => account.id === actorId);
        if (!actor?.isActive || actor.roleId !== 1 || actorId === userId) return { kind: "denied" } as const;
        const target = accounts.find(account => account.id === userId);
        if (!target) return { kind: "missing" } as const;
        // Designation writes take these locks in the same order. Missing schema/row
        // fails closed; a stale client cannot invalidate a concurrently selected Main.
        const [designation] = await tx.select({ mainAdviserId: mainAdviserDesignation.mainAdviserId })
            .from(mainAdviserDesignation).where(eq(mainAdviserDesignation.id, 1)).for("update");
        if (!designation) throw new Error("Main Adviser configuration unavailable.");
        if (designation.mainAdviserId === userId &&
            (("isActive" in change && !change.isActive) || ("roleId" in change && change.roleId !== 2)))
            return { kind: "main-adviser-protected" } as const;
        if (("roleId" in change && target.roleId === change.roleId) ||
            ("isActive" in change && target.isActive === change.isActive)) return { kind: "unchanged" } as const;
        const [updated] = await tx.update(users).set({ ...change, updatedAt: new Date() }).where(eq(users.id, userId))
            .returning({ id: users.id, firstName: users.firstName, lastName: users.lastName });
        if (updated) await reconcileAccountMessageReaders(tx, userId);
        return updated ? { kind: "updated", user: updated } as const : { kind: "missing" } as const;
    });
}
