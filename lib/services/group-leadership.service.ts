import "server-only";
import { getCurrentAccount } from "@/lib/auth/current-account";
import { isStudentVerificationPending } from "@/lib/auth/student-verification";
import { withGroupLeadershipScope, type GroupLeadershipScope } from "@/lib/repositories/group-leadership.repository";
import { appointGroupLeaderSchema, delegateGroupPermissionSchema, groupLeadershipQuerySchema, GROUP_PERMISSION_FIELDS, MANAGED_GROUP_ACTIVATION_ENABLED } from "@/lib/validations/group-leadership";
import type { z } from "zod";
import { groupPermissionView } from "@/lib/groups/permission-view";

const denied = { success: false, kind: "denied", message: "This group leadership request is not permitted." } as const;
const unchanged = { success: true, kind: "unchanged", message: "No group permission changes were needed." } as const;
const saved = { success: true, kind: "updated", message: "Group permission changes saved." } as const;
function eligible(scope: GroupLeadershipScope, memberId: number) {
    const member = scope.members.find(m => m.id === memberId);
    const account = member && scope.accounts.find(a => a.id === member.userId);
    return account?.isActive && account.roleId === 3 && !isStudentVerificationPending(account) ? member : null;
}
function currentLeader(scope: GroupLeadershipScope) {
    return scope.group.leaderMemberId === null ? null : eligible(scope, scope.group.leaderMemberId);
}
function senderCount(scope: GroupLeadershipScope, leaderId: number | null) {
    // Count people, not duplicate historical memberships. Stored grants are not cleared.
    const leaderUser = scope.members.find(m => m.id === leaderId)?.userId;
    return new Set(scope.members.filter(m => m.userId !== leaderUser && m.canSendMessages).map(m => m.userId)).size;
}
async function run<I extends { groupId: number }, T>(schema: z.ZodType<I>, input: unknown, operation: (scope: GroupLeadershipScope, input: I) => Promise<T>) {
    const parsed = schema.safeParse(input);
    if (!parsed.success) return denied;
    try {
        const session = await getCurrentAccount();
        if (!session) return denied;
        return await withGroupLeadershipScope(session.userId, parsed.data.groupId, async scope => {
            if (scope.actor.roleId !== session.roleId || scope.group.status !== "active" ||
                !["legacy", "leader_managed"].includes(scope.group.permissionMode)) return denied;
            const actorMember = scope.members.find(m => m.userId === scope.actor.id && eligible(scope, m.id));
            if (!scope.isMain && !actorMember) return denied;
            return operation(scope, parsed.data);
        }) ?? denied;
    } catch { return { success: false, kind: "unconfirmed", message: "The change or read could not be confirmed. Refresh and verify before retrying." } as const; }
}

export async function getGroupLeadership(input: unknown) {
    return run(groupLeadershipQuerySchema, input, async scope => {
        const leader = currentLeader(scope);
        // Only Main/the current leader can inspect the whole delegation directory.
        if (!scope.isMain && leader?.userId !== scope.actor.id) return denied;
        return { success: true, kind: "success", data: { groupId: scope.group.id, mode: scope.group.permissionMode,
            leader: leader ? { memberId: leader.id, userId: leader.userId } : null, restrictedOperationsAvailable: MANAGED_GROUP_ACTIVATION_ENABLED,
            members: scope.members.map(m => ({ memberId: m.id, userId: m.userId, eligible: Boolean(eligible(scope, m.id)),
                isLeader: leader?.id === m.id,
                delegations: { can_manage_tasks: m.canManageTasks, can_submit_pdfs: m.canSubmitPdfs, can_send_messages: m.canSendMessages },
                authority: Object.fromEntries(Object.entries(GROUP_PERMISSION_FIELDS).map(([permission, field]) => [permission,
                    Boolean(scope.group.permissionMode === "leader_managed" && leader && eligible(scope, m.id) && (leader.userId === m.userId || m[field]))])),
            })) } } as const;
    });
}
export async function getGroupPermissionsView(input: unknown) {
    return run(groupLeadershipQuerySchema, input, async scope => ({ success: true, kind: "success", data: groupPermissionView(scope) } as const));
}
export async function appointGroupLeader(input: unknown) {
    return run(appointGroupLeaderSchema, input, async (scope, data) => {
        if (!scope.isMain) return denied;
        const member = eligible(scope, data.memberId);
        if (!member) return denied;
        if (scope.group.leaderMemberId === member.id) return unchanged;
        if (senderCount(scope, member.id) > 2) return denied;
        const previous = scope.group.leaderMemberId;
        await scope.leader(member.id);
        await scope.audit(previous === null ? "Research Group Leader Appointed" : "Research Group Leader Replaced",
            `Group ${data.groupId}; ${previous === null ? "" : `previous leader member ${previous}; `}leader member ${member.id}; user ${member.userId}.`);
        return saved;
    });
}
export async function revokeGroupLeader(input: unknown) {
    return run(groupLeadershipQuerySchema, input, async (scope, data) => {
        if (!scope.isMain) return denied;
        const previous = scope.members.find(m => m.id === scope.group.leaderMemberId);
        if (!previous) return unchanged;
        await scope.leader(null);
        await scope.audit("Research Group Leader Revoked", `Group ${data.groupId}; leader member ${previous.id}; user ${previous.userId}.`);
        return saved;
    });
}
export async function delegateGroupPermission(input: unknown) {
    return run(delegateGroupPermissionSchema, input, async (scope, data) => {
        const leader = currentLeader(scope);
        if (!scope.isMain && leader?.userId !== scope.actor.id) return denied;
        const member = eligible(scope, data.memberId);
        if (!member) return denied;
        const field = GROUP_PERMISSION_FIELDS[data.permission];
        if (member[field] === data.granted) return unchanged;
        if (data.granted && data.permission === "can_send_messages") {
            const leaderUser = leader?.userId;
            const senders = new Set(scope.members.filter(m => m.userId !== leaderUser && m.canSendMessages).map(m => m.userId));
            if (member.userId !== leaderUser) senders.add(member.userId);
            if (senders.size > 2) return denied;
        }
        await scope.permission(member.id, data.permission, data.granted);
        await scope.audit(data.granted ? "Research Group Permission Granted" : "Research Group Permission Revoked",
            `Group ${data.groupId}; member ${member.id}; user ${member.userId}; permission ${data.permission}.`);
        return saved;
    });
}
export async function convertGroupToLeaderManaged(input: unknown) {
    return run(groupLeadershipQuerySchema, input, async (scope, data) => {
        if (!scope.isMain) return denied;
        const leader = currentLeader(scope);
        if (!leader || senderCount(scope, leader.id) > 2) return denied;
        if (scope.group.permissionMode === "leader_managed") return unchanged;
        if (!MANAGED_GROUP_ACTIVATION_ENABLED) return denied;
        await scope.convert();
        await scope.audit("Research Group Permissions Managed", `Group ${data.groupId}; leader member ${leader.id}; mode leader_managed.`);
        return saved;
    });
}
