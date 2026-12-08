"use client";
import { useEffect, useId, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useDesktopTools } from "./platform-availability";
import BulkResearchAdviserAssignment from "./bulk-research-adviser-assignment";
import CreateResearchGroupDialog from "./create-research-group-dialog";
import { GroupNameControl, GroupResearchAdviser } from "./research-adviser-controls";
import { addGroupMemberAction, eligibleGroupStudentsAction, removeGroupMemberAction } from "@/lib/actions/group-member.action";
import { appointGroupLeaderAction, convertGroupPermissionsAction, delegateGroupPermissionAction, readGroupPermissionsAction, revokeGroupLeaderAction } from "@/lib/actions/group-leadership.action";
import type { readAdviserGroups, readEligibleGroupStudents } from "@/lib/repositories/adviser-groups.repository";
import type { GroupPermissionView } from "@/lib/groups/permission-view";
import type { GroupPermission } from "@/lib/validations/group-leadership";
import styles from "./adviser-groups.module.css";
import shared from "./student-ui.module.css";
import Link from "next/link";
import ProjectArchiveControl from "./project-archive-control";
import NavigationIcon from "./navigation-icon";

type Group = Awaited<ReturnType<typeof readAdviserGroups>>[number];
type Student = Awaited<ReturnType<typeof readEligibleGroupStudents>>[number];
type Tab = "leadership" | "members" | "permissions";
const TABS: readonly Tab[] = ["members", "leadership", "permissions"];

const name = (student: { firstName: string; lastName: string }) => `${student.firstName} ${student.lastName}`.trim() || "Unnamed student";
const value = (text: string) => text.trim() || "Not provided";
const normalize = (text: string) => text.trim().replace(/\s+/g, " ").toLocaleLowerCase();

