import { eligibleGroupStudent, managedGroupAuthority } from "@/lib/auth/group-permissions";
import { GROUP_PERMISSION_FIELDS } from "@/lib/validations/group-leadership";
import type { GroupLeadershipScope } from "@/lib/repositories/group-leadership.repository";

/** Explicit client projection: other members' grants are visible only to Main/current leader. */
export function groupPermissionView(scope: GroupLeadershipScope) {
    const own = managedGroupAuthority(scope.actor.id, scope.group, scope.members, scope.accounts);
    const leader = scope.members.find(m => m.id === scope.group.leaderMemberId);
    const leaderEligible = Boolean(leader && eligibleGroupStudent(scope.accounts.find(a => a.id === leader.userId)));
    const canManage = scope.isMain || Boolean(leaderEligible && leader?.userId === scope.actor.id);
    return {
        groupId: scope.group.id, name: scope.group.groupName, strand: scope.group.strand,
        section: scope.group.section, schoolYear: scope.group.schoolYear, mode: scope.group.permissionMode,
        isMain: scope.isMain, canManage, leaderPresent: own.leaderPresent, own,
        senderCount: canManage ? new Set(scope.members.filter(m => m.userId !== (leaderEligible ? leader?.userId : undefined) && m.canSendMessages).map(m => m.userId)).size : null,
        members: scope.members.map(m => {
            const account = scope.accounts.find(a => a.id === m.userId);
            const authority = managedGroupAuthority(m.userId, scope.group, scope.members, scope.accounts);
            const eligible = Boolean(account?.isActive && account.roleId === 3 && !(account.emailVerificationRequired && !account.emailVerifiedAt));
            const grants = canManage || m.userId === scope.actor.id ? {
                can_manage_tasks: m.canManageTasks, can_submit_pdfs: m.canSubmitPdfs, can_send_messages: m.canSendMessages,
            } : null;
            return { memberId: m.id, userId: m.userId, name: account ? `${account.firstName} ${account.lastName}`.trim() : "Member name unavailable",
                eligible, isSelf: m.userId === scope.actor.id, isLeader: Boolean(own.leaderPresent && leader?.userId === m.userId),
                grants, effective: grants ? Object.fromEntries(Object.entries(GROUP_PERMISSION_FIELDS).map(([key, field]) => [key, authority[field]])) : null };
        }),
    };
}
export type GroupPermissionView = ReturnType<typeof groupPermissionView>;
