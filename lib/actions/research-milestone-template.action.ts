"use server";
import { revalidatePath } from "next/cache";
import { mutateResearchMilestoneTemplate, readResearchMilestoneTemplates } from "@/lib/services/research-milestone-template.service";

export async function readResearchMilestoneTemplatesAction(input: unknown) { return readResearchMilestoneTemplates(input); }

export async function mutateResearchMilestoneTemplateAction(input: unknown) {
    const result = await mutateResearchMilestoneTemplate(input);
    if (result.success) {
        try {
            revalidatePath("/dashboard/adviser/groups");
            revalidatePath("/dashboard/adviser/tracker");
        } catch {
            return { ...result, message: "Template saved. Reload to see the saved state." };
        }
    }
    return result;
}