export default function AdviserGroups({ groups, canManage: authorizedManage = false }: { groups: Group[]; canManage?: boolean }) {
    const desktop = useDesktopTools();
    const canManage = authorizedManage && desktop;
    const router = useRouter();
    const [refreshing, startRefresh] = useTransition();
    const refresh = () => startRefresh(() => router.refresh());
    const [search, setSearch] = useState("");
    const [strandFilter, setStrandFilter] = useState("");
    const [sectionFilter, setSectionFilter] = useState("");
    const [schoolYearFilter, setSchoolYearFilter] = useState("");
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [expanded, setExpanded] = useState<number | null>(null);
    const [creating, setCreating] = useState(false);
    const [managing, setManaging] = useState<number | null>(null);
    const [notice, setNotice] = useState("");
    const query = normalize(search);
    const groupOptions = useMemo(() => ({
        strands: [...new Set(groups.map(group => value(group.strand)).filter(text => text !== "Not provided"))].sort((a, b) => a.localeCompare(b)),
        sections: [...new Set(groups.map(group => value(group.section)).filter(text => text !== "Not provided"))].sort((a, b) => a.localeCompare(b)),
        schoolYears: [...new Set(groups.map(group => value(group.schoolYear)).filter(text => text !== "Not provided"))].sort((a, b) => b.localeCompare(a)),
    }), [groups]);
    const advancedCount = [strandFilter, sectionFilter, schoolYearFilter].filter(Boolean).length;
    const filtered = groups.filter(group => {
        if (strandFilter && normalize(group.strand) !== normalize(strandFilter)) return false;
        if (sectionFilter && normalize(group.section) !== normalize(sectionFilter)) return false;
        if (schoolYearFilter && normalize(group.schoolYear) !== normalize(schoolYearFilter)) return false;
        return [group.groupName, group.strand, group.section, group.schoolYear, group.status]
            .some(text => normalize(text).includes(query));
    });
    function clearFilters() {
        setSearch("");
        setStrandFilter("");
        setSectionFilter("");
        setSchoolYearFilter("");
    }
    const selected = groups.find(group => group.id === managing);
    const metrics = [
        ["Groups", groups.length],
        ["Unique students", new Set(groups.flatMap(group => group.members.map(member => member.userId))).size],
        ["Without members", groups.filter(group => !group.members.length).length],
    ];
    return <>
        <dl className={styles.metrics} aria-label="Research group summary">{metrics.map(([label, count]) => <div className={styles.metric} key={label}><dt>{label}</dt><dd>{count}</dd></div>)}</dl>
        <p role="status" className={notice || refreshing ? "research-notice" : undefined}>{refreshing ? "Updating research groups…" : notice}</p>
        <section className={`dashboard-panel ${styles.directory}`} aria-labelledby="directory-heading" aria-busy={refreshing}>
            <div className={styles.directoryHeading}>
                <h2 id="directory-heading">Group directory</h2>
                {canManage && <div className={styles.headerActions}><BulkResearchAdviserAssignment /><button type="button" className={shared.primary} onClick={() => setCreating(true)}>New Group</button></div>}
            </div>
            <div className={styles.directoryToolbar}>
                <label htmlFor="group-search">Search groups
                    <input id="group-search" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Name, strand, section or year" />
                </label>
                <button type="button" className={shared.toggle} aria-expanded={filtersOpen} aria-controls="research-group-filters" onClick={() => setFiltersOpen(open => !open)}>Filters{advancedCount ? ` (${advancedCount})` : ""}</button>
                {(search || advancedCount) ? <button type="button" className={shared.toggle} onClick={clearFilters}>Clear Filters</button> : null}
            </div>
            <div id="research-group-filters" className={styles.groupFilters} hidden={!filtersOpen}>
                <label>Strand<select value={strandFilter} onChange={event => setStrandFilter(event.target.value)}><option value="">All strands</option>{groupOptions.strands.map(option => <option key={option} value={option}>{option}</option>)}</select></label>
                <label>Section<select value={sectionFilter} onChange={event => setSectionFilter(event.target.value)}><option value="">All sections</option>{groupOptions.sections.map(option => <option key={option} value={option}>{option}</option>)}</select></label>
                <label>School Year<select value={schoolYearFilter} onChange={event => setSchoolYearFilter(event.target.value)}><option value="">All school years</option>{groupOptions.schoolYears.map(option => <option key={option} value={option}>{option}</option>)}</select></label>
            </div>
            {!filtersOpen && advancedCount > 0 && <p className={styles.activeFilterSummary} role="status">{advancedCount} {advancedCount === 1 ? "filter" : "filters"} active</p>}
            {!groups.length ? <p className={styles.empty}>No research groups are currently available in your scope.</p>
                : !filtered.length ? <p className={styles.empty}>No matching groups. Try another search or clear the search field.</p>
                    : <>
                        <table className={styles.groupTable}>
                            <thead><tr><th scope="col">Group</th><th scope="col">Cohort</th><th scope="col">Members / Projects</th><th scope="col">Leadership</th><th scope="col">Actions</th></tr></thead>
                            <tbody>{filtered.map(group => {
                                const statusClass = group.status === "active" ? styles.statusActive : styles.statusInactive;
                                return <GroupTableRows canManage={canManage} key={group.id} group={group} expanded={expanded === group.id} statusClass={statusClass}
                                    onToggle={() => setExpanded(expanded === group.id ? null : group.id)}
                                    onManage={() => setManaging(group.id)} />;
                            })}</tbody>
                        </table>
                        <ul className={styles.compactGroupList} aria-label="Research groups">{filtered.map(group => {
                            const statusClass = group.status === "active" ? styles.statusActive : styles.statusInactive;
                            return <li key={group.id} className={styles.compactGroupRow}>
                                <div className={styles.compactIdentity}><div className={styles.groupTitleRow}><strong>{value(group.groupName)}</strong>{group.status === "active" && <GroupNameControl groupId={group.id} name={group.groupName} />}</div><span className={`${styles.statusIndicator} ${statusClass}`}><span aria-hidden="true" />{value(group.status)}</span></div>
                                <dl className={styles.compactDetails}>
                                    <div><dt>Cohort</dt><dd>{value(group.strand)} · {value(group.section)} · {value(group.schoolYear)}</dd></div>
                                    <div><dt>Members / Projects</dt><dd>{group.members.length} {group.members.length === 1 ? "member" : "members"} · {group.projects.length} {group.projects.length === 1 ? "project" : "projects"}</dd></div>
                                    <div><dt>Leadership</dt><dd className={styles.compactLeadership}>
                                        <span>{group.leaderName || "No leader appointed"} · {group.permissionMode === "legacy" ? "Legacy permissions" : "Leader-managed permissions"}</span>
                                        {canManage && <span>Research Adviser: {group.researchAdviserName ?? "Directly managed by MRA"}</span>}
                                    </dd></div>
                                </dl>
                                <div className={styles.compactActions}>
                                    <button type="button" className={styles.iconAction} aria-label={`${expanded === group.id ? "Hide" : "View"} details for ${group.groupName}`} title={`${expanded === group.id ? "Hide" : "View"} details`} aria-expanded={expanded === group.id} aria-controls={`compact-details-${group.id}`} onClick={() => setExpanded(expanded === group.id ? null : group.id)}><NavigationIcon name={expanded === group.id ? "chevron-up" : "chevron-down"} size={18} /></button>
                                    {canManage && <button type="button" className={styles.iconAction} aria-label={`Members for ${group.groupName}`} title="Members" aria-haspopup="dialog" onClick={() => setManaging(group.id)}><NavigationIcon name="users" size={18} /></button>}
                                </div>
                                <div id={`compact-details-${group.id}`} className={styles.compactProjectDetails} hidden={expanded !== group.id}>
                                    <GroupProjects group={group} canManage={canManage} />
                                </div>
                            </li>;
                        })}</ul>
                    </>}
        </section>
        {canManage && creating && <CreateResearchGroupDialog onClose={() => setCreating(false)} onCreated={() => { setCreating(false); setNotice("Research group created successfully."); refresh(); }} />}
        {canManage && selected && <AdviserManagementSurface key={selected.id} group={selected} refreshing={refreshing} refresh={refresh} onClose={() => setManaging(null)} />}
    </>;
}

