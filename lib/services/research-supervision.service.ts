import "server-only";
import { getCurrentAccount } from "@/lib/auth/current-account";
import { ROLE_IDS } from "@/lib/auth/roles";
import { readMainAdviserConfiguration, replaceMainAdviserDesignation } from "@/lib/repositories/research-supervision.repository";
import { designateMainAdviserSchema } from "@/lib/validations/research-supervision";
import type { MainAdviserConfiguration, MainAdviserResult } from "@/types/research-supervision";
import { getCurrentMainAdviser } from "@/lib/auth/main-adviser";
import { bulkAssignResearchAdviserSchema, assignResearchAdviserSchema, designateResearchAdviserSchema } from "@/lib/validations/research-supervision";
import { assignGroupsResearchAdviser, readBulkResearchAdviserAssignments, assignGroupResearchAdviser, readGroupResearchAdviser, replaceResearchAdviser } from "@/lib/repositories/research-adviser.repository";
import { z } from "zod";
import { getCurrentReviewAdviser } from "@/lib/auth/research-adviser";
import { renameResearchGroup } from "@/lib/repositories/research-adviser.repository";

const renameGroupSchema = z.object({ groupId: z.number().int().positive().max(2147483647),
    expectedName: z.string().min(1).max(100), name: z.string().trim().min(1).max(100), confirmed: z.literal(true) }).strict();
export async function renameAdviserGroup(input: unknown): Promise<MainAdviserResult> {
    try {
        const actor = await getCurrentReviewAdviser(), parsed = renameGroupSchema.safeParse(input);
        if (!actor) return researchAdviserResult("denied");
        if (!parsed.success) return { success: false, kind: "validation", message: "Enter a group name up to 100 characters and confirm." };
        return researchAdviserResult((await renameResearchGroup(actor.userId, parsed.data.groupId, parsed.data.expectedName, parsed.data.name)).kind);
    } catch { return uncertainResearchAdviser; }
}

function researchAdviserResult(kind: string): MainAdviserResult {
    if (kind === "updated") return { success: true, kind: "success", message: "Research Adviser configuration saved." };
    if (kind === "unchanged") return { success: false, kind, message: "No change is needed. Reload the current configuration." };
    if (kind === "stale") return { success: false, kind, message: "The configuration changed. Reload before continuing." };
    if (kind === "ineligible") return { success: false, kind, message: "This account, designation or group is no longer eligible. Reload before continuing." };
    return { success: false, kind: "denied", message: "Current authority could not be verified." };
}
const uncertainResearchAdviser = { success: false, kind: "uncertain", uncertain: true,
    message: "The change could not be confirmed. Reload and verify its state before retrying." } as const;

export async function designateResearchAdviser(input: unknown): Promise<MainAdviserResult> {
    try {
        const actor = await getCurrentAccount();
        if (actor?.roleId !== ROLE_IDS.ADMIN) return researchAdviserResult("denied");
        const parsed = designateResearchAdviserSchema.safeParse(input);
        if (!parsed.success) return { success: false, kind: "validation", message: "Review and confirm a valid Research Adviser designation." };
        return researchAdviserResult((await replaceResearchAdviser(actor.userId, parsed.data)).kind);
    } catch { return uncertainResearchAdviser; }
}

export async function getGroupResearchAdviser(groupId: unknown) {
    try {
        const actor = await getCurrentMainAdviser();
        if (!actor || !z.number().int().positive().max(2147483647).safeParse(groupId).success) return null;
        return await readGroupResearchAdviser(actor.userId, groupId as number);
    } catch { return null; }
}

export async function assignResearchAdviser(input: unknown): Promise<MainAdviserResult> {
    try {
        const actor = await getCurrentMainAdviser();
        if (!actor) return researchAdviserResult("denied");
        const parsed = assignResearchAdviserSchema.safeParse(input);
        if (!parsed.success) return { success: false, kind: "validation", message: "Review and confirm a valid group assignment." };
        return researchAdviserResult((await assignGroupResearchAdviser(actor.userId, parsed.data)).kind);
    } catch { return uncertainResearchAdviser; }
}

const denied = { success: false, kind: "denied", message: "An active Admin account is required to manage the Main Research Adviser." } as const;

export async function getMainAdviserConfiguration(): Promise<{ success: boolean; data?: MainAdviserConfiguration; message: string }> {
    try {
        const actor = await getCurrentAccount();
        if (actor?.roleId !== ROLE_IDS.ADMIN) return denied;
        const data = await readMainAdviserConfiguration(actor.userId);
        return data ? { success: true, data, message: "" } : denied;
    } catch { return { success: false, message: "Main Research Adviser configuration is unavailable. Reload to try again." }; }
}

export async function designateMainAdviser(input: unknown): Promise<MainAdviserResult> {
    let attempted = false;
    try {
        const actor = await getCurrentAccount();
        if (actor?.roleId !== ROLE_IDS.ADMIN) return denied;
        const parsed = designateMainAdviserSchema.safeParse(input);
        if (!parsed.success) return { success: false, kind: "validation", message: "Select an eligible Adviser and confirm the designation." };
        attempted = true;
        const result = await replaceMainAdviserDesignation(actor.userId, parsed.data.mainAdviserId, parsed.data.expectedRevision);
        switch (result.kind) {
            case "denied": return denied;
            case "ineligible": return { success: false, kind: "ineligible", message: "The selected account must be an active Adviser. Refresh the directory." };
            case "stale": return { success: false, kind: "stale", message: "The Main Research Adviser designation changed. Refresh and review the current designation before trying again." };
            case "unchanged": return { success: false, kind: "unchanged", message: "This Adviser is already designated. Refresh to view the current designation." };
            case "updated": return { success: true, kind: "success", message: "Main Research Adviser designation saved." };
        }
    } catch {
        return attempted
            ? { success: false, kind: "uncertain", uncertain: true, message: "The designation could not be confirmed. Refresh and verify the current Main Research Adviser before retrying." }
            : { success: false, kind: "unavailable", message: "Main Research Adviser configuration is unavailable. Reload to try again." };
    }
}

export async function getBulkResearchAdviserAssignments() {
    try { const actor = await getCurrentMainAdviser(); return actor ? await readBulkResearchAdviserAssignments(actor.userId) : null; }
    catch { return null; }
}
export async function bulkAssignResearchAdviser(input: unknown): Promise<MainAdviserResult> {
    try {
        const actor = await getCurrentMainAdviser();
        if (!actor) return researchAdviserResult("denied");
        const parsed = bulkAssignResearchAdviserSchema.safeParse(input);
        if (!parsed.success) return { success: false, kind: "validation", message: "Select up to 200 distinct active groups and confirm the assignment." };
        const result = await assignGroupsResearchAdviser(actor.userId, parsed.data);
        return result.kind === "updated" ? { success: true, kind: "success", message: `${result.changed} group assignment(s) saved.` } : researchAdviserResult(result.kind);
    } catch { return uncertainResearchAdviser; }
}
