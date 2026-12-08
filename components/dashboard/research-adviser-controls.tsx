"use client";
import { useEffect, useState } from "react";
import { useDesktopTools } from "./platform-availability";
import { useRouter } from "next/navigation";
import ResearchDialog from "./research-dialog";
import { assignResearchAdviserAction, designateResearchAdviserAction, getGroupResearchAdviserAction } from "@/lib/actions/research-supervision.action";
import type { MainAdviserConfiguration } from "@/types/research-supervision";
import groupStyles from "./adviser-groups.module.css";
import styles from "./admin-users.module.css";
import NavigationIcon from "./navigation-icon";
import { renameAdviserGroupAction } from "@/lib/actions/research-supervision.action";

export function GroupNameControl({ groupId, name }: { groupId: number; name: string }) {
    const desktop = useDesktopTools();
    const router = useRouter();
    const [open, setOpen] = useState(false), [blocked, setBlocked] = useState(false);
    if (!desktop) return null;
    return <><button type="button" className={groupStyles.renameButton} disabled={blocked} aria-label="Edit group name" title="Edit group name" onClick={event => { event.stopPropagation(); setOpen(true); }}><NavigationIcon name="pencil" size={16} /></button>
        {open && <ResearchDialog title="Edit group name" showCancel submitLabel="Confirm name" submitDisabled={blocked}
            onClose={() => setOpen(false)} onSuccess={() => { setOpen(false); router.refresh(); }} action={async form => {
                try {
                    const result = await renameAdviserGroupAction({ groupId, expectedName: name, name: String(form.get("name") ?? ""), confirmed: true });
                    if (!result.success) setBlocked(true);
                    return result;
                } catch { setBlocked(true); return { success: false, message: "Change unconfirmed. Reload and verify before retrying." }; }
            }}><label>Group name<input name="name" defaultValue={name} required maxLength={100} /></label>
            <p>Confirm the display name for this group.</p>{blocked && <p role="alert">Reload to verify the current group name before retrying.</p>}
        </ResearchDialog>}</>;
}

export function AdminResearchAdvisers({ configuration }: { configuration: MainAdviserConfiguration }) {
    const router = useRouter();
    const [position, setPosition] = useState<1 | 2 | null>(null);
    const [selected, setSelected] = useState("");
    const [blocked, setBlocked] = useState(false);
    const eligible = configuration.eligibleAdvisers.filter(a => a.id !== configuration.current?.id &&
        !configuration.researchAdvisers.some(ra => ra.id === a.id && ra.position !== position));
    const currentPosition = position === null ? null : configuration.researchAdvisers.find(adviser => adviser.position === position) ?? null;
    const selectedAdviser = eligible.find(adviser => adviser.id === Number(selected));
    const sameDesignation = selected === String(currentPosition?.id ?? "");
    const submitLabel = sameDesignation ? "Confirm designation" : !selected ? "Confirm removal" : currentPosition ? "Confirm replacement" : "Confirm designation";
    return <section className={styles.researchAdviserGroup} aria-labelledby="research-adviser-heading">
        <div className={styles.researchAdviserHeader}>
            <h3 id="research-adviser-heading">Research Adviser positions</h3>
            <p>Up to two positions for active Advisers.</p>
        </div>
        <ol className={styles.researchDesignationList}>
        {[1, 2].map(slot => {
            const current = configuration.researchAdvisers.find(a => a.position === slot);
            const state = !current ? "vacant" : current.eligible ? "designated" : "needs-replacement";
            return <li className={styles.researchDesignationRow} key={slot}>
                <div className={styles.researchPositionDetails}>
                    <div className={styles.researchPositionHeader}>
                        <h4>Research Adviser {slot}</h4>
                        <span className={styles.researchPositionState} data-state={state}>{!current ? "Vacant" : current.eligible ? "Designated" : "Needs replacement"}</span>
                    </div>
                    {current && <div className={styles.researchPerson}><strong>{current.firstName} {current.lastName}</strong><span>{current.email}</span></div>}
                </div>
                <button type="button" disabled={blocked} aria-label={`${current ? current.eligible ? "Change" : "Replace" : "Designate"} Research Adviser ${slot}`}
                    onClick={() => { setPosition(slot as 1 | 2); setSelected(current ? String(current.id) : ""); }}>
                    {current ? current.eligible ? "Change designation" : "Replace Adviser" : "Designate Adviser"}
                </button>
            </li>;
        })}
        </ol>
        {position !== null && <ResearchDialog title={`Research Adviser ${position}`} showCancel submitLabel={submitLabel} submitDisabled={blocked}
            onClose={() => setPosition(null)} onSuccess={() => { setPosition(null); router.refresh(); }} action={async () => {
                try {
                    const result = await designateResearchAdviserAction({ position, adviserId: selected ? Number(selected) : null, expectedRevision: configuration.revision, confirmed: true });
                    if (!result.success) setBlocked(true);
                    return result;
                } catch { setBlocked(true); return { success: false, message: "Change unconfirmed. Reload and verify before retrying." }; }
            }}>
            <label>New designation<select value={selected} disabled={blocked} onChange={e => setSelected(e.target.value)}>
                <option value="">No Adviser</option>{eligible.map(a => <option key={a.id} value={a.id}>{a.firstName} {a.lastName} ({a.email})</option>)}
            </select></label>
            <div className={styles.confirmation}>
                <p>Current designation: {currentPosition ? `${currentPosition.firstName} ${currentPosition.lastName} (${currentPosition.email})` : "Vacant"}</p>
                <p>New designation: {selectedAdviser ? `${selectedAdviser.firstName} ${selectedAdviser.lastName} (${selectedAdviser.email})` : currentPosition ? "No Adviser (remove designation)" : "No Adviser (position remains vacant)"}</p>
            </div>
            <p className="form-help">Replacing or removing this Adviser ends their assigned-group authority. Historical work remains attributed to its original author.</p>
            {blocked && <p role="alert">Close and reload the page to verify the configuration before another change.</p>}
        </ResearchDialog>}
    </section>;
}