function GroupTableRows({ group, expanded, statusClass, onToggle, onManage, canManage }: {
    canManage: boolean; group: Group; expanded: boolean; statusClass: string;
    onToggle: () => void; onManage: () => void;
}) {
    return <>
        <tr>
            <td data-label="Group"><div className={styles.groupIdentity}><div className={styles.groupTitleRow}><strong>{value(group.groupName)}</strong>{group.status === "active" && <GroupNameControl groupId={group.id} name={group.groupName} />}</div><span className={`${styles.statusIndicator} ${statusClass}`}><span aria-hidden="true" />{value(group.status)}</span></div></td>
            <td data-label="Cohort"><div className={styles.academicSummary}><span>{value(group.strand)}</span><span>{value(group.section)} · {value(group.schoolYear)}</span></div></td>
            <td data-label="Members / Projects"><div className={styles.countSummary}><span>{group.members.length} {group.members.length === 1 ? "member" : "members"}</span><span>{group.projects.length} {group.projects.length === 1 ? "project" : "projects"}</span></div></td>
            <td data-label="Leadership"><div className={styles.leadershipSummary}>
                <strong>{group.leaderName || "No leader appointed"}</strong>
                <span>{group.permissionMode === "legacy" ? "Legacy permissions" : "Leader-managed permissions"}</span>
                {canManage && <span className={styles.assignedAdviser}>Research Adviser: <strong>{group.researchAdviserName ?? "Directly managed by MRA"}</strong></span>}
            </div></td>
            <td data-label="Actions"><div className={styles.tableActions}><button type="button" className={styles.iconAction} aria-label={`${expanded ? "Hide" : "View"} details for ${group.groupName}`} title={`${expanded ? "Hide" : "View"} details`} aria-expanded={expanded} aria-controls={`group-details-${group.id}`} onClick={onToggle}><NavigationIcon name={expanded ? "chevron-up" : "chevron-down"} size={18} /></button>{canManage && <button type="button" className={styles.iconAction} aria-label={`Members for ${group.groupName}`} title="Members" aria-haspopup="dialog" onClick={onManage}><NavigationIcon name="users" size={18} /></button>}</div></td>
        </tr>
        <tr className={styles.groupDetailsRow} id={`group-details-${group.id}`} hidden={!expanded}>
            <td colSpan={5}><GroupProjects group={group} canManage={canManage} /></td>
        </tr>
    </>;
}

function GroupProjects({ group, canManage }: { group: Group; canManage: boolean }) {
    return <section className={styles.projectPanel} aria-label={`Research projects for ${group.groupName}`}>
        {canManage && <GroupResearchAdviser groupId={group.id} summary={group.researchAdviserName ?? "Directly Managed by MRA"} />}
        <div className={styles.projectPanelHeading}><h3>Research projects</h3><span>{group.projects.length} {group.projects.length === 1 ? "project" : "projects"}</span></div>
        {!group.projects.length ? <p className={styles.projectEmpty}>This group has no research projects yet.</p>
            : <ul className={styles.projectList}>{group.projects.map(project => <li key={project.id}>
                <NavigationIcon name="document" size={20} />
                <div className={styles.projectIdentity}><strong>{value(project.title)}</strong><span className={styles.projectStatus}>{value(project.status)}{project.archivedAt ? " - Archived" : ""}</span></div>
                {canManage && project.archivedAt && group.status === "active" && <ProjectArchiveControl project={project} allowed />}
                <Link className={styles.projectProgress} href={`/dashboard/adviser/tracker?paper=${project.id}`} aria-label={`View research progress for ${project.title}`}>View progress <NavigationIcon name="arrow-right" size={16} /></Link>
            </li>)}</ul>}
    </section>;
}

