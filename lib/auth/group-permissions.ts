// Pure interpretation of current, transaction-locked group/account/membership state.
// Never accepts JWT permission claims or persisted leadership-derived grants.
export type GroupPermissionAccount = {
    id: number; roleId: number; isActive: boolean; emailVerificationRequired?: boolean; emailVerifiedAt?: Date | null;
};
export type GroupPermissionMember = {
    id?: number; userId: number; canManageTasks?: boolean; canSubmitPdfs?: boolean; canSendMessages?: boolean;
};
export function eligibleGroupStudent(account: Omit<GroupPermissionAccount, "id"> | undefined) {
    return Boolean(account?.isActive && account.roleId === 3 && !(account.emailVerificationRequired && !account.emailVerifiedAt));
}
export function managedGroupAuthority(studentId: number, group: { status: string; permissionMode: string; leaderMemberId?: number | null } | undefined,
    members: GroupPermissionMember[], accounts: GroupPermissionAccount[]) {
    const leader = group?.leaderMemberId == null ? undefined : members.find(m => m.id === group.leaderMemberId);
    const leaderPresent = Boolean(leader && eligibleGroupStudent(accounts.find(a => a.id === leader.userId)));
    const own = members.filter(m => m.userId === studentId);
    const enabled = group?.status === "active" && group.permissionMode === "leader_managed" && leaderPresent && own.length > 0 &&
        eligibleGroupStudent(accounts.find(a => a.id === studentId));
    const isLeader = Boolean(enabled && leader?.userId === studentId);
    return { leaderPresent, isLeader,
        canManageTasks: Boolean(enabled && (isLeader || own.some(m => m.canManageTasks === true))),
        canSubmitPdfs: Boolean(enabled && (isLeader || own.some(m => m.canSubmitPdfs === true))),
        canSendMessages: Boolean(enabled && (isLeader || own.some(m => m.canSendMessages === true))),
    };
}
