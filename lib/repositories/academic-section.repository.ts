import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { academicSections, activityLogs, users } from "@/db/schema";
import { ROLE_IDS } from "@/lib/auth/roles";
import { isStudentVerificationPending } from "@/lib/auth/student-verification";
import type { AcademicSectionInput, AcademicCorrectionInput } from "@/lib/validations/academic-section";

export type AcademicImportCandidate = AcademicSectionInput & { rowNumber: number };
async function matchAcademicImportRows(tx: Transaction, inputs: AcademicImportCandidate[]) {
    if (!inputs.length) return [];
    // PostgreSQL lower(), just like the unique index; avoid JS/DB locale differences.
    const source = sql`(values ${sql.join(inputs.map(input => sql`(${input.rowNumber}::int, ${input.schoolYear}::text, ${input.strand}::text, ${input.section}::text)`), sql`, `)}) as input(row_number, school_year, strand, section)`;
    return tx.select({ rowNumber: sql<number>`input.row_number`,
        normalizedKey: sql<string>`json_build_array(input.school_year, lower(input.strand), lower(input.section))::text`,
        existingId: academicSections.id, isActive: academicSections.isActive,
    }).from(source).leftJoin(academicSections, and(
        sql`${academicSections.schoolYear} = input.school_year`,
        sql`lower(${academicSections.strand}) = lower(input.strand)`,
        sql`lower(${academicSections.section}) = lower(input.section)`,
    )).orderBy(sql`input.row_number`);
}

export async function previewAcademicSectionImport(actorId: number, inputs: AcademicImportCandidate[]) {
    return db.transaction(async tx => {
        const [actor] = await tx.select(accountColumns).from(users).where(eq(users.id, actorId)).for("share");
        if (!activeActor(actor, ROLE_IDS.ADMIN)) return null;
        return matchAcademicImportRows(tx, inputs);
    });
}

export async function importAcademicSections(actorId: number, inputs: AcademicImportCandidate[]) {
    return db.transaction(async tx => {
        const [actor] = await lockAccounts(tx, [actorId]);
        if (!activeActor(actor, ROLE_IDS.ADMIN)) return null;
        const matches = await matchAcademicImportRows(tx, inputs);
        const seen = new Set<string>();
        const eligible = matches.filter(match => {
            if (match.existingId !== null || seen.has(match.normalizedKey)) return false;
            seen.add(match.normalizedKey);
            return true;
        }).sort((a, b) => a.normalizedKey < b.normalizedKey ? -1 : a.normalizedKey > b.normalizedKey ? 1 : 0);
        if (!eligible.length) return 0;
        const byRow = new Map(inputs.map(input => [input.rowNumber, input]));
        const inserted = await tx.insert(academicSections).values(eligible.map(match => {
            const input = byRow.get(match.rowNumber)!;
            return { schoolYear: input.schoolYear, strand: input.strand, section: input.section, isActive: true };
        })).onConflictDoNothing().returning({ id: academicSections.id });
        if (inserted.length) await tx.insert(activityLogs).values(inserted.map(section => ({
            userId: actorId, action: "Academic Section Created", description: `Academic section ${section.id}; created.`,
        })));
        return inserted.length;
    });
}

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
const accountColumns = { id: users.id, roleId: users.roleId, isActive: users.isActive,
    academicSectionId: users.academicSectionId, emailVerificationRequired: users.emailVerificationRequired,
    emailVerifiedAt: users.emailVerifiedAt };
const sectionOrder = [asc(academicSections.schoolYear), asc(academicSections.strand), asc(academicSections.section), asc(academicSections.id)];

/** Account locks ascending -> section. Never acquire an account after a section. */
async function lockAccounts(tx: Transaction, ids: number[]) {
    return tx.select(accountColumns).from(users).where(inArray(users.id, [...new Set(ids)]))
        .orderBy(asc(users.id)).for("update");
}
function activeActor(account: typeof users.$inferSelect | undefined | Pick<typeof users.$inferSelect,
    "isActive" | "roleId" | "emailVerificationRequired" | "emailVerifiedAt">, roleId: number) {
    return account?.isActive && account.roleId === roleId && !isStudentVerificationPending(account);
}
async function audit(tx: Transaction, actorId: number, action: string, description: string) {
    await tx.insert(activityLogs).values({ userId: actorId, action, description });
}

export async function readAcademicSectionsForAdmin(actorId: number) {
    return db.transaction(async tx => {
        const [actor] = await tx.select(accountColumns).from(users).where(eq(users.id, actorId)).for("share");
        if (!activeActor(actor, ROLE_IDS.ADMIN)) return null;
        return tx.select().from(academicSections).orderBy(...sectionOrder);
    });
}

export async function readOwnAcademicAffiliation(actorId: number) {
    return db.transaction(async tx => {
        const [actor] = await tx.select(accountColumns).from(users).where(eq(users.id, actorId)).for("share");
        if (!activeActor(actor, ROLE_IDS.STUDENT)) return null;
        const [affiliation] = actor.academicSectionId === null ? [] : await tx.select().from(academicSections)
            .where(eq(academicSections.id, actor.academicSectionId));
        const options = actor.academicSectionId === null ? await tx.select().from(academicSections)
            .where(eq(academicSections.isActive, true)).orderBy(...sectionOrder) : [];
        return { affiliation: affiliation ?? null, options };
    });
}