function AdviserManagementSurface({ group, refreshing, refresh, onClose }: { group: Group; refreshing: boolean; refresh: () => void; onClose: () => void }) {
    const ref = useRef<HTMLDialogElement>(null);
    const heading = useId();
    const bodyRef = useRef<HTMLDivElement>(null);
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const [tab, setTab] = useState<Tab>("members");
    const [busy, setBusy] = useState(false);
    const [data, setData] = useState<GroupPermissionView | null>(null);
    const [loadError, setLoadError] = useState("");
    const [loading, setLoading] = useState(true);
    const load = async () => {
        try {
            const result = await readGroupPermissionsAction({ groupId: group.id });
            if (result.success && "data" in result) { setData(result.data); setLoadError(""); }
            else setLoadError(result.message);
        } catch { setLoadError("Group management could not be loaded. Close this dialog and try again."); }
        finally { setLoading(false); }
    };
    useEffect(() => {
        let current = true;
        void (async () => {
            try {
                const result = await readGroupPermissionsAction({ groupId: group.id });
                if (!current) return;
                if (result.success && "data" in result) { setData(result.data); setLoadError(""); }
                else setLoadError(result.message);
            } catch {
                if (current) setLoadError("Group management could not be loaded. Close this dialog and try again.");
            } finally {
                if (current) setLoading(false);
            }
        })();
        return () => { current = false; };
    }, [group.id]);
    useEffect(() => {
        const dialog = ref.current!, previous = document.activeElement as HTMLElement | null;
        const overflow = document.body.style.overflow;
        dialog.showModal(); document.body.style.overflow = "hidden";
        const frame = requestAnimationFrame(() => tabRefs.current[0]?.focus());
        return () => {
            cancelAnimationFrame(frame); dialog.close(); document.body.style.overflow = overflow;
            if (previous?.isConnected && previous.getClientRects().length) previous.focus();
            else [...document.querySelectorAll<HTMLButtonElement>('button[aria-haspopup="dialog"]')]
                .find(button => button.getAttribute("aria-label") === previous?.getAttribute("aria-label") && button.getClientRects().length)?.focus();
        };
    }, []);
    useEffect(() => {
        if (!busy && ref.current?.open && !ref.current.contains(document.activeElement)) tabRefs.current[TABS.indexOf(tab)]?.focus();
    }, [busy, tab]);
    function switchTab(next: Tab) { setTab(next); bodyRef.current?.scrollTo({ top: 0 }); }
    function moveTab(direction: "previous" | "next" | "first" | "last") {
        const current = TABS.indexOf(tab);
        const next = direction === "first" ? 0 : direction === "last" ? TABS.length - 1 : direction === "next" ? (current + 1) % TABS.length : (current - 1 + TABS.length) % TABS.length;
        switchTab(TABS[next]); requestAnimationFrame(() => tabRefs.current[next]?.focus());
    }
    return <dialog ref={ref} className={`${shared.dialog} ${styles.managementDialog}`} aria-labelledby={heading}
        onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
        onKeyDown={event => {
            if (event.key !== "Tab" || (event.target as HTMLElement).closest("dialog") !== event.currentTarget) return;
            const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]')].filter(el => el.getClientRects().length && el.closest("dialog") === event.currentTarget);
            const first = controls[0], last = controls[controls.length - 1];
            if (!first) { event.preventDefault(); return; }
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }}>
        <div className={`${shared.dialogHeader} ${styles.managementHeader}`}><div className={styles.managementIdentity}><p className={styles.managementEyebrow}>Manage research group</p><h2 id={heading}>{value(group.groupName)}</h2><span>{value(group.strand)} &middot; {value(group.section)} &middot; {value(group.schoolYear)} &middot; {group.members.length} {group.members.length === 1 ? "member" : "members"}</span></div><button type="button" className={styles.dialogClose} disabled={busy} onClick={onClose} aria-label={`Close group management for ${group.groupName}`} title="Close"><NavigationIcon name="close" size={18} /></button></div>
        <div role="tablist" aria-label="Group management sections" className={`${shared.researchTabs} ${styles.managementTabs}`}>
            {TABS.map((choice, index) => <button key={choice} ref={element => { tabRefs.current[index] = element; }} type="button" role="tab"
                id={`group-${group.id}-${choice}-tab`} aria-controls={`group-${group.id}-${choice}-panel`} aria-selected={tab === choice}
                tabIndex={tab === choice ? 0 : -1} disabled={busy} onClick={() => switchTab(choice)}
                onKeyDown={event => {
                    if (event.key === "ArrowRight") { event.preventDefault(); moveTab("next"); }
                    else if (event.key === "ArrowLeft") { event.preventDefault(); moveTab("previous"); }
                    else if (event.key === "Home") { event.preventDefault(); moveTab("first"); }
                    else if (event.key === "End") { event.preventDefault(); moveTab("last"); }
                }}>{choice === "leadership" ? "Leadership" : choice === "members" ? "Members" : "Permissions"}</button>)}
        </div>
        <div ref={bodyRef} className={styles.managementBody} tabIndex={0} role="region" aria-label="Group management content">
        {loading ? <p role="status">Loading group management…</p> : loadError ? <div role="alert" className={styles.inlineError}><p>{loadError}</p><button type="button" className={shared.toggle} onClick={() => { setLoading(true); void load(); }}>Retry</button></div>
            : data ? <>
                <div role="tabpanel" id={`group-${group.id}-leadership-panel`} aria-labelledby={`group-${group.id}-leadership-tab`} hidden={tab !== "leadership"} className={styles.tabPanel}>
                    {tab === "leadership" && <LeadershipTab data={data} group={group} busy={busy} setBusy={setBusy} reload={load} refresh={refresh} switchTab={switchTab} />}
                </div>
                <div role="tabpanel" id={`group-${group.id}-members-panel`} aria-labelledby={`group-${group.id}-members-tab`} hidden={tab !== "members"} className={styles.tabPanel}>
                    {tab === "members" && <ManageMembers group={group} leaderMemberId={data.members.find(member => member.isLeader)?.memberId} refreshing={refreshing} refresh={refresh} onBusyChange={setBusy} onMembershipChanged={load} />}
                </div>
                <div role="tabpanel" id={`group-${group.id}-permissions-panel`} aria-labelledby={`group-${group.id}-permissions-tab`} hidden={tab !== "permissions"} className={styles.tabPanel}>
                    {tab === "permissions" && <PermissionsTab data={data} groupId={group.id} busy={busy} setBusy={setBusy} reload={load} />}
                </div>
            </> : null}
        </div>
        <footer className={styles.managementFooter}><p role="status">{busy ? "Saving changes..." : "Changes save with each completed action."}</p><button type="button" className={shared.toggle} disabled={busy} onClick={onClose}>Done</button></footer>
    </dialog>;
}

