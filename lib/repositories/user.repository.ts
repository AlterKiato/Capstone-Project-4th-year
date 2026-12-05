import { reconcileAccountMessageReaders } from "./group-message-read-state.repository";
// Database layer, can do CRUD only

import { db } from "@/lib/db";
import { academicSections, activityLogs, mainAdviserDesignation, users } from "@/db/schema";
import { researchAdviserDesignations } from "@/db/schema";
import { revokeResearchAdviser } from "./research-adviser.repository";
import { eq, desc, inArray, asc, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

// Explicit insert columns preserve managed-account defaults and legacy fields.
const legacyUserColumns = {
    id: users.id, firstName: users.firstName, lastName: users.lastName,
    email: users.email, password: users.password, roleId: users.roleId,
    emailVerificationRequired: users.emailVerificationRequired,
    profileImage: users.profileImage, isActive: users.isActive, lastLogin: users.lastLogin,
    createdAt: users.createdAt, updatedAt: users.updatedAt,
};
type LegacyUserInsert = Omit<typeof users.$inferInsert, "emailVerifiedAt" | "googleSubject" | "institutionConfirmedAt" | "institutionConfirmedBy">;

// Keep existing authentication usable before the separately authorized Google migration.
const existingUserColumns = { ...legacyUserColumns, emailVerifiedAt: users.emailVerifiedAt };

export async function findUserByEmail(email: string) {
    const [user] = await db.select(existingUserColumns).from(users).where(eq(users.email, email)).limit(1);
    return user;
}

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type UserExecutor = typeof db | DbTransaction;

export async function findUserById(id: number, executor: UserExecutor = db) {
    const [user] = await executor.select(existingUserColumns).from(users).where(eq(users.id, id)).limit(1);
    return user;
}

/** Match Admin mutation ordering: serialize current-account checks with revocation. */
export async function findUserByIdForUpdate(id: number, tx: DbTransaction) {
    const [account] = await tx.select({ roleId: users.roleId, isActive: users.isActive,
        emailVerificationRequired: users.emailVerificationRequired, emailVerifiedAt: users.emailVerifiedAt })
        .from(users).where(eq(users.id, id)).for("update");
    return account;
}

export async function findAllUsers() {
    const confirmingAdmin = alias(users, "confirming_admin");
    return db
        .select({
            id: users.id,
            firstName: users.firstName,
            lastName: users.lastName,
            email: users.email,
            emailVerifiedAt: users.emailVerifiedAt,
            institutionConfirmedAt: users.institutionConfirmedAt,
            institutionConfirmedBy: users.institutionConfirmedBy,
            institutionConfirmedByName: sql<string | null>`nullif(concat_ws(' ', ${confirmingAdmin.firstName}, ${confirmingAdmin.lastName}), '')`,
            academicSectionId: users.academicSectionId,
            academicAffiliation: { id: academicSections.id, strand: academicSections.strand,
                section: academicSections.section, schoolYear: academicSections.schoolYear, isActive: academicSections.isActive },
            roleId: users.roleId,
            profileImage: users.profileImage,
            isActive: users.isActive,
            lastLogin: users.lastLogin,
            createdAt: users.createdAt,
            updatedAt: users.updatedAt,
        })
        .from(users)
        .leftJoin(confirmingAdmin, eq(users.institutionConfirmedBy, confirmingAdmin.id))
        .leftJoin(academicSections, eq(users.academicSectionId, academicSections.id))
        .orderBy(desc(users.createdAt));
}

/** Informational Student metadata and its history always commit together. */
export async function updateInstitutionForAdmin(actorId: number, userId: number, confirmed: boolean) {
    return db.transaction(async tx => {
        const accounts = await tx.select({ id: users.id, roleId: users.roleId, isActive: users.isActive,
            institutionConfirmedAt: users.institutionConfirmedAt })
            .from(users).where(inArray(users.id, [actorId, userId])).orderBy(asc(users.id)).for("update");
        const actor = accounts.find(account => account.id === actorId);
        if (!actor?.isActive || actor.roleId !== 1) return { kind: "denied" } as const;
        const target = accounts.find(account => account.id === userId);
        if (!target) return { kind: "missing" } as const;
        if (target.roleId !== 3) return { kind: "not-student" } as const;
        if ((target.institutionConfirmedAt !== null) === confirmed) return { kind: "unchanged" } as const;
        // Leave authentication freshness and account eligibility untouched.
        await tx.update(users).set({ institutionConfirmedAt: confirmed ? new Date() : null,
            institutionConfirmedBy: confirmed ? actorId : null }).where(eq(users.id, userId));
        await tx.insert(activityLogs).values({ userId: actorId,
            action: confirmed ? "Institutional Affiliation Confirmed" : "Institutional Confirmation Revoked",
            description: `Student ${userId}; institutional confirmation ${confirmed ? "confirmed" : "revoked"}.` });
        return { kind: "updated" } as const;
    });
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
            ...(roleId !== 3 ? {
                institutionConfirmedAt: sql`case when ${users.roleId} = 3 then null else ${users.institutionConfirmedAt} end`,
                institutionConfirmedBy: sql`case when ${users.roleId} = 3 then null else ${users.institutionConfirmedBy} end`,
            } : {}),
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
        const accounts = await tx.select({ id: users.id, roleId: users.roleId, isActive: users.isActive,
            academicSectionId: users.academicSectionId })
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
        if (("isActive" in change && !change.isActive) || ("roleId" in change && change.roleId !== 2)) {
            const active = await tx.select({ id: researchAdviserDesignations.id }).from(researchAdviserDesignations)
                .where(sql`${researchAdviserDesignations.adviserId} = ${userId} and ${researchAdviserDesignations.revokedAt} is null`);
            for (const row of active) await revokeResearchAdviser(tx, actorId, row.id);
            if (active.length) await tx.update(mainAdviserDesignation).set({ revision: sql`${mainAdviserDesignation.revision} + 1`,
                updatedBy: actorId, updatedAt: new Date() }).where(eq(mainAdviserDesignation.id, 1));
        }
        const [updated] = await tx.update(users).set({ ...change, updatedAt: new Date(),
            ...("roleId" in change ? { academicSectionId: null } : {}),
            ...("roleId" in change && target.roleId === 3 && change.roleId !== 3
                ? { institutionConfirmedAt: null, institutionConfirmedBy: null } : {}),
        }).where(eq(users.id, userId))
            .returning({ id: users.id, firstName: users.firstName, lastName: users.lastName });
        if (updated && "roleId" in change && target.academicSectionId !== null)
            await tx.insert(activityLogs).values({ userId: actorId, action: "Student Academic Affiliation Changed",
                description: `Student ${userId}; academic section ${target.academicSectionId} -> none; source role-change.` });
        if (updated) await reconcileAccountMessageReaders(tx, userId);
        return updated ? { kind: "updated", user: updated } as const : { kind: "missing" } as const;
    });
}
