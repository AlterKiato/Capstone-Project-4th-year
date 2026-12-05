"use server";
import { revalidatePath } from "next/cache";
import { recordAcademicResult } from "@/lib/services/academic-result.service";
export async function recordAcademicResultAction(input: unknown) {
    const result = await recordAcademicResult(input);
    if (result.success) revalidatePath("/dashboard/adviser/submissions/[submissionId]", "page");
    return result;
}
