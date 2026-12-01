"use server";
import { revalidatePath } from "next/cache";
import { mutateResearchMilestoneTemplate } from "@/lib/services/research-milestone-template.service";

export async function mutateResearchMilestoneTemplateAction(input: unknown) {
    const result = await mutateResearchMilestoneTemplate(input);
    if (result.success) {
        try {
            revalidatePath("/dashboard/adviser/groups");
        } catch {
            return { ...result, message: "Template saved. Reload to see the saved state." };
        }
    }
    return result;
}
