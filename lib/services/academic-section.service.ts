import "server-only";
import { getSession } from "@/lib/auth/session";
import { ROLE_IDS } from "@/lib/auth/roles";
import * as repository from "@/lib/repositories/academic-section.repository";
import { academicSectionSchema, academicCorrectionSchema, academicStatusSchema,
    studentAcademicSelectionSchema, adminAcademicAssignmentSchema } from "@/lib/validations/academic-section";
import type { z } from "zod";

const denied = { success: false, message: "Academic information is unavailable for this account." } as const;
const messages: Record<string, string> = {
    denied: denied.message,
    missing: "Academic section not found. Refresh the directory.",
    "not-student": "Academic affiliation is available only for existing Student accounts.",
    "already-assigned": "Your academic affiliation is already assigned. Contact Admin for a correction or clearing.",
    "inactive-section": "Choose an existing active academic section.",
    "cohort-protected": "A referenced section cannot change school year. Create a new section for the new cohort.",
};

async function mutate<T>(roleId: number, schema: z.ZodType<T>, input: unknown,
    operation: (actorId: number, data: T) => Promise<{ kind: string }>) {
    try {
        const session = await getSession();
        if (!session || session.roleId !== roleId) return denied;
        const parsed = schema.safeParse(input);
        if (!parsed.success) return { success: false, message: "Invalid academic details. Check the labels, consecutive school years and selected account/section." };
        const result = await operation(session.userId, parsed.data);
        if (result.kind === "saved" || result.kind === "unchanged")
            return { success: true, message: result.kind === "saved" ? "Academic information saved." : "No academic changes were needed." };
        return { success: false, message: messages[result.kind] ?? denied.message };
    } catch {
        // Do not leak SQL, labels, credentials or uncertain commit details to callers.
        return { success: false, message: "The academic update could not be confirmed. Refresh and verify before retrying. Duplicate sections, including inactive sections, are not allowed." };
    }
}

export async function getAcademicSectionDirectory() {
    try {
        const session = await getSession();
        if (!session || session.roleId !== ROLE_IDS.ADMIN) return denied;
        const data = await repository.readAcademicSectionsForAdmin(session.userId);
        return data === null ? denied : { success: true, data };
    } catch { return denied; }
}

export async function getOwnAcademicAffiliation() {
    try {
        const session = await getSession();
        if (!session || session.roleId !== ROLE_IDS.STUDENT) return denied;
        const data = await repository.readOwnAcademicAffiliation(session.userId);
        return data === null ? denied : { success: true, data };
    } catch { return denied; }
}

export async function createAcademicSection(input: unknown) {
    return mutate(ROLE_IDS.ADMIN, academicSectionSchema, input, repository.createAcademicSection);
}
export async function correctAcademicSection(input: unknown) {
    return mutate(ROLE_IDS.ADMIN, academicCorrectionSchema, input, repository.correctAcademicSection);
}
export async function setAcademicSectionActive(input: unknown) {
    return mutate(ROLE_IDS.ADMIN, academicStatusSchema, input,
        (actorId, data) => repository.setAcademicSectionActive(actorId, data.id, data.isActive));
}
export async function selectOwnAcademicSection(input: unknown) {
    return mutate(ROLE_IDS.STUDENT, studentAcademicSelectionSchema, input,
        (actorId, data) => repository.assignAcademicAffiliation(actorId, data.sectionId, { mode: "self" }));
}
export async function setStudentAcademicAffiliation(input: unknown) {
    return mutate(ROLE_IDS.ADMIN, adminAcademicAssignmentSchema, input,
        (actorId, data) => repository.assignAcademicAffiliation(actorId, data.sectionId, { mode: "admin", userId: data.userId }));
}
