"use server";
import { revalidatePath } from "next/cache";
import { grantFinalResearchClearance } from "@/lib/services/research-clearance.service";
export async function grantFinalResearchClearanceAction(input: unknown) {
    const result = await grantFinalResearchClearance(input);
    if (result.success) {
        revalidatePath("/dashboard/adviser/submissions/[submissionId]", "page");
        revalidatePath("/dashboard/admin/repository");
    }
    return result;
}
