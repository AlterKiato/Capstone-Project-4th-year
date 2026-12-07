"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { GroupPermissionView } from "@/lib/groups/permission-view";
import type { GroupPermission } from "@/lib/validations/group-leadership";
import { appointGroupLeaderAction, convertGroupPermissionsAction, delegateGroupPermissionAction, readGroupPermissionsAction, revokeGroupLeaderAction } from "@/lib/actions/group-leadership.action";
import ResearchDialog from "./research-dialog";
import ContextHelp from "./context-help";
import NavigationIcon from "./navigation-icon";
import { PanelSkeleton } from "./dashboard-skeleton";
import styles from "./group-permissions.module.css";

const permissions: [GroupPermission, string][] = [["can_manage_tasks", "Manage Tasks"], ["can_submit_pdfs", "Submit PDFs"], ["can_send_messages", "Send Messages"]];
type Change = { kind: "appoint"; memberId: number } | { kind: "revoke" | "convert" };
export default function GroupPermissions({ groupId, mainAdviser, embedded = false, onManageMembers, onBusyChange }: {
    groupId: number; mainAdviser?: string; embedded?: boolean; onManageMembers?: () => void; onBusyChange?: (busy: boolean) => void;
}) {
    const router = useRouter();
    const [data, setData] = useState<GroupPermissionView | null>(null);
    const [notice, setNotice] = useState("");
    const [loading, setLoading] = useState(true);
    const [pending, startTransition] = useTransition();
    const lock = useRef(false), generation = useRef(0);
    const invalidate = useCallback(() => { ++generation.current; }, []);
    const [change, setChange] = useState<Change | null>(null);
    const [memberId, setMemberId] = useState("");
    const [choosingLeader, setChoosingLeader] = useState(false);
    const leadershipTrigger = useRef<HTMLButtonElement>(null);
    useEffect(() => { onBusyChange?.(pending || change !== null); }, [pending, change, onBusyChange]);
    const load = useCallback(async () => {
        const request = ++generation.current;
        try {
            const result = await readGroupPermissionsAction({ groupId });
            if (request !== generation.current) return;
            setData(result.success && "data" in result ? result.data : null);
            if (!result.success) setNotice(result.message);
        } catch { if (request === generation.current) { setData(null); setNotice("Group permissions could not be verified. Reload before making changes."); } }
        finally { if (request === generation.current) setLoading(false); }
    }, [groupId]);
    useEffect(() => {
        startTransition(() => { void load(); });
        const refresh = () => { if (!lock.current) startTransition(() => { void load(); }); };
        window.addEventListener("focus", refresh);
        return () => { invalidate(); window.removeEventListener("focus", refresh); };
    }, [load, invalidate]);
    async function mutate(operation: () => Promise<{ success: boolean; message: string }>) {
        if (lock.current) return { success: false, message: "Another change is pending." };
        lock.current = true;
        let result;
        try { result = await operation(); }
        catch { result = { success: false, message: "The change could not be confirmed. Check the refreshed state before retrying." }; }
        await load(); // Both success and failure replace local controls with server-confirmed data.
        setNotice(result.message); router.refresh(); lock.current = false;
        return result;
    }
    const panelClass = `${embedded ? "" : "dashboard-panel"} ${styles.panel}`;
    if (!data) return loading
        ? <section className={panelClass}><PanelSkeleton label="Loading group permissions…" rows={3} /></section>
        : <section className={panelClass}><p role="alert">{notice}</p><button type="button" className={styles.secondary} onClick={() => startTransition(async () => { await load(); })}>Retry</button></section>;
    const legacy = data.mode === "legacy";
    const leader = data.members.find(m => m.isLeader);
    const Heading = embedded ? "h3" : "h2";
    const state = (key: GroupPermission) => legacy ? key === "can_send_messages" ? "Not granted" : "Existing workflow" : data.own.isLeader ? "Leader access" :
        data.members.some(m => m.isSelf && m.grants?.[key]) && !data.leaderPresent ? "Suspended" : data.members.some(m => m.isSelf && m.effective?.[key]) ? "Granted" : "Not granted";
    return <section className={panelClass} aria-busy={pending}>
        <section aria-label="Group Summary">
            <Heading>{data.name}</Heading>
            <p className={styles.metadata}>{[data.strand, data.section, data.schoolYear].filter(Boolean).join(" · ")} · {data.members.length} members</p>
            <dl className={styles.summary}>
                {!data.isMain && <><div><dt>Main Adviser</dt><dd>{mainAdviser ?? "Unavailable"}</dd></div><div><dt>Co-Adviser scope</dt><dd>Project-based <ContextHelp label="About Co-Adviser assignments">Assignments apply to specific research projects and reviews. This label does not indicate an assigned Co-Adviser.</ContextHelp></dd></div>
                    <div><dt>Role</dt><dd>{data.members.some(m => m.isSelf && m.isLeader) ? "Group Leader" : "Member"}</dd></div></>}
                <div><dt>Mode</dt><dd>{legacy ? "Legacy" : "Leader-managed"} <ContextHelp label="About group mode">{legacy ? "Existing task and PDF workflows remain active. Stored delegations apply after explicit conversion." : "Task management and PDF submission require an eligible leader and the corresponding permission."}</ContextHelp></dd></div>
                <div><dt>Group Leader</dt><dd>{leader?.name ?? "Not appointed"}</dd></div>
            </dl>
            {legacy ? <p className={styles.metadata}>Existing workflow active</p> : !data.leaderPresent && <p className="research-notice">Awaiting Group Leader · Delegated permissions suspended. <ContextHelp label="About suspended permissions">Task management and PDF submission are suspended. Assigned-task status updates, Notes and authorized document access remain available.</ContextHelp></p>}
            {data.isMain && <div className={styles.actions}>
                <button ref={leadershipTrigger} type="button" className={styles.secondary} disabled={pending} onClick={() => setChoosingLeader(!choosingLeader)} aria-expanded={choosingLeader}>{leader ? "Change Leader" : "Appoint Leader"}</button>
                {leader && <button type="button" className={styles.secondary} disabled={pending} onClick={() => setChange({ kind: "revoke" })}>Revoke Leadership</button>}
            </div>}
            {data.isMain && choosingLeader && <div className={styles.actions}>
                <label>New leader <select aria-label="Select Group Leader" value={memberId} disabled={pending} onChange={e => setMemberId(e.target.value)}><option value="">Choose eligible member</option>{data.members.filter(m => m.eligible && !m.isLeader).map(m => <option key={m.memberId} value={m.memberId}>{m.name}</option>)}</select></label>
                <button disabled={pending || !memberId} onClick={() => setChange({ kind: "appoint", memberId: Number(memberId) })}>Continue</button>
                <button type="button" className={styles.secondary} disabled={pending} onClick={() => { setChoosingLeader(false); setMemberId(""); }}>Cancel</button>
                {!data.members.some(m => m.eligible && !m.isLeader) && <p className="form-help">No eligible replacement members.</p>}
            </div>}
        </section>
        {!data.isMain && <section className={styles.section} aria-label="My Permissions"><h3>My Permissions</h3>
            <dl className={styles.ownPermissions}>{permissions.map(([key, label]) => <div key={key}>
                <dt><NavigationIcon name={key === "can_send_messages" ? "messages" : key === "can_submit_pdfs" ? "document" : "checklist"} size={16} />{label}</dt>
                <dd>{key === "can_send_messages" ? <>{data.own.canSendMessages ? "Can send" : "Read-only"} <ContextHelp label="About your messaging permission">Read your group conversation in Messages. Sending requires managed mode, an eligible Group Leader, and leader or delegated access.</ContextHelp></> : state(key)}</dd>
            </div>)}</dl>
        </section>}
        <section className={styles.section} aria-label={data.canManage ? "Member Permissions" : "Members"}>
            <div className={styles.sectionHeader}><h3>{data.canManage ? "Member Permissions" : "Members"}</h3>{data.isMain && onManageMembers && <button type="button" className={styles.secondary} disabled={pending} onClick={onManageMembers}>Add / Remove</button>}</div>
            {data.canManage && <div className={styles.caption}><span>Group messaging</span><span>Message delegates: {data.senderCount ?? 0}/2 <ContextHelp label="About message delegates">Up to two additional Student senders, excluding the current leader. Stored grants count toward this limit. Student sending requires managed mode and an eligible Group Leader.</ContextHelp></span></div>}
            {!data.members.length ? <p>No members assigned.</p> : <table className={styles.members}>
                <thead><tr><th scope="col">Member</th>{data.canManage ? permissions.map(([key, label]) => <th scope="col" key={key}>{label}</th>) : <th scope="col">Role</th>}</tr></thead>
                <tbody>{data.members.map(member => <tr key={member.memberId}>
                    <td><strong>{member.name}</strong>{member.isSelf && <small>You</small>}{data.canManage && member.isLeader && <small>Group Leader</small>}{!member.eligible && <small>Not eligible</small>}</td>
                    {data.canManage ? permissions.map(([key, label]) => <td key={key}>{member.isLeader ? <div className={styles.control}><span className={styles.mobileLabel}>{label}: </span><span>{legacy ? "Designated leader" : "Leader access"}</span><ContextHelp label={`${label}: independent leader grant`}>Independent grant: {member.grants?.[key] ? "stored" : "not stored"}. Leadership-derived access is separate; stored grants survive replacement.</ContextHelp></div> : member.grants && <label className={styles.control}>
                        <input type="checkbox" aria-label={`${label} for ${member.name}`} checked={member.grants[key]} disabled={pending || !member.eligible || key === "can_send_messages" && !member.grants[key] && (data.senderCount ?? 0) >= 2}
                            onChange={event => { const granted = event.target.checked; startTransition(async () => { await mutate(() => delegateGroupPermissionAction({ groupId, memberId: member.memberId, permission: key, granted })); }); }} />
                        <span className={styles.mobileLabel}>{label}</span>
                    </label>}</td>) : <td>{member.isLeader ? "Group Leader" : "Member"}</td>}
                </tr>)}</tbody>
            </table>}
        </section>
        <p role="status" className={notice || pending ? styles.notice : styles.quietStatus}>{pending ? "Updating permissions…" : notice}</p>
        {data.isMain && legacy && <div className={styles.actions}><button disabled={pending || !data.leaderPresent} className={styles.secondary} onClick={() => setChange({ kind: "convert" })}>Enable Group Leader Management</button>{!data.leaderPresent && <span className="form-help">Appoint an eligible leader first.</span>}</div>}
        {change && <ResearchDialog title={change.kind === "convert" ? "Enable Group Leader Management" : change.kind === "revoke" ? "Revoke leadership" : "Appoint or replace Group Leader"} submitLabel="Confirm" showCancel onClose={() => setChange(null)}
            action={() => mutate(() => change.kind === "appoint" ? appointGroupLeaderAction({ groupId, memberId: change.memberId }) : change.kind === "revoke" ? revokeGroupLeaderAction({ groupId }) : convertGroupPermissionsAction({ groupId }))}
            onSuccess={() => { setChange(null); setMemberId(""); setChoosingLeader(false); requestAnimationFrame(() => leadershipTrigger.current?.focus()); }}>
            <p>{change.kind === "convert" ? "This one-way change enables managed task and PDF permissions. Existing research records are preserved." : change.kind === "revoke" ? "Leadership will become vacant. Effective delegated Student management and PDF permissions will be suspended." : "Leadership-derived authority transfers to the selected member immediately. The former leader loses that authority."}</p>
            {change.kind === "appoint" && <p>Selected member: <strong>{data.members.find(m => m.memberId === change.memberId)?.name ?? "Member no longer available"}</strong></p>}
            <p>Independently stored member grants are preserved.</p>
        </ResearchDialog>}
    </section>;
}
