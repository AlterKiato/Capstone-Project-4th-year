"use server";
import { revalidatePath } from "next/cache";
import { previewTrackerImport, confirmTrackerImport } from "@/lib/services/research-tracker-import.service";
export async function previewTrackerImportAction(form: FormData) { return previewTrackerImport(form); }
export async function confirmTrackerImportAction(form: FormData) {
    const result = await confirmTrackerImport(form);
    if (result.success) {
        try { revalidatePath("/dashboard/adviser/tracker"); }
        catch { return { ...result, message: "Import saved. Reload the Draft to inspect its requirements." }; }
    }
    return result;
}
