"use server";

import { revalidatePath } from "next/cache";
import { designateMainAdviser } from "@/lib/services/research-supervision.service";
import { bulkAssignResearchAdviser, getBulkResearchAdviserAssignments, designateResearchAdviser, assignResearchAdviser, getGroupResearchAdviser } from "@/lib/services/research-supervision.service";
import { renameAdviserGroup } from "@/lib/services/research-supervision.service";

export async function renameAdviserGroupAction(input: unknown) {
    const result = await renameAdviserGroup(input);
    if (result.success) { try { revalidatePath("/dashboard/adviser/groups"); } catch { /* Saved; reload if needed. */ } }
    return result;
}

export async function designateResearchAdviserAction(input: unknown) {
    const result = await designateResearchAdviser(input);
    if (result.success) { try { revalidatePath("/dashboard/admin/users"); revalidatePath("/dashboard/adviser/groups"); } catch { /* Saved; owner may reload. */ } }
    return result;
}
export async function getGroupResearchAdviserAction(groupId: unknown) { return getGroupResearchAdviser(groupId); }
export async function assignResearchAdviserAction(input: unknown) {
    const result = await assignResearchAdviser(input);
    if (result.success) { try { revalidatePath("/dashboard/adviser/groups"); } catch { /* Saved; owner may reload. */ } }
    return result;
}

export async function designateMainAdviserAction(input: unknown) {
    const result = await designateMainAdviser(input);
    if (result.success) {
        try { revalidatePath("/dashboard/admin/users"); }
        catch { return { ...result, message: "Main Research Adviser designation saved. Reload to view the current designation." }; }
    }
    return result;
}

export async function getBulkResearchAdviserAssignmentsAction() { return getBulkResearchAdviserAssignments(); }
export async function bulkAssignResearchAdviserAction(input: unknown) {
    const result = await bulkAssignResearchAdviser(input);
    if (result.success) { try { revalidatePath("/dashboard/adviser/groups"); } catch { /* Saved; reload if needed. */ } }
    return result;
}
