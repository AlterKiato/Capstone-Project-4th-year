import "server-only";
import { getCurrentMainAdviser } from "@/lib/auth/main-adviser";
import { ROLE_IDS } from "@/lib/auth/roles";
import { db } from "@/lib/db";
import { createResearchMilestoneTemplateRepository } from "@/lib/repositories/research-milestone-template.repository";
import { milestoneTemplateMutationSchema, milestoneTemplateDraftSchema } from "@/lib/validations/research-milestone-template";
import { TRACKER_IMPORT_MAX_ROWS, type ImportedRequirement, type TrackerImportResult } from "@/lib/research-tracker-import/types";
import { z } from "zod";

export function createResearchMilestoneTemplateService(repository: ReturnType<typeof createResearchMilestoneTemplateRepository>, account = getCurrentMainAdviser, activationReady = false) {
    return {
        // Server-only entry point called after workbook/token verification, never
        // exposed through the general template mutation action.
        async replaceFromWorkbook(input: { actorId: number; templateId: number; revision: number; schoolYear: string;
            existingCount: number; replacement: boolean; requirements: ImportedRequirement[]; sha256: string }): Promise<TrackerImportResult> {
            const stale = { success: false as const, message: "The Draft or your authority changed. Reload and preview the workbook again." };
            try {
                const actor = await account();
                if (!actor || actor.roleId !== ROLE_IDS.ADVISER || actor.userId !== input.actorId) return stale;
                return await repository.withOwner(actor.userId, async scope => {
                    const row = await scope.read(input.templateId);
                    if (!row || row.lifecycleState !== "Draft" || row.revision !== input.revision || row.schoolYear !== input.schoolYear ||
                        row.requirements.length !== input.existingCount || input.replacement !== (row.requirements.length > 0)) return stale;
                    const draft = milestoneTemplateDraftSchema.safeParse({ name: row.name, schoolYear: row.schoolYear, requirements: input.requirements });
                    if (!draft.success || !draft.data.requirements.length || draft.data.requirements.length > TRACKER_IMPORT_MAX_ROWS ||
                        new Set(draft.data.requirements.map(r => r.displaySequence)).size !== draft.data.requirements.length)
                        return { success: false as const, message: "Correct all workbook requirements and preview again." };
                    const saved = await scope.update(row, draft.data);
                    await scope.log("Research Milestone Template Requirements Imported", saved.id,
                        `revision ${row.revision} -> ${saved.revision}; ${input.replacement ? "replacement" : "initial import"}; previous ${row.requirements.length}; imported ${draft.data.requirements.length}; workbook SHA-256 ${input.sha256}`);
                    return { success: true as const, message: `${draft.data.requirements.length} requirements imported. Reload the Draft to inspect and edit them.` };
                }) ?? stale;
            } catch { return { success: false, uncertain: true, message: "The import outcome could not be confirmed. Reload the Draft and inspect its requirements and Activity Log before deliberately retrying." }; }
        },
        async read(input: unknown) {
            try {
                const actor = await account();
                const parsed = z.object({ page: z.number().int().min(1).max(10000).default(1), templateId: z.number().int().positive().max(2147483647).optional() }).strict().safeParse(input);
                if (!actor || actor.roleId !== ROLE_IDS.ADVISER || !parsed.success) return { success: false as const, message: "Milestone templates are unavailable." };
                const data = await repository.list(actor.userId, parsed.data.page, parsed.data.templateId);
                return data ? { success: true as const, data } : { success: false as const, message: "Milestone templates are unavailable." };
            } catch { return { success: false as const, message: "Templates could not be loaded. Reload to try again." }; }
        },
        async mutate(input: unknown) {
            try {
                const actor = await account();
                if (!actor || actor.roleId !== ROLE_IDS.ADVISER) return { success: false, message: "Milestone templates are unavailable for this account." };
                const parsed = milestoneTemplateMutationSchema.safeParse(input);
                if (!parsed.success) return { success: false, message: "Check the template name, school year and requirements." };
                const data = parsed.data;
                // Fixed release guard, not an environment flag. RT-B must deliberately remove
                // this boundary only with compatible consumers and old writable releases excluded.
                if (data.operation === "activate" && !activationReady) return { success: false, message: "Template activation is unavailable until the integrated Tracker release." };
                return await repository.withOwner(actor.userId, async scope => {
                    if (data.operation === "create") {
                        const saved = await scope.create(data.draft);
                        await scope.log("Research Milestone Template Created", saved.id, `name ${saved.name}; ${data.draft.requirements.length} draft requirements`);
                        return { success: true, message: "Draft template created.", data: saved };
                    }
                    const row = await scope.read(data.templateId);
                    if (!row) return { success: false, message: "Milestone template not found." };
                    if (row.revision !== data.expectedRevision) return { success: false, message: "This template changed. Reload it before trying again." };
                    if (data.operation === "update") {
                        if (row.lifecycleState !== "Draft") return { success: false, message: "Activated and historical requirements are immutable." };
                        const saved = await scope.update(row, data.draft);
                        await scope.log("Research Milestone Template Updated", saved.id, `revision ${row.revision} -> ${saved.revision}`);
                        return { success: true, message: "Draft template saved.", data: saved };
                    }
                    if (data.operation === "activate") {
                        const saved = await scope.activate(row);
                        await scope.log("Research Milestone Template Activated", saved.id, `revision ${row.revision} -> ${saved.revision}; global active template`);
                        return { success: true, message: "Template activated.", data: saved };
                    }
                    const saved = await scope.revise(row);
                    await scope.log("Research Milestone Template Revision Created", saved.id, `new draft from template ${row.id}`);
                    return { success: true, message: "New draft revision created.", data: saved };
                }) ?? { success: false, message: "Milestone templates are unavailable for this account." };
            } catch (error) {
                const message = error instanceof Error && ["An empty template cannot be activated.", "Only draft templates can be activated."].includes(error.message)
                    ? error.message : "The template change could not be confirmed. Reload and check the saved template.";
                return { success: false, message };
            }
        },
    };
}

const service = createResearchMilestoneTemplateService(createResearchMilestoneTemplateRepository(db));
export const mutateResearchMilestoneTemplate = service.mutate;
export const readResearchMilestoneTemplates = service.read;
export const replaceDraftFromWorkbook = service.replaceFromWorkbook;
