import "server-only";
import { db } from "@/lib/db";
import { getCurrentMainAdviser } from "@/lib/auth/main-adviser";
import { academicResultProjectSchema } from "@/lib/academic-results";
import { academicClearanceEligibility } from "@/lib/academic-clearance";
import { createAcademicResultRepository } from "@/lib/repositories/academic-result.repository";
import { createAcademicClearanceRepository } from "@/lib/repositories/academic-clearance.repository";

export function createAcademicClearanceService(repository: ReturnType<typeof createAcademicClearanceRepository>, account = getCurrentMainAdviser) {
    return { async read(raw: unknown) {
        const parsed = academicResultProjectSchema.safeParse(raw), actor = await account();
        const denied = { success: false as const, message: "Current Main Research Adviser permission and an available project are required." };
        if (!parsed.success || !actor || actor.roleId !== 2) return denied;
        try {
            return await repository.withMain(actor.userId, parsed.data, async ({ academic, evidence }) => ({
                success: true as const, data: academicClearanceEligibility(academic.current, evidence),
            })) ?? denied;
        } catch { return { success: false as const, message: "Academic clearance eligibility could not be loaded. Reload to check current prerequisites." }; }
    } };
}
export const readAcademicClearanceEligibility = createAcademicClearanceService(createAcademicClearanceRepository(createAcademicResultRepository(db))).read;
