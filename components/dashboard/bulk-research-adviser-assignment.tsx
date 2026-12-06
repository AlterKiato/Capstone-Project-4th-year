"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ResearchDialog from "./research-dialog";
import { bulkAssignResearchAdviserAction, getBulkResearchAdviserAssignmentsAction } from "@/lib/actions/research-supervision.action";
import { assignmentChanges, defaultAssignmentYear, filterAssignmentGroups, type AssignmentFilters } from "@/lib/research-adviser-assignment";
import styles from "./bulk-research-adviser-assignment.module.css";

type Configuration = NonNullable<Awaited<ReturnType<typeof getBulkResearchAdviserAssignmentsAction>>>;
export default function BulkResearchAdviserAssignment() {
    const [open, setOpen] = useState(false);
    const router = useRouter();
    return <><button type="button" className={styles.trigger} onClick={() => setOpen(true)}>Assign Research Advisers</button>
        {open && <AssignmentDialog onClose={() => setOpen(false)} onSaved={() => { setOpen(false); router.refresh(); }} />}</>;
}
export function AssignmentDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
    const [data, setData] = useState<Configuration | null>(null);
    const [message, setMessage] = useState("Loading groups and current assignments…");
    const [blocked, setBlocked] = useState(false);
    const [filters, setFilters] = useState<AssignmentFilters>({ schoolYear: "", strand: "", section: "" });
    const [selected, setSelected] = useState<number[]>([]);
    const [target, setTarget] = useState("");
    const [confirmed, setConfirmed] = useState(false);
    const list = useRef<HTMLDivElement>(null);
    const [moreBelow, setMoreBelow] = useState(false);
    useEffect(() => {
        let current = true;
        getBulkResearchAdviserAssignmentsAction().then(result => {
            if (!current) return;
            if (!result) { setMessage("Assignments unavailable. Close and reload before continuing."); return; }
            setData(result); setFilters({ schoolYear: defaultAssignmentYear([...result.catalog, ...result.groups].map(g => g.schoolYear)), strand: "", section: "" }); setMessage("");
        }).catch(() => { if (current) setMessage("Assignments unavailable. Close and reload before continuing."); });
        return () => { current = false; };
    }, []);
    const groups = useMemo(() => filterAssignmentGroups(data?.groups ?? [], filters), [data, filters]);
    useEffect(() => {
        const element = list.current;
        if (!element) return;
        const update = () => setMoreBelow(element.scrollTop + element.clientHeight < element.scrollHeight - 2);
        update(); const observer = new ResizeObserver(update); observer.observe(element);
        element.addEventListener("scroll", update);
        return () => { observer.disconnect(); element.removeEventListener("scroll", update); };
    }, [groups]);
    const designationId = target ? Number(target) : null;
    const changes = assignmentChanges(data?.groups ?? [], selected, designationId);
    const catalog = data ? [...data.catalog, ...data.groups] : [];
    const years = [...new Set(catalog.map(g => g.schoolYear))].sort().reverse();
    const strands = [...new Set(catalog.filter(g => !filters.schoolYear || g.schoolYear === filters.schoolYear).map(g => g.strand))].sort();
    const sections = [...new Set(catalog.filter(g => (!filters.schoolYear || g.schoolYear === filters.schoolYear) && (!filters.strand || g.strand === filters.strand)).map(g => g.section))].sort();
    function changeFilter(next: AssignmentFilters) { setFilters(next); setSelected([]); setConfirmed(false); }
    const targetName = data?.eligible.find(a => a.id === designationId);
    const summary = targetName ? `${targetName.firstName} ${targetName.lastName}` : "Directly Managed by MRA";
    const confirmationText = changes.length
        ? `I confirm ${changes.length} assignment ${changes.length === 1 ? "change" : "changes"} to ${summary}.`
        : "No assignment changes to confirm.";
    return <ResearchDialog title="Assign Research Advisers" className={styles.dialog} showCancel cancelFirst scrollContent iconClose initialFocus="first"
        submitLabel="Apply assignment" submitDisabled={!data || blocked || !changes.length || selected.length > 200 || !confirmed}
        onClose={onClose} onSuccess={onSaved} footerControls={<label className={styles.confirm}><input type="checkbox" checked={confirmed} disabled={!changes.length || blocked} onChange={e => setConfirmed(e.target.checked)} />{confirmationText}</label>}
        action={async () => {
            if (!data || blocked || !confirmed || !changes.length) return { success: false, message: "Review the selected groups and confirm." };
            try {
                const result = await bulkAssignResearchAdviserAction({ groups: data.groups.filter(g => selected.includes(g.id)).map(g => ({ groupId: g.id, expectedRevision: g.revision })), designationId, confirmed: true });
                if (!result.success) setBlocked(true);
                return result;
            } catch { setBlocked(true); return { success: false, message: "Change unconfirmed. Close and reload to verify before retrying." }; }
        }}>
        {message && <p role="status">{message}</p>}
        {data && <div className={styles.split}>
            <section className={styles.groups} aria-label="Group selection">
                <div className={styles.filters}>
                    <label>School year<select value={filters.schoolYear} onChange={e => changeFilter({ schoolYear: e.target.value, strand: "", section: "" })}><option value="">All school years</option>{years.map(y => <option key={y}>{y}</option>)}</select></label>
                    <label>Strand<select value={filters.strand} onChange={e => changeFilter({ ...filters, strand: e.target.value, section: "" })}><option value="">All strands</option>{strands.map(s => <option key={s}>{s}</option>)}</select></label>
                    <label>Section<select value={filters.section} onChange={e => changeFilter({ ...filters, section: e.target.value })}><option value="">All sections</option>{sections.map(s => <option key={s}>{s}</option>)}</select></label>
                </div>
                <div className={styles.selection}><label><input type="checkbox" disabled={!groups.length || groups.length > 200 || blocked} checked={!!groups.length && groups.every(g => selected.includes(g.id))} onChange={e => { setSelected(e.target.checked ? groups.map(g => g.id) : []); setConfirmed(false); }} />Select all filtered ({groups.length})</label>
                    <button type="button" disabled={!selected.length || blocked} onClick={() => { setSelected([]); setConfirmed(false); }}>Clear selection</button></div>
                <p className={styles.count} aria-live="polite">{selected.length} selected · maximum 200 groups per batch.</p>
                <div ref={list} className={styles.list} role="region" aria-label="Filtered active research groups" tabIndex={0}>
                    {groups.length ? groups.map(g => { const adviser = data.eligible.find(a => a.id === g.designationId); return <label className={`${styles.row} ${selected.includes(g.id) ? styles.selected : ""}`} key={g.id}>
                        <input type="checkbox" disabled={blocked || !selected.includes(g.id) && selected.length >= 200} checked={selected.includes(g.id)} onChange={e => { setSelected(previous => e.target.checked ? [...previous, g.id] : previous.filter(id => id !== g.id)); setConfirmed(false); }} />
                        <span><strong>{g.name}</strong><span>{g.strand} · {g.section} · {g.schoolYear}</span><span>Current Adviser: {adviser ? `${adviser.firstName} ${adviser.lastName}` : g.designationId ? "Unavailable Research Adviser" : "Directly Managed by MRA"}</span></span>
                    </label>; }) : <p>No active groups match these filters.</p>}
                </div>
                <p className={styles.scrollHint} aria-live="polite">{moreBelow ? "Scroll to see more groups." : `${groups.length} matching active group(s)`}</p>
            </section>
            <section className={styles.summary} aria-label="Assignment destination and summary">
                <label>Assign selected groups to<select value={target} disabled={blocked} onChange={e => { setTarget(e.target.value); setConfirmed(false); }}><option value="">Directly Managed by MRA ({data.groups.filter(g => g.designationId === null).length})</option>
                    {data.eligible.map(a => <option value={a.id} key={a.id}>{a.firstName} {a.lastName} ({data.groups.filter(g => g.designationId === a.id).length} groups)</option>)}</select></label>
                {!data.eligible.length && <p>No eligible Research Advisers are currently designated. Direct MRA management remains available.</p>}
                <h3>Review changes</h3>
                <dl className={styles.reviewSummary}>
                    <div><dt>Will change</dt><dd>{changes.length}</dd></div>
                    <div><dt>Already assigned</dt><dd>{selected.length - changes.length}</dd></div>
                </dl>
                <p>Changes will assign selected groups to <strong>{summary}</strong>. Groups already assigned there remain unchanged.</p>
                <p>All selected groups are checked together before saving. Assignment history and academic records remain intact.</p>
                {blocked && <p role="alert">Close and reload to verify current assignments before another change.</p>}
            </section>
        </div>}
    </ResearchDialog>;
}
