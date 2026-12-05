import "server-only";
import { db } from "@/lib/db";
import { getCurrentMainAdviser } from "@/lib/auth/main-adviser";
import { academicResultProjectSchema } from "@/lib/academic-results";
import { clearanceGrantSchema } from "@/lib/research-clearance";
import { academicClearanceEligibility } from "@/lib/academic-clearance";
import { createAcademicResultRepository } from "@/lib/repositories/academic-result.repository";
import { readAcademicClearanceEvidence } from "@/lib/repositories/academic-clearance.repository";
import { readResearchClearances, insertResearchClearance } from "@/lib/repositories/research-clearance.repository";

export function createResearchClearanceService(repository = createAcademicResultRepository(db), account = getCurrentMainAdviser,
    persistence = { readResearchClearances, insertResearchClearance, readAcademicClearanceEvidence }) {
    const denied = { success: false as const, message: "Current Main Research Adviser permission and an available project are required." };
    return {
        async read(raw: unknown) {
            const parsed = academicResultProjectSchema.safeParse(raw), actor = await account();
            if (!parsed.success || !actor || actor.roleId !== 2) return denied;
            try {
                return await repository.withMain(actor.userId, parsed.data, async scope => {
                    const academic = await scope.read();
                    const eligibility = academicClearanceEligibility(academic.current, await persistence.readAcademicClearanceEvidence(scope.transaction, parsed.data, academic.archived));
                    const history = await persistence.readResearchClearances(scope.transaction, parsed.data);
                    return { success: true as const, data: { eligibility, history, current: history.find(row => !row.invalidatedAt) ?? null } };
                }) ?? denied;
            } catch { return { success: false as const, message: "Clearance status could not be loaded. Reload before making a decision." }; }
        },
        async grant(raw: unknown) {
            const parsed = clearanceGrantSchema.safeParse(raw), actor = await account();
            if (!actor || actor.roleId !== 2) return denied;
            if (!parsed.success) return { success: false as const, message: "Confirm external academic conditions and verified physical approvals, and enter clearance remarks (1–4,000 characters)." };
            let attempted = false;
            try {
                return await repository.withMain(actor.userId, parsed.data.paperId, async scope => {
                    const academic = await scope.read();
                    const eligibility = academicClearanceEligibility(academic.current, await persistence.readAcademicClearanceEvidence(scope.transaction, parsed.data.paperId, academic.archived));
                    const history = await persistence.readResearchClearances(scope.transaction, parsed.data.paperId);
                    if (history.some(row => !row.invalidatedAt) || (history[0]?.id ?? null) !== parsed.data.expectedLatestId)
                        return { success: false as const, message: "Clearance history changed or a valid clearance already exists. Reload and verify it." };
                    if (!eligibility.eligible || eligibility.finalManuscript?.id !== parsed.data.submissionId || eligibility.academicResultId !== parsed.data.academicResultId)
                        return { success: false as const, message: "Current prerequisites or manuscript/result identity changed. Reload and resolve the remaining conditions." };
                    attempted = true;
                    const id = await persistence.insertResearchClearance(scope.transaction, parsed.data, actor.userId);
                    return { success: true as const, message: "Final Research Clearance and Final Paper Approval granted. Publication remains an Admin decision.", id };
                }) ?? denied;
            } catch { return { success: false as const, uncertain: attempted,
                message: attempted ? "Clearance could not be confirmed. Reload and check its history before another attempt." : "Clearance could not be checked. Reload before trying again." }; }
        },
    };
}
const service = createResearchClearanceService();
export const readFinalResearchClearance = service.read;
export const grantFinalResearchClearance = service.grant;