type GroupConfiguration = NonNullable<Awaited<ReturnType<typeof getGroupResearchAdviserAction>>>;
export function GroupResearchAdviser({ groupId, summary }: { groupId: number; summary: string }) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    return <div className={groupStyles.adviserAssignment}><p><span>Assigned Research Adviser</span><strong>{summary}</strong></p><button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>Assign Research Adviser</button>
        {open && <GroupAssignmentDialog groupId={groupId} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); router.refresh(); }} />}
    </div>;
}
function GroupAssignmentDialog({ groupId, onClose, onSaved }: { groupId: number; onClose: () => void; onSaved: () => void }) {
    const [data, setData] = useState<GroupConfiguration | null>(null);
    const [selected, setSelected] = useState("");
    const [message, setMessage] = useState("Loading current assignment…");
    const [blocked, setBlocked] = useState(false);
    useEffect(() => {
        let current = true;
        getGroupResearchAdviserAction(groupId).then(result => {
            if (!current) return;
            if (!result) { setMessage("Assignment unavailable. Close and reload before continuing."); return; }
            setData(result); setSelected(result.designationId === null ? "" : String(result.designationId)); setMessage("");
        }).catch(() => { if (current) setMessage("Assignment unavailable. Close and reload before continuing."); });
        return () => { current = false; };
    }, [groupId]);
    const currentAdviser = data?.eligible.find(adviser => adviser.id === data.designationId);
    const selectedAdviser = data?.eligible.find(adviser => adviser.id === Number(selected));
    const currentAssignment = !data ? "" : data.designationId === null
        ? "Directly Managed by MRA"
        : currentAdviser ? `${currentAdviser.firstName} ${currentAdviser.lastName}` : "Current Adviser unavailable";
    const proposedAssignment = !data ? "" : selected
        ? selectedAdviser ? `${selectedAdviser.firstName} ${selectedAdviser.lastName}` : "Selected Adviser unavailable"
        : "Directly Managed by MRA";
    const unchanged = data !== null && selected === String(data.designationId ?? "");
    const submitLabel = !data || unchanged
        ? "Confirm assignment"
        : selected ? data.designationId === null ? "Confirm assignment" : "Confirm replacement"
            : "Confirm direct management";
    return <ResearchDialog title="Assign Research Adviser" className={groupStyles.assignmentDialog} showCancel submitLabel={submitLabel} onClose={onClose} onSuccess={onSaved}
        submitDisabled={!data?.active || blocked} action={async () => {
            if (!data || blocked) return { success: false, message: "Reload before continuing." };
            try {
                const result = await assignResearchAdviserAction({ groupId, designationId: selected ? Number(selected) : null, expectedRevision: data.revision, confirmed: true });
                if (!result.success) setBlocked(true);
                return result;
            } catch { setBlocked(true); return { success: false, message: "Change unconfirmed. Reload and verify before retrying." }; }
        }}>
        {message && <p role="status">{message}</p>}
        {data && <><dl className={groupStyles.assignmentSummary}><div><dt>Current assignment</dt><dd>{currentAssignment}</dd></div><div><dt>After saving</dt><dd>{proposedAssignment}</dd></div></dl><label>Assign to Research Adviser<select value={selected} disabled={blocked || !data.active} onChange={e => setSelected(e.target.value)}>
            <option value="">Directly Managed by MRA</option>{data.eligible.map(a => <option key={a.id} value={a.id}>{a.firstName} {a.lastName}</option>)}
        </select></label><p>Group ownership and academic decision authority remain with the MRA. Direct management removes the Research Adviser assignment.</p>
        {!data.active && <p>Assignments require an active group.</p>}</>}
        {blocked && <p role="alert">Close and reload to verify the current assignment before retrying.</p>}
    </ResearchDialog>;
}
