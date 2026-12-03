import "server-only";
import { getCurrentMainAdviser } from "@/lib/auth/main-adviser";
import { ROLE_IDS } from "@/lib/auth/roles";
import { db } from "@/lib/db";
import { createResearchMilestoneTemplateRepository } from "@/lib/repositories/research-milestone-template.repository";
import { milestoneTemplateMutationSchema, milestoneTemplateDraftSchema } from "@/lib/validations/research-milestone-template";
import { TRACKER_IMPORT_MAX_ROWS, type ImportedRequirement, type TrackerImportResult } from "@/lib/research-tracker-import/types";
import { z } from "zod";
import { localTrackerActivationConfigured } from "@/lib/research-tracker-activation";

type ActivationScope = { localActivationReady(): Promise<boolean> };
export function createResearchMilestoneTemplateService(repository: ReturnType<typeof createResearchMilestoneTemplateRepository>, account = getCurrentMainAdviser,
    activationReady: boolean | ((scope?: ActivationScope) => Promise<boolean>) = false) {
    async function canActivate(scope?: ActivationScope) {
        try { return typeof activationReady === "function" ? await activationReady(scope) : activationReady; }
        catch { return false; }
    }
    return {
        // Internal import entry point: exact signed workbook/metadata confirmation
        // is checked by research-tracker-import.service, never by a client flag.
        async createFromWorkbook(input: { actorId: number; name: string; schoolYear: string; requirements: ImportedRequirement[];
            sha256: string; requestId: string }): Promise<TrackerImportResult> {
            try {
                const actor = await account();
                if (!actor || actor.roleId !== ROLE_IDS.ADVISER || actor.userId !== input.actorId)
                    return { success: false, message: "Excel import requires the current active Main Research Adviser." };
                const draft = milestoneTemplateDraftSchema.safeParse({ name: input.name, schoolYear: input.schoolYear, requirements: input.requirements });
                if (!draft.success || !draft.data.requirements.length || draft.data.requirements.length > TRACKER_IMPORT_MAX_ROWS ||
                    !z.uuid().safeParse(input.requestId).success || !/^[a-f0-9]{64}$/.test(input.sha256) ||
                    new Set(draft.data.requirements.map(row => row.displaySequence)).size !== draft.data.requirements.length)
                    return { success: false, message: "Correct the template metadata and workbook requirements, then preview again." };
                return await repository.withOwner(actor.userId, async scope => {
                    if (await scope.importAlreadyProcessed(input.requestId))
                        return { success: false as const, message: "This import was already saved. Reload templates before starting another import." };
                    const saved = await scope.create(draft.data);
                    await scope.log("Research Milestone Template Created", saved.id,
                        `import request ${input.requestId}; ${draft.data.requirements.length} requirements; workbook SHA-256 ${input.sha256}`);
                    return { success: true as const, templateId: saved.id, message: "Draft template and imported requirements saved. Review before activation." };
                }) ?? { success: false, message: "Your Main Adviser authority changed. Reload and preview again." };
            } catch { return { success: false, uncertain: true, message: "The import outcome could not be confirmed. Reload templates and inspect the Activity Log before deliberately retrying." }; }
        },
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
                    return { success: true as const, templateId: saved.id, message: `${draft.data.requirements.length} requirements imported. Reload the Draft to inspect and edit them.` };
                }) ?? stale;
            } catch { return { success: false, uncertain: true, message: "The import outcome could not be confirmed. Reload the Draft and inspect its requirements and Activity Log before deliberately retrying." }; }
        },
        async read(input: unknown) {
            try {
                const actor = await account();
                const parsed = z.object({ page: z.number().int().min(1).max(10000).default(1), templateId: z.number().int().positive().max(2147483647).optional() }).strict().safeParse(input);
                if (!actor || actor.roleId !== ROLE_IDS.ADVISER || !parsed.success) return { success: false as const, message: "Milestone templates are unavailable." };
                const data = await repository.list(actor.userId, parsed.data.page, parsed.data.templateId);
                return data ? { success: true as const, data: { ...data, activationReady: await canActivate() } } : { success: false as const, message: "Milestone templates are unavailable." };
            } catch { return { success: false as const, message: "Templates could not be loaded. Reload to try again." }; }
        },
        async mutate(input: unknown) {
            try {
                const actor = await account();
                if (!actor || actor.roleId !== ROLE_IDS.ADVISER) return { success: false, message: "Milestone templates are unavailable for this account." };
                const parsed = milestoneTemplateMutationSchema.safeParse(input);
                if (!parsed.success) return { success: false, message: "Check the template name, school year and requirements." };
                const data = parsed.data;
                // The client cannot supply readiness. Hosted/default-off calls stop here;
                // configured local calls also prove identity/ledger inside withOwner below.
                if (data.operation === "activate" && activationReady === false) return { success: false, message: "Template activation is unavailable until the integrated Tracker release." };
                return await repository.withOwner(actor.userId, async scope => {
                    const row = await scope.read(data.templateId);
                    if (!row) return { success: false, message: "Milestone template not found." };
                    if (row.revision !== data.expectedRevision) return { success: false, message: "This template changed. Reload it before trying again." };
                    if (data.operation === "delete") {
                        if (row.lifecycleState !== "Draft") return { success: false, message: "Only Draft templates can be deleted." };
                        await scope.deleteDraft(row);
                        await scope.log("Research Milestone Template Deleted", row.id,
                            `Draft deleted; ${row.name}; ${row.schoolYear}; revision ${row.revision}; ${row.requirements.length} requirements`);
                        return { success: true, message: "Draft template deleted." };
                    }
                    if (data.operation === "update") {
                        if (row.lifecycleState !== "Draft") return { success: false, message: "Activated and historical requirements are immutable." };
                        const ids = data.draft.requirements.map(requirement => requirement.id);
                        if (new Set(ids).size !== ids.length || ids.some(id => !row.requirements.some(requirement => requirement.id === id)))
                            return { success: false, message: "Edit existing requirements only. Add requirements through Excel replacement." };
                        const saved = await scope.update(row, data.draft);
                        await scope.log("Research Milestone Template Updated", saved.id, `revision ${row.revision} -> ${saved.revision}`);
                        return { success: true, message: "Draft template saved.", data: saved };
                    }
                    if (data.operation === "activate") {
                        if (!await canActivate(scope)) return { success: false, message: "Template activation is unavailable. Reload and verify local Tracker readiness." };
                        const saved = await scope.activate(row);
                        await scope.log("Research Milestone Template Activated", saved.id, `revision ${row.revision} -> ${saved.revision}; global active template`);
                        return { success: true, message: "Template activated.", data: saved };
                    }
                    const saved = await scope.revise(row);
                    await scope.log("Research Milestone Template Revision Created", saved.id, `new draft from template ${row.id}`);
                    return { success: true, message: "New draft revision created.", data: saved };
                }) ?? { success: false, message: "Milestone templates are unavailable for this account." };
            } catch (error) {
                const message = error instanceof Error && ["An empty template cannot be activated.", "Only draft templates can be activated.",
                    "Only Draft templates can be deleted.", "This template is referenced by research records and cannot be deleted."].includes(error.message)
                    ? error.message : "The template change could not be confirmed. Reload and check the saved template.";
                return { success: false, message };
            }
        },
    };
}

const repository = createResearchMilestoneTemplateRepository(db);
const service = createResearchMilestoneTemplateService(repository, getCurrentMainAdviser,
    localTrackerActivationConfigured(process.env)
        ? async scope => localTrackerActivationConfigured(process.env) && await (scope ? scope.localActivationReady() : repository.localActivationReady())
        : false);
export const mutateResearchMilestoneTemplate = service.mutate;
export const readResearchMilestoneTemplates = service.read;
export const replaceDraftFromWorkbook = service.replaceFromWorkbook;
export const createDraftFromWorkbook = service.createFromWorkbook;