export async function createAcademicSection(actorId: number, input: AcademicSectionInput) {
    return db.transaction(async tx => {
        const [actor] = await lockAccounts(tx, [actorId]);
        if (!activeActor(actor, ROLE_IDS.ADMIN)) return { kind: "denied" } as const;
        const [section] = await tx.insert(academicSections).values(input).returning({ id: academicSections.id });
        await audit(tx, actorId, "Academic Section Created", `Academic section ${section.id}; created.`);
        return { kind: "saved", id: section.id } as const;
    });
}

export async function correctAcademicSection(actorId: number, input: AcademicCorrectionInput) {
    return db.transaction(async tx => {
        const [actor] = await lockAccounts(tx, [actorId]);
        if (!activeActor(actor, ROLE_IDS.ADMIN)) return { kind: "denied" } as const;
        const [previous] = await tx.select().from(academicSections).where(eq(academicSections.id, input.id)).for("update");
        if (!previous) return { kind: "missing" } as const;
        const [reference] = await tx.select({ id: users.id }).from(users).where(eq(users.academicSectionId, input.id)).limit(1);
        if (reference && previous.schoolYear !== input.schoolYear) return { kind: "cohort-protected" } as const;
        const labels = { strand: input.strand, section: input.section, schoolYear: input.schoolYear };
        if (previous.strand === labels.strand && previous.section === labels.section && previous.schoolYear === labels.schoolYear)
            return { kind: "unchanged" } as const;
        await tx.update(academicSections).set({ ...labels, updatedAt: new Date() }).where(eq(academicSections.id, input.id));
        await audit(tx, actorId, "Academic Section Labels Corrected", `Academic section ${input.id}; labels corrected.`);
        // Free text is retained for audit evidence, deliberately withheld from history/export projections.
        await audit(tx, actorId, "Academic Section Correction Evidence", JSON.stringify({ sectionId: input.id,
            previous: { strand: previous.strand, section: previous.section, schoolYear: previous.schoolYear },
            next: labels, reason: input.correctionReason }));
        return { kind: "saved", id: input.id } as const;
    });
}

export async function setAcademicSectionActive(actorId: number, id: number, isActive: boolean) {
    return db.transaction(async tx => {
        const [actor] = await lockAccounts(tx, [actorId]);
        if (!activeActor(actor, ROLE_IDS.ADMIN)) return { kind: "denied" } as const;
        const [section] = await tx.select().from(academicSections).where(eq(academicSections.id, id)).for("update");
        if (!section) return { kind: "missing" } as const;
        if (section.isActive === isActive) return { kind: "unchanged" } as const;
        await tx.update(academicSections).set({ isActive, updatedAt: new Date() }).where(eq(academicSections.id, id));
        await audit(tx, actorId, isActive ? "Academic Section Reactivated" : "Academic Section Deactivated",
            `Academic section ${id}; active ${section.isActive} -> ${isActive}.`);
        return { kind: "saved", id } as const;
    });
}

export async function assignAcademicAffiliation(actorId: number, sectionId: number | null,
    request: { mode: "self" } | { mode: "admin"; userId: number }) {
    // Self-service has no client-selected account or role.
    const userId = request.mode === "self" ? actorId : request.userId;
    return db.transaction(async tx => {
        const accounts = await lockAccounts(tx, [actorId, userId]);
        const actor = accounts.find(account => account.id === actorId);
        if (!activeActor(actor, request.mode === "self" ? ROLE_IDS.STUDENT : ROLE_IDS.ADMIN))
            return { kind: "denied" } as const;
        const target = accounts.find(account => account.id === userId);
        if (!target || target.roleId !== ROLE_IDS.STUDENT) return { kind: "not-student" } as const;
        if (request.mode === "self" && (target.academicSectionId !== null || sectionId === null))
            return { kind: "already-assigned" } as const;
        if (sectionId !== null) {
            // SHARE conflicts with deactivation/correction UPDATE; retained until commit.
            const [section] = await tx.select({ isActive: academicSections.isActive }).from(academicSections)
                .where(eq(academicSections.id, sectionId)).for("share");
            if (!section?.isActive) return { kind: "inactive-section" } as const;
        }
        if (target.academicSectionId === sectionId) return { kind: "unchanged" } as const;
        // Keep account freshness/authentication independent of informational affiliation.
        await tx.update(users).set({ academicSectionId: sectionId }).where(and(eq(users.id, userId), eq(users.roleId, ROLE_IDS.STUDENT)));
        await audit(tx, actorId, "Student Academic Affiliation Changed",
            `Student ${userId}; academic section ${target.academicSectionId ?? "none"} -> ${sectionId ?? "none"}; source ${request.mode}.`);
        return { kind: "saved" } as const;
    });
}
