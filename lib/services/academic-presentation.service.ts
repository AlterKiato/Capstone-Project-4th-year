import "server-only";
import { db } from "@/lib/db";
import { getCurrentAccount } from "@/lib/auth/current-account";
import { academicResultProjectSchema } from "@/lib/academic-results";
import { createAcademicPresentationRepository } from "@/lib/repositories/academic-presentation.repository";
import { presentAcademicStatus } from "@/lib/academic-presentation";
export function createAcademicPresentationService(repository = createAcademicPresentationRepository(db), account = getCurrentAccount) {
    return { async read(raw: unknown) {
        const parsed = academicResultProjectSchema.safeParse(raw), actor = await account();
        if (!parsed.success || !actor || ![1, 2, 3].includes(actor.roleId)) return null;
        try {
            const data = await repository.read(actor.userId, actor.roleId, parsed.data);
            return data ? presentAcademicStatus(data) : null;
        } catch { return null; }
    } };
}
export const readAcademicPresentation = createAcademicPresentationService().read;
