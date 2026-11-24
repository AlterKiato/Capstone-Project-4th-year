"use server";
import { revalidatePath } from "next/cache";
import { appointGroupLeader, revokeGroupLeader, delegateGroupPermission, convertGroupToLeaderManaged, getGroupPermissionsView } from "@/lib/services/group-leadership.service";

export async function readGroupPermissionsAction(input: unknown) { return getGroupPermissionsView(input); }
async function refresh(result: Awaited<ReturnType<typeof appointGroupLeader>>) {
    // Revalidate even an unconfirmed mutation; never leave potentially stale permission controls.
    for (const path of ["/dashboard/student/group", "/dashboard/student/workspace", "/dashboard/student/submissions", "/dashboard/adviser/groups"]) revalidatePath(path);
    return result;
}
export async function appointGroupLeaderAction(input: unknown) { return refresh(await appointGroupLeader(input)); }
export async function revokeGroupLeaderAction(input: unknown) { return refresh(await revokeGroupLeader(input)); }
export async function delegateGroupPermissionAction(input: unknown) { return refresh(await delegateGroupPermission(input)); }
export async function convertGroupPermissionsAction(input: unknown) { return refresh(await convertGroupToLeaderManaged(input)); }