function LeadershipTab({ data, group, busy, setBusy, reload, refresh, switchTab }: {
    data: GroupPermissionView; group: Group; busy: boolean; setBusy: (busy: boolean) => void;
    reload: () => Promise<void>; refresh: () => void; switchTab: (tab: Tab) => void;
}) {
    const [operation, setOperation] = useState<"appoint" | "revoke" | "convert" | null>(null);
    const [memberId, setMemberId] = useState("");
    const [notice, setNotice] = useState("");
    const lock = useRef(false);
    const leader = data.members.find(member => member.isLeader);
    const eligible = data.members.filter(member => member.eligible && !member.isLeader);
    const confirmRef = useRef<HTMLParagraphElement>(null);
    useEffect(() => { if (operation) confirmRef.current?.focus(); }, [operation]);
    async function run(action: () => Promise<{ success: boolean; message: string }>) {
        if (lock.current) return;
        lock.current = true; setBusy(true); setNotice("");
        try {
            const result = await action();
            setNotice(result.message);
            await reload();
            refresh();
            if (result.success) setOperation(null);
        } catch {
            setNotice("The leadership change could not be confirmed. Refresh and verify the current leadership before retrying.");
        } finally {
            lock.current = false; setBusy(false);
        }
    }
    return <div className={styles.leadershipPanel}>
        <dl className={styles.managementSummary}>
            <div><dt>Management mode</dt><dd>{data.mode === "legacy" ? "Legacy" : "Leader-managed"}</dd></div>
            <div><dt>Current group leader</dt><dd>{leader?.name ?? "Not appointed"}</dd></div>
            <div><dt>Members</dt><dd>{data.members.length}</dd></div>
        </dl>
        {data.mode === "legacy"
            ? <p className="form-help">Existing task and PDF workflows remain active. Stored delegations apply after explicit conversion.</p>
            : !data.leaderPresent
                ? <p className="research-notice">Awaiting Group Leader. Delegated permissions are suspended.</p>
                : <p className="form-help">Task management and PDF submission require an eligible leader and the corresponding permission.</p>}
        {data.isMain && <div className={styles.leadershipActions}>
            {data.mode === "legacy" && <button type="button" className={shared.toggle} disabled={busy || !data.leaderPresent} onClick={() => setOperation("convert")}>Enable Group Leader Management</button>}
            <button type="button" className={shared.toggle} disabled={busy || !eligible.length} onClick={() => { setMemberId(""); setOperation("appoint"); }}>{leader ? "Replace leader" : "Appoint leader"}</button>
            {leader && <button type="button" className={styles.destructive} disabled={busy} onClick={() => setOperation("revoke")}>Revoke leadership</button>}
        </div>}
        {data.isMain && operation === "appoint" && <div className={styles.operationPanel}>
            <p ref={confirmRef} tabIndex={-1} className={styles.confirmationLabel}>{leader ? "Confirm leadership replacement" : "Confirm leadership appointment"}</p>
            {eligible.length ? <>
                <label>Select eligible member<select value={memberId} disabled={busy} onChange={event => setMemberId(event.target.value)}><option value="">Choose a member</option>{eligible.map(member => <option key={member.memberId} value={member.memberId}>{member.name}</option>)}</select></label>
                <p className="form-help">Leadership-derived authority transfers immediately. Former leader authority is removed; stored grants are preserved.</p>
                <div className={styles.inlineActions}><button type="button" className={shared.primary} disabled={busy || !memberId} onClick={() => run(() => appointGroupLeaderAction({ groupId: group.id, memberId: Number(memberId) }))}>Confirm appointment</button><button type="button" className={shared.toggle} disabled={busy} onClick={() => { setOperation(null); setMemberId(""); }}>Cancel</button></div>
            </> : <p className="form-help">No eligible leader candidates exist. Add a member to this group before appointing or replacing a leader.</p>}
            {!eligible.length && <button type="button" className={shared.toggle} onClick={() => switchTab("members")}>Go to Members</button>}
        </div>}
        {data.isMain && operation === "revoke" && <div className={styles.operationPanel}>
            <p ref={confirmRef} tabIndex={-1} className={styles.confirmationLabel}>Confirm leadership revocation</p>
            <p>Leadership becomes vacant. Effective delegated Student task and PDF permissions will be suspended. Independently stored grants are preserved.</p>
            <div className={styles.inlineActions}><button type="button" className={styles.destructive} disabled={busy} onClick={() => run(() => revokeGroupLeaderAction({ groupId: group.id }))}>Confirm revocation</button><button type="button" className={shared.toggle} disabled={busy} onClick={() => setOperation(null)}>Cancel</button></div>
        </div>}
        {data.isMain && operation === "convert" && <div className={styles.operationPanel}>
            <p ref={confirmRef} tabIndex={-1} className={styles.confirmationLabel}>Enable Group Leader Management</p>
            <p>This one-way change enables managed task and PDF permissions. Existing research records are preserved.</p>
            <div className={styles.inlineActions}><button type="button" className={shared.primary} disabled={busy} onClick={() => run(() => convertGroupPermissionsAction({ groupId: group.id }))}>Confirm conversion</button><button type="button" className={shared.toggle} disabled={busy} onClick={() => setOperation(null)}>Cancel</button></div>
        </div>}
        {data.mode === "legacy" && data.isMain && !data.leaderPresent && <p className="form-help">Appoint an eligible leader before enabling leader management.</p>}
        {!eligible.length && data.isMain && <div className={styles.inlineNotice}><p>No eligible leader candidates exist. Membership is required before leadership can be assigned or replaced.</p><button type="button" className={shared.toggle} onClick={() => switchTab("members")}>Go to Members</button></div>}
        <p role="status" className={notice ? "research-notice" : undefined}>{notice}</p>
    </div>;
}

