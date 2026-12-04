"use server";
import { revalidatePath } from "next/cache";
import { changeProjectArchive } from "@/lib/services/project-archive.service";
export async function changeProjectArchiveAction(input: unknown) {
    const result = await changeProjectArchive(input);
    if (result.success) revalidatePath("/dashboard", "layout");
    return result;
}
