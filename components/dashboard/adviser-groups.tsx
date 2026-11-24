"use client";
import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import ResearchDialog from "./research-dialog";
import { createResearchGroupAction } from "@/lib/actions/research-group.action";
import { addGroupMemberAction, eligibleGroupStudentsAction, removeGroupMemberAction } from "@/lib/actions/group-member.action";
import type { readAdviserGroups, readEligibleGroupStudents } from "@/lib/repositories/adviser-groups.repository";
import styles from "./adviser-groups.module.css";
import shared from "./student-ui.module.css";
import ResearchProgress from "./research-progress";
import GroupPermissions from "./group-permissions";

type Group = Awaited<ReturnType<typeof readAdviserGroups>>[number];
type Student = Awaited<ReturnType<typeof readEligibleGroupStudents>>[number];
const name = (student: { firstName: string; lastName: string }) => `${student.firstName} ${student.lastName}`.trim() || "Unnamed student";
const value = (text: string) => text.trim() || "Not provided";

export default function AdviserGroups({ groups }: { groups: Group[] }) {
    const router = useRouter();
    const [refreshing, startRefresh] = useTransition();
    const refresh = () => startRefresh(() => router.refresh());
    const [search, setSearch] = useState("");
    const [expanded, setExpanded] = useState<number | null>(null);
    const [creating, setCreating] = useState(false);
    const [managing, setManaging] = useState<number | null>(null);
    const [permissionsGroup, setPermissionsGroup] = useState<number | null>(null);
    const [permissionsBusy, setPermissionsBusy] = useState(false);
    const [notice, setNotice] = useState("");
    const [progressPaper, setProgressPaper] = useState<number | null>(null);
    const query = search.trim().replace(/\s+/g, " ").toLocaleLowerCase();
    const filtered = groups.filter(group => [group.groupName, group.strand, group.section].some(text => text.replace(/\s+/g, " ").toLocaleLowerCase().includes(query)));
    const selected = groups.find(group => group.id === managing);
    const permissionsSelection = groups.find(group => group.id === permissionsGroup);
    const metrics = [
        ["Total Groups", groups.length],
        ["Assigned Students", new Set(groups.flatMap(group => group.members.map(member => member.userId))).size],
        ["Groups Without Members", groups.filter(group => !group.members.length).length],
    ];
    return <>
        <div className={styles.toolbar}><p className="dashboard-context">Create and manage your research groups.</p><button onClick={() => setCreating(true)}>New Group</button></div>
        <dl className={`${styles.metrics} dashboard-metrics`} aria-label="Research group summary">{metrics.map(([label, count]) => <div className="dashboard-panel" key={label}><dt>{label}</dt><dd>{count}</dd></div>)}</dl>
        <p role="status" className={notice || refreshing ? "research-notice" : undefined}>{refreshing ? "Updating research groups..." : notice}</p>
        <section className={`dashboard-panel ${styles.directory}`} aria-labelledby="directory-heading">
            <h2 id="directory-heading">My Research Groups</h2>
            <label htmlFor="group-search">Search groups</label>
            <input id="group-search" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Group name, strand or section" />
            {search && <button className={shared.toggle} onClick={() => setSearch("")}>Clear search</button>}
            {!groups.length ? <p className={styles.empty}>You have no research groups yet. Select New Group to create one.</p> : !filtered.length ? <p className={styles.empty}>No Matching Groups. Try another group name, strand or section, or clear your search.</p> : <ul className={styles.groups}>{filtered.map(group => <li key={group.id}>
                <div className={styles.groupRow}><h3><button className={styles.row} id={`group-toggle-${group.id}`} aria-expanded={expanded === group.id} aria-controls={`group-details-${group.id}`} onClick={() => setExpanded(expanded === group.id ? null : group.id)}>
                    <span className={styles.summary}><strong>{value(group.groupName)}</strong><span className={styles.metadata}>{value(group.strand)} · {value(group.section)} · {value(group.schoolYear)}</span><span className={styles.metadata}>{group.members.length} {group.members.length === 1 ? "member" : "members"} · {group.projects.length} {group.projects.length === 1 ? "project" : "projects"} · {value(group.status)}</span><span className={styles.metadata}>Leader: {group.leaderName || "Not appointed"} · {group.permissionMode === "legacy" ? "Legacy" : "Leader-managed"}</span></span>
                    <span className={styles.disclosure}>{expanded === group.id ? "Hide" : "Details"}</span>
                </button></h3><button className={shared.toggle} aria-label={`Members & Permissions: ${group.groupName}`} aria-haspopup="dialog" onClick={() => { setPermissionsBusy(false); setPermissionsGroup(group.id); }}>Members</button></div>
                <div id={`group-details-${group.id}`} role="region" aria-labelledby={`group-toggle-${group.id}`} hidden={expanded !== group.id} className={styles.details}>
                    <h4>Research Projects ({group.projects.length})</h4>
                    {!group.projects.length ? <p>This group has no research projects yet.</p> : <ul className={styles.projects}>{group.projects.map(project => <li key={project.id}><strong>{value(project.title)}</strong><span className="form-help">{value(project.status)}</span><button type="button" className={shared.toggle} aria-label={`Research progress for ${value(project.title)}`} aria-expanded={progressPaper === project.id} onClick={() => setProgressPaper(progressPaper === project.id ? null : project.id)}>Research progress</button>{expanded === group.id && progressPaper === project.id && <ResearchProgress paperId={project.id} />}</li>)}</ul>}
                </div>
            </li>)}</ul>}
        </section>
        {creating && <ResearchDialog title="Create Research Group" submitLabel="Create Research Group" showCancel action={createResearchGroupAction} onClose={() => setCreating(false)} onSuccess={() => { setCreating(false); setNotice("Research group created successfully."); refresh(); }}>
            {([{ key: "groupName", label: "Group Name", max: 100 }, { key: "strand", label: "Strand", max: 50 }, { key: "section", label: "Section", max: 50 }, { key: "schoolYear", label: "School Year", max: 20 }]).map(field => <div key={field.key}><label htmlFor={`new-${field.key}`}>{field.label}</label><input id={`new-${field.key}`} name={field.key} required maxLength={field.max} /></div>)}
        </ResearchDialog>}
        {permissionsSelection && <MembersPermissionsSurface busy={permissionsBusy || managing !== null} onClose={() => setPermissionsGroup(null)}>
            <GroupPermissions key={`${permissionsSelection.id}-${permissionsSelection.members.map(m => m.id).join("-")}`} groupId={permissionsSelection.id} embedded
                onBusyChange={setPermissionsBusy} onManageMembers={() => setManaging(permissionsSelection.id)} />
        </MembersPermissionsSurface>}
        {selected && <ManageMembers key={selected.id} group={selected} refreshing={refreshing} refresh={refresh} onClose={() => setManaging(null)} />}
    </>;
}

