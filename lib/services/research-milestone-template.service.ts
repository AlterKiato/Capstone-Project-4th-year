import "server-only";
import { getCurrentMainAdviser } from "@/lib/auth/main-adviser";
import { ROLE_IDS } from "@/lib/auth/roles";
import { db } from "@/lib/db";
import { createResearchMilestoneTemplateRepository } from "@/lib/repositories/research-milestone-template.repository";
import { milestoneTemplateMutationSchema } from "@/lib/validations/research-milestone-template";

export function createResearchMilestoneTemplateService(repository: ReturnType<typeof createResearchMilestoneTemplateRepository>, account = getCurrentMainAdviser, activationReady = false) {
    return {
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
