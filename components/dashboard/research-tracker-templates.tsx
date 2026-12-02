"use client";
import { useEffect, useId, useState } from "react";
import { readResearchMilestoneTemplatesAction, mutateResearchMilestoneTemplateAction } from "@/lib/actions/research-milestone-template.action";
import ResearchDialog from "./research-dialog";
import ReloadControl from "./reload-control";
import NavigationIcon from "./navigation-icon";
import styles from "./research-tracker.module.css";
import ResearchTrackerImport, { TrackerWorkbookDownload } from "./research-tracker-import";
type Directory = Extract<Awaited<ReturnType<typeof readResearchMilestoneTemplatesAction>>, { success: true }>["data"];
type Requirement = { key: string; title: string; description: string; completionCriteria: string; verificationType: string; displaySequence: number; baselineDueDate: string };
export default function ResearchTrackerTemplates() {
    const id = useId();
    const [data, setData] = useState<Directory | null>(null), [error, setError] = useState("");
    const [page, setPage] = useState(1), [selectedId, setSelectedId] = useState<number | undefined>(), [version, setVersion] = useState(0);
    const [loading, setLoading] = useState(true), [modal, setModal] = useState<"create" | "update" | "activate" | "revise" | null>(null);
    const [importTarget, setImportTarget] = useState<{ id: number; name: string; schoolYear: string } | null>(null);
    useEffect(() => {
        let active = true;
        readResearchMilestoneTemplatesAction({ page, ...(selectedId ? { templateId: selectedId } : {}) }).then(result => {
            if (!active) return; setData(result.success ? result.data : null); setError(result.success ? "" : result.message); setLoading(false);
        }).catch(() => { if (active) { setError("Templates could not be loaded. Reload to try again."); setLoading(false); } });
        return () => { active = false; };
    }, [page, selectedId, version]);
    function reload() { setLoading(true); setData(null); setModal(null); setVersion(v => v + 1); }
    const selected = data?.selected;
    return <section className={`dashboard-panel ${styles.panel}`} aria-labelledby={id} aria-busy={loading}>
        <div className={styles.toolbar}><h2 id={id}>Institutional templates</h2><ReloadControl label="Reload templates" loading={loading} onClick={reload} /></div>
        <p>Templates begin empty. Activated requirements remain immutable; new draft revisions affect future papers only.</p>
        <p role="status">{loading ? "Loading templates…" : error}</p>
        <div className={`${styles.actions} ${styles.templateEntryActions}`}><button type="button" onClick={() => setModal("create")}>Create draft template</button>
        <TrackerWorkbookDownload /></div>
        <p className={styles.guard}><strong>Activation guarded.</strong> Drafts can be prepared and reviewed; activation remains unavailable pending operational release prerequisites.</p>
        {data && <>
            {!data.rows.length && <p>No templates configured.</p>}
            <ul className={styles.directory}>{data.rows.map(row => <li key={row.id}>
                <button type="button" onClick={() => { if (row.id === selectedId) return; setLoading(true); setSelectedId(row.id); }}>{row.name} · {row.schoolYear} · {row.lifecycleState}</button>
            </li>)}</ul>
            <div className={styles.pagination} data-icon-pagination role="navigation" aria-label="Template pages"><button type="button" aria-label="Previous templates" title="Previous templates" disabled={page === 1 || loading} onClick={() => { setLoading(true); setSelectedId(undefined); setPage(p => p - 1); }}><NavigationIcon name="arrow-left" size={18} /></button>
                <span aria-current="page">Page {page}</span><button type="button" aria-label="Next templates" title="Next templates" disabled={!data.hasMore || loading} onClick={() => { setLoading(true); setSelectedId(undefined); setPage(p => p + 1); }}><NavigationIcon name="arrow-right" size={18} /></button></div>
            {selected && <section className={styles.selectedTemplate} aria-label={`Template ${selected.name}`}>
                <h3>{selected.name}</h3><p>{selected.schoolYear} · {selected.lifecycleState} · revision {selected.revision}</p>
                {selected.activatedAt && <p>Activated {new Date(selected.activatedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</p>}
                <ol>{selected.requirements.map(row => <li key={row.id}><strong>{row.title}</strong><p className={styles.prose}>{row.description}</p><p className={styles.prose}>Criteria: {row.completionCriteria || "Not specified"}</p>
                    <p>{row.verificationType} · sequence {row.displaySequence} · deadline {row.baselineDueDate}</p></li>)}</ol>
                <div className={styles.actions}>{selected.lifecycleState === "Draft" ? <><button type="button" onClick={() => setModal("update")}>Edit draft requirements</button>
                    <button type="button" onClick={() => setImportTarget({ id: selected.id, name: selected.name, schoolYear: selected.schoolYear })}>Import Excel</button>
                    <button type="button" disabled={!selected.requirements.length} onClick={() => setModal("activate")}>Review activation</button></>
                    : <button type="button" onClick={() => setModal("revise")}>Create new draft revision</button>}</div>
            </section>}
        </>}
        {importTarget && <ResearchTrackerImport target={importTarget} onClose={() => setImportTarget(null)} onSaved={reload} />}
        {(modal === "create" || modal === "update") && <TemplateEditor key={modal} mode={modal} template={modal === "update" ? selected ?? null : null} onClose={() => setModal(null)} onSaved={reload} />}
        {(modal === "activate" || modal === "revise") && selected && <ResearchDialog title={modal === "activate" ? "Template activation prerequisites" : "Create draft revision"}
            showCancel submitDisabled={modal === "activate"} submitLabel={modal === "activate" ? "Activation guarded" : "Create new draft"} onClose={() => setModal(null)} onSuccess={reload}
            action={() => mutateResearchMilestoneTemplateAction({ operation: modal, templateId: selected.id, expectedRevision: selected.revision })}>
            {modal === "activate" ? <p>Activation remains unavailable until RT-C establishes the compatible operational release, database verification and required privileges, and excludes older incompatible writable deployments. This template will remain a Draft.</p>
                : <p>This creates an independent Draft. Existing papers, requirements and verification history remain unchanged.</p>}
        </ResearchDialog>}
    </section>;
}
function TemplateEditor({ mode, template, onClose, onSaved }: { mode: "create" | "update"; template: Directory["selected"]; onClose: () => void; onSaved: () => void }) {
    const id = useId();
    const [requirements, setRequirements] = useState<Requirement[]>(() => template?.requirements.map(row => ({ ...row, key: String(row.id) })) ?? []);
    const [serial, setSerial] = useState(0);
    return <ResearchDialog title={mode === "create" ? "Create draft template" : "Edit draft template"} showCancel initialFocus="first" submitLabel="Save draft" onClose={onClose} onSuccess={onSaved}
        action={form => mutateResearchMilestoneTemplateAction({ operation: mode, ...(mode === "update" && template ? { templateId: template.id, expectedRevision: template.revision } : {}),
            draft: { name: form.get("name"), schoolYear: form.get("schoolYear"), requirements: requirements.map((_, index) => ({ title: form.get(`r${index}-title`),
                description: form.get(`r${index}-description`), completionCriteria: form.get(`r${index}-criteria`), verificationType: form.get(`r${index}-type`),
                displaySequence: Number(form.get(`r${index}-sequence`)), baselineDueDate: form.get(`r${index}-deadline`) })) } })}>
        <label htmlFor={`${id}-name`}>Template name</label><input id={`${id}-name`} name="name" required maxLength={200} defaultValue={template?.name} />
        <label htmlFor={`${id}-year`}>School year (YYYY-YYYY)</label><input id={`${id}-year`} name="schoolYear" required pattern="[1-9][0-9]{3}-[1-9][0-9]{3}" maxLength={9} defaultValue={template?.schoolYear} placeholder="2026-2027" />
        {!requirements.length && <p>No requirements yet. Add your institutional requirements from scratch.</p>}
        {requirements.map((row, index) => <fieldset key={row.key} className={styles.requirementEditor}><legend>Requirement {index + 1}</legend>
            <label htmlFor={`${id}-${row.key}-title`}>Title</label><input id={`${id}-${row.key}-title`} name={`r${index}-title`} required maxLength={200} defaultValue={row.title} />
            <label htmlFor={`${id}-${row.key}-description`}>Description</label><textarea id={`${id}-${row.key}-description`} name={`r${index}-description`} maxLength={2000} defaultValue={row.description} />
            <label htmlFor={`${id}-${row.key}-criteria`}>Completion criteria</label><textarea id={`${id}-${row.key}-criteria`} name={`r${index}-criteria`} maxLength={2000} defaultValue={row.completionCriteria} />
            <label htmlFor={`${id}-${row.key}-type`}>Verification type</label><select id={`${id}-${row.key}-type`} name={`r${index}-type`} defaultValue={row.verificationType}><option value="manual">Manual</option><option value="manuscript">Approved manuscript</option></select>
            <label htmlFor={`${id}-${row.key}-sequence`}>Display sequence</label><input id={`${id}-${row.key}-sequence`} name={`r${index}-sequence`} type="number" required min={0} max={999} defaultValue={row.displaySequence} />
            <label htmlFor={`${id}-${row.key}-deadline`}>Fixed institutional deadline</label><input id={`${id}-${row.key}-deadline`} name={`r${index}-deadline`} type="date" required min="1900-01-01" max="9999-12-31" defaultValue={row.baselineDueDate} />
            <button type="button" onClick={() => setRequirements(items => items.filter(item => item.key !== row.key))}>Remove requirement {index + 1}</button>
        </fieldset>)}
        <button type="button" disabled={requirements.length >= 1000} onClick={() => { setRequirements(rows => [...rows, { key: `new-${serial}`, title: "", description: "", completionCriteria: "", verificationType: "manual", displaySequence: rows.length, baselineDueDate: "" }]); setSerial(n => n + 1); }}>Add requirement</button>
        <p>Sequence controls presentation only. A nonempty template is required for activation.</p>
    </ResearchDialog>;
}