/** Native modal follows the existing feedback dialog conventions; no enclosing form around immediate actions. */
function MembersPermissionsSurface({ children, busy, onClose }: { children: ReactNode; busy: boolean; onClose: () => void }) {
    const ref = useRef<HTMLDialogElement>(null), heading = useId();
    useEffect(() => {
        const dialog = ref.current!, previous = document.activeElement as HTMLElement | null;
        const overflow = document.body.style.overflow;
        dialog.showModal(); document.body.style.overflow = "hidden";
        return () => { dialog.close(); document.body.style.overflow = overflow; previous?.focus(); };
    }, []);
    useEffect(() => {
        const dialog = ref.current;
        if (!busy && dialog?.open && !dialog.contains(document.activeElement)) dialog.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    }, [busy]);
    return <dialog ref={ref} className={`${shared.dialog} ${styles.permissionsDialog}`} aria-labelledby={heading}
        onCancel={event => { if (event.target !== event.currentTarget) return; event.preventDefault(); if (!busy) onClose(); }}
        onKeyDown={event => {
            if (event.key !== "Tab" || (event.target as HTMLElement).closest("dialog") !== event.currentTarget) return;
            const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]')].filter(el => el.getClientRects().length && el.closest("dialog") === event.currentTarget);
            const first = controls[0], last = controls[controls.length - 1];
            if (!first) { event.preventDefault(); return; }
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }}>
        <div className={shared.dialogHeader}><h2 id={heading}>Members &amp; Permissions</h2><button type="button" className={shared.toggle} disabled={busy} onClick={onClose} aria-label="Close Members & Permissions">Close</button></div>
        {children}
    </dialog>;
}

function ManageMembers({ group, onClose, refreshing, refresh }: { group: Group; onClose: () => void; refreshing: boolean; refresh: () => void }) {
    const [students, setStudents] = useState<Student[] | null>(null);
    const [loadError, setLoadError] = useState("");
    const [studentId, setStudentId] = useState("");
    const [removing, setRemoving] = useState<Group["members"][number] | null>(null);
    const [notice, setNotice] = useState("");
    const confirmation = useRef<HTMLParagraphElement>(null);
    const [revision, setRevision] = useState(0);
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
    return <ResearchDialog title={`Manage Members: ${value(group.groupName)}`} submitLabel={removing ? "Remove" : "Add Student"} showCancel busy={refreshing}
        submitDisabled={!removing && (group.status !== "active" || !studentId || !students || !!loadError)} onClose={onClose}
        action={async () => removing ? removeGroupMemberAction(group.id, removing.userId) : addGroupMemberAction(group.id, Number(studentId))}
        onSuccess={() => { setNotice(removing ? `${name(removing)} removed from ${group.groupName}.` : `Student added to ${group.groupName}.`); setRemoving(null); setStudentId(""); setStudents(null); setLoadError(""); setRevision(current => current + 1); refresh(); }}>
        <p role="status" className={notice || refreshing ? "research-notice" : undefined}>{refreshing ? "Updating members..." : notice}</p>
        {removing ? <>
            <p ref={confirmation} tabIndex={-1}>Remove <strong>{name(removing)}</strong> from <strong>{group.groupName}</strong>?</p>
            <p>If this member is the Group Leader, leadership becomes vacant and effective delegated permissions are suspended. Other members&apos; stored grants are preserved.</p>
            <button type="button" className={shared.toggle} onClick={() => { const id = removing.userId; setRemoving(null); requestAnimationFrame(() => document.getElementById(`remove-member-${id}`)?.focus()); }}>Cancel removal</button>
        </> : <>
            <h3>Current Members ({group.members.length})</h3>
            {!group.members.length ? <p>No students are currently assigned to this group.</p> : <ul className={styles.members}>{group.members.map(member => <li key={member.id}><div><strong>{name(member)}</strong><span className="form-help">{member.email}</span></div><button id={`remove-member-${member.userId}`} type="button" className={shared.toggle} aria-label={`Remove ${name(member)}`} onClick={() => setRemoving(member)}>Remove</button></li>)}</ul>}
            <div><label htmlFor="assign-student">Add Student</label>
                {group.status !== "active" ? <p>Students can only be added to active research groups.</p> : loadError ? <p role="alert">{loadError}</p> : students === null ? <p role="status">Loading eligible students...</p> : !students.length ? <p>No eligible students are available to assign.</p> : <select id="assign-student" value={studentId} onChange={event => setStudentId(event.target.value)} required><option value="">Select a student</option>{students.map(student => <option key={student.id} value={student.id}>{name(student)} ({student.email})</option>)}</select>}
            </div>
        </>}
    </ResearchDialog>;
}