function PermissionsTab({ data, groupId, busy, setBusy, reload }: {
    data: GroupPermissionView; groupId: number; busy: boolean; setBusy: (busy: boolean) => void; reload: () => Promise<void>;
}) {
    const [notice, setNotice] = useState("");
    const lock = useRef(false);
    const permissions: [GroupPermission, string][] = [["can_manage_tasks", "Manage Tasks"], ["can_submit_pdfs", "Submit PDFs"], ["can_send_messages", "Send Messages"]];
    async function mutate(memberId: number, permission: GroupPermission, granted: boolean) {
        if (lock.current) return;
        lock.current = true; setBusy(true); setNotice("");
        try {
            const result = await delegateGroupPermissionAction({ groupId, memberId, permission, granted });
            setNotice(result.message);
            await reload();
        } catch {
            setNotice("The permission change could not be confirmed. Refresh and verify the permission before retrying.");
        } finally { lock.current = false; setBusy(false); }
    }
    const leader = data.members.find(member => member.isLeader);
    return <div className={styles.permissionsPanel}>
        <div className={styles.permissionSummary}>
            <div><strong>Management mode</strong><span>{data.mode === "legacy" ? "Legacy" : "Leader-managed"}</span></div>
            <div><strong>Group leader</strong><span>{leader?.name ?? "Not appointed"}</span></div>
            <div><strong>Group messaging</strong><span>Message delegates: {data.senderCount ?? 0}/2</span></div>
        </div>
        {data.mode === "legacy" ? <p className="form-help">Existing task and PDF workflows remain active. Delegated changes preserve the independent stored grants.</p>
            : !data.leaderPresent ? <p className="research-notice">Delegated permissions are suspended until an eligible Group Leader is appointed.</p>
                : <p className="form-help">The Group Leader has inherent access. The table below distinguishes that access from independently stored member grants.</p>}
        {!data.members.length ? <p>No members assigned.</p> : <table className={styles.permissionTable}>
            <thead><tr><th scope="col">Member</th>{permissions.map(([, label]) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>{data.members.map(member => <tr key={member.memberId}>
                <td data-label="Member"><div className={styles.permissionMember}><strong>{member.name}</strong>{member.isSelf && <span>You</span>}{member.isLeader && <span className={styles.leaderBadge}>Group Leader</span>}{!member.eligible && <span>Not eligible</span>}</div></td>
                {permissions.map(([permission, label]) => <td key={permission} data-label={label}>{member.isLeader
                    ? <div className={styles.inherentPermission}><span className={styles.inherentLabel}>Inherent leader access</span><small>Stored grant: {member.grants?.[permission] ? "Yes" : "No"}</small></div>
                    : member.grants ? <label className={styles.permissionControl}><input type="checkbox" aria-label={`${label} for ${member.name}`} checked={member.grants[permission]} disabled={busy || !member.eligible || (permission === "can_send_messages" && !member.grants[permission] && (data.senderCount ?? 0) >= 2)}
                        onChange={event => void mutate(member.memberId, permission, event.target.checked)} /><span>{label}</span></label>
                        : <span className="form-help">Not editable</span>}</td>)}
            </tr>)}</tbody>
        </table>}
        <p role="status" className={notice ? "research-notice" : undefined}>{notice}</p>
    </div>;
}

function ManageMembers({ group, leaderMemberId, refreshing, refresh, onBusyChange, onMembershipChanged }: {
    group: Group; leaderMemberId?: number; refreshing: boolean; refresh: () => void; onBusyChange: (busy: boolean) => void; onMembershipChanged: () => Promise<void>;
}) {
    const [students, setStudents] = useState<Student[] | null>(null);
    const [loadError, setLoadError] = useState("");
    const [addingId, setAddingId] = useState<number | null>(null);
    const [studentSearch, setStudentSearch] = useState("");
    const [schoolYearFilter, setSchoolYearFilter] = useState("");
    const [strandFilter, setStrandFilter] = useState("");
    const [sectionFilter, setSectionFilter] = useState("");
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [removing, setRemoving] = useState<Group["members"][number] | null>(null);
    const [notice, setNotice] = useState("");
    const [mutationBusy, setMutationBusy] = useState(false);
    const [revision, setRevision] = useState(0);
    const confirmation = useRef<HTMLParagraphElement>(null);
    const lock = useRef(false);
    useEffect(() => { if (removing) confirmation.current?.focus(); }, [removing]);
    useEffect(() => {
        let current = true;
        eligibleGroupStudentsAction(group.id).then(result => {
            if (!current) return;
            if (result.success && result.data) setStudents(result.data);
            else setLoadError(result.message);
        }).catch(() => { if (current) setLoadError("Students could not be retrieved. Close this dialog and try again."); });
        return () => { current = false; };
    }, [group.id, revision]);
    const academicOptions = useMemo(() => {
        const schoolYears = new Set<string>(), strands = new Set<string>(), sections = new Set<string>();
        let missing = false;
        for (const student of students ?? []) {
            if (!student.academicAffiliation) { missing = true; continue; }
            schoolYears.add(student.academicAffiliation.schoolYear);
            strands.add(student.academicAffiliation.strand);
            sections.add(student.academicAffiliation.section);
        }
        return { schoolYears: [...schoolYears].sort((a, b) => b.localeCompare(a)), strands: [...strands].sort((a, b) => a.localeCompare(b)), sections: [...sections].sort((a, b) => a.localeCompare(b)), missing };
    }, [students]);
    const filteredStudents = useMemo(() => {
        const query = normalize(studentSearch);
        return (students ?? []).filter(student => {
            const affiliation = student.academicAffiliation;
            const searchable = [name(student), student.email, affiliation?.schoolYear ?? "Not provided", affiliation?.strand ?? "Not provided", affiliation?.section ?? "Not provided"].join(" ");
            if (query && !normalize(searchable).includes(query)) return false;
            if (schoolYearFilter === "__missing__" && affiliation) return false;
            if (schoolYearFilter && schoolYearFilter !== "__missing__" && affiliation?.schoolYear !== schoolYearFilter) return false;
            if (strandFilter === "__missing__" && affiliation) return false;
            if (strandFilter && strandFilter !== "__missing__" && affiliation?.strand !== strandFilter) return false;
            if (sectionFilter === "__missing__" && affiliation) return false;
            if (sectionFilter && sectionFilter !== "__missing__" && affiliation?.section !== sectionFilter) return false;
            return true;
        });
    }, [students, studentSearch, schoolYearFilter, strandFilter, sectionFilter]);
    const advancedCount = [schoolYearFilter, strandFilter, sectionFilter].filter(Boolean).length;
    function clearFilters() { setStudentSearch(""); setSchoolYearFilter(""); setStrandFilter(""); setSectionFilter(""); }
    async function mutate(operation: () => Promise<{ success: boolean; message: string }>) {
        if (lock.current) return;
        lock.current = true; setMutationBusy(true); onBusyChange(true); setNotice("");
        try {
            const result = await operation();
            setNotice(result.message);
            if (result.success) {
                setRemoving(null); setStudents(null); setLoadError(""); setRevision(current => current + 1); refresh(); await onMembershipChanged();
            }
        } catch {
            setNotice("The membership change could not be confirmed. Refresh and verify the members before retrying.");
        } finally { lock.current = false; setMutationBusy(false); onBusyChange(false); setAddingId(null); }
    }
    return <div className={styles.membersPanel}>
        <p role="status" className={notice || refreshing ? "research-notice" : undefined}>{refreshing ? "Updating members…" : notice}</p>
        {removing ? <div className={styles.operationPanel}>
            <p ref={confirmation} tabIndex={-1}>Remove <strong>{name(removing)}</strong> from <strong>{group.groupName}</strong>?</p>
            <p>If this member is the Group Leader, leadership becomes vacant and effective delegated permissions are suspended. Other members&apos; stored grants are preserved.</p>
            <div className={styles.inlineActions}><button type="button" className={styles.destructive} disabled={mutationBusy} onClick={() => void mutate(() => removeGroupMemberAction(group.id, removing.userId))}>Confirm removal</button><button type="button" className={shared.toggle} disabled={mutationBusy} onClick={() => setRemoving(null)}>Cancel</button></div>
        </div> : <>
            <h3>Current Members ({group.members.length})</h3>
            {!group.members.length ? <p className="form-help">No students are currently assigned to this group.</p> : <ul className={styles.membersDirectory}>{group.members.map(member => <li key={member.id}>
                <span className={styles.memberAvatar} aria-hidden="true">{`${member.firstName.charAt(0)}${member.lastName.charAt(0)}`.toUpperCase() || "?"}</span>
                <div className={styles.memberIdentity}><strong>{name(member)} {member.id === leaderMemberId && <span className={styles.leaderBadge}>Group Leader</span>}</strong><span>{member.email}</span></div>
                <button type="button" className={styles.removeMemberAction} disabled={mutationBusy || refreshing} aria-label={`Remove ${name(member)} from ${group.groupName}`} title={`Remove ${name(member)}`} onClick={() => setRemoving(member)}>Remove</button>
            </li>)}</ul>}
            <div className={styles.addMemberSection}>
                <h3>Add Student</h3>
                {group.status !== "active" ? <p>Students can only be added to active research groups.</p> : loadError ? <p role="alert">{loadError}</p> : students === null ? <p role="status">Loading eligible students…</p> : !students.length ? <p>No eligible students are available to assign.</p> : <>
                    <div className={styles.studentToolbar}>
                        <label>Search Students<input type="search" value={studentSearch} onChange={event => setStudentSearch(event.target.value)} placeholder="Name, email or academic information" /></label>
                        <button type="button" className={shared.toggle} aria-expanded={filtersOpen} aria-controls="eligible-student-academic-filters" onClick={() => setFiltersOpen(open => !open)}>Academic filters{advancedCount ? ` (${advancedCount})` : ""}</button>
                        {(studentSearch || advancedCount > 0) && <button type="button" className={shared.toggle} onClick={clearFilters}>Clear filters</button>}
                    </div>
                    <div id="eligible-student-academic-filters" className={styles.studentFilters} hidden={!filtersOpen}>
                        <label>School Year<select value={schoolYearFilter} onChange={event => setSchoolYearFilter(event.target.value)}><option value="">All school years</option>{academicOptions.missing && <option value="__missing__">Not provided</option>}{academicOptions.schoolYears.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                        <label>Strand<select value={strandFilter} onChange={event => setStrandFilter(event.target.value)}><option value="">All strands</option>{academicOptions.missing && <option value="__missing__">Not provided</option>}{academicOptions.strands.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                        <label>Section<select value={sectionFilter} onChange={event => setSectionFilter(event.target.value)}><option value="">All sections</option>{academicOptions.missing && <option value="__missing__">Not provided</option>}{academicOptions.sections.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                    </div>
                    {!filtersOpen && advancedCount > 0 && <p className={styles.activeFilterSummary} role="status">{advancedCount} academic {advancedCount === 1 ? "filter" : "filters"} active</p>}
                    <p className={styles.eligibleCount} role="status">{filteredStudents.length} of {students.length} eligible students</p>
                    {!filteredStudents.length ? <p role="status" className={styles.empty}>No eligible students match these filters. Clear or change the filters to see more choices.</p>
                        : <ul className={styles.eligibleStudents} aria-label="Eligible students">{filteredStudents.map(student => {
                            const affiliation = student.academicAffiliation;
                            return <li key={student.id}>
                                <div className={styles.studentIdentity}><strong>{name(student)}</strong><span>{student.email}</span><small>{affiliation ? `${affiliation.schoolYear} \u00b7 ${affiliation.strand} \u00b7 ${affiliation.section}${affiliation.isActive ? "" : " \u00b7 Inactive section"}` : "Academic affiliation: Not provided"}</small></div>
                                <button type="button" className={shared.toggle} disabled={mutationBusy || refreshing} aria-label={`Add ${name(student)} to ${group.groupName}`} onClick={() => {
                                    if (lock.current) return;
                                    setAddingId(student.id);
                                    void mutate(() => addGroupMemberAction(group.id, student.id));
                                }}>{addingId === student.id ? "Adding..." : "Add"}</button>
                            </li>;
                        })}</ul>}
                </>}
            </div>
        </>}
    </div>;
}
