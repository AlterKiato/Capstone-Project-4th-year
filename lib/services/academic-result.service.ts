import "server-only";
import { db } from "@/lib/db";
import { getCurrentMainAdviser } from "@/lib/auth/main-adviser";
import { createAcademicResultRepository } from "@/lib/repositories/academic-result.repository";
import { academicResultProjectSchema, academicResultSchema, academicResultTransition, AcademicResultConflict } from "@/lib/academic-results";

const denied = { success: false, message: "Current Main Research Adviser permission and an available project are required." } as const;
export function createAcademicResultService(repository: ReturnType<typeof createAcademicResultRepository>, account = getCurrentMainAdviser) {
    return {
        async read(raw: unknown) {
            const parsed = academicResultProjectSchema.safeParse(raw), actor = await account();
            if (!parsed.success || !actor || actor.roleId !== 2) return denied;
            try {
                return await repository.withMain(actor.userId, parsed.data, async scope => ({ success: true as const, data: await scope.read() })) ?? denied;
            } catch { return { success: false as const, message: "Academic results could not be loaded. Reload to try again." }; }
        },
        async record(raw: unknown) {
            const parsed = academicResultSchema.safeParse(raw), actor = await account();
            if (!actor || actor.roleId !== 2) return denied;
            if (!parsed.success) return { success: false as const, message: "Choose a valid submission, date, recommendation and remarks. Score must be pending or 0–100 with up to two decimal places." };
            try {
                return await repository.withMain(actor.userId, parsed.data.paperId, async scope => {
                    const view = await scope.read();
                    if (view.archived || !view.submissions.some(version => version.id === parsed.data.submissionId)) return denied;
                    const transition = academicResultTransition(view.current, parsed.data);
                    await scope.append(parsed.data, transition);
                    return { success: true as const, message: "Official academic result recorded. Previous results are preserved.", data: await scope.read() };
                }) ?? denied;
            } catch (error) {
                return { success: false as const, uncertain: !(error instanceof AcademicResultConflict),
                    message: error instanceof AcademicResultConflict ? error.message : "The academic result could not be confirmed. Reload and verify history before another attempt." };
            }
        },
    };
}
const service = createAcademicResultService(createAcademicResultRepository(db));
export const readAcademicResults = service.read;
export const recordAcademicResult = service.record;
