import "server-only";
import { getCurrentAccount } from "./current-account";
import { findCurrentResearchAdviser, hasAssignedResearchGroupScope } from "@/lib/repositories/research-adviser.repository";
import { getCurrentMainAdviser } from "./main-adviser";

/** Entry to review workspaces only; every resource read/write independently checks group scope. */
export async function getCurrentReviewAdviser(expectedUserId?: number) {
    return await getCurrentMainAdviser(expectedUserId) ?? await getCurrentResearchAdviser(expectedUserId);
}

export async function getGroupReviewAdviser(groupId: number, expectedUserId?: number) {
    const main = await getCurrentMainAdviser(expectedUserId);
    if (main) return main;
    const actor = await getCurrentResearchAdviser(expectedUserId);
    return actor && await hasAssignedResearchGroupScope(actor.userId, groupId) ? actor : null;
}

/** Identity/scope foundation, never permission to make an academic decision. */
export async function getCurrentResearchAdviser(expectedUserId?: number) {
    try {
        const actor = await getCurrentAccount();
        if (!actor || actor.roleId !== 2 || (expectedUserId !== undefined && actor.userId !== expectedUserId)) return null;
        const designation = await findCurrentResearchAdviser(actor.userId);
        return designation ? { ...actor, ...designation } : null;
    } catch { return null; }
}

export async function getAssignedResearchAdviser(groupId: number) {
    try {
        const actor = await getCurrentResearchAdviser();
        return actor && await hasAssignedResearchGroupScope(actor.userId, groupId) ? actor : null;
    } catch { return null; }
}
