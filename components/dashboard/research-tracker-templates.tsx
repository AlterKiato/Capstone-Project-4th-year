"use client";
import { useEffect, useId, useState } from "react";
import { readResearchMilestoneTemplatesAction, mutateResearchMilestoneTemplateAction } from "@/lib/actions/research-milestone-template.action";
import ResearchDialog from "./research-dialog";
import ReloadControl from "./reload-control";
import NavigationIcon from "./navigation-icon";
import { TrackerTabSkeleton } from "./dashboard-skeleton";
import styles from "./research-tracker.module.css";
import ResearchTrackerImport, { TrackerWorkbookDownload } from "./research-tracker-import";
import { taskDueDate } from "@/lib/workspace/task-board-view";
type Directory = Extract<Awaited<ReturnType<typeof readResearchMilestoneTemplatesAction>>, { success: true }>["data"];
type Requirement = { id: number; key: string; title: string; description: string; completionCriteria: string; verificationType: string; displaySequence: number; baselineDueDate: string };
export default function ResearchTrackerTemplates() {
    const id = useId();
    const [data, setData] = useState<Directory | null>(null), [error, setError] = useState("");
    const [page, setPage] = useState(1), [selectedId, setSelectedId] = useState<number | undefined>(), [version, setVersion] = useState(0);
    const [loading, setLoading] = useState(true), [modal, setModal] = useState<"update" | "activate" | "revise" | "delete" | null>(null);
    const [importTarget, setImportTarget] = useState<{ id: number; name: string; schoolYear: string } | "create" | null>(null);
    useEffect(() => {
        let active = true;
        readResearchMilestoneTemplatesAction({ page, ...(selectedId ? { templateId: selectedId } : {}) }).then(result => {
            if (!active) return; setData(result.success ? result.data : null); setError(result.success ? "" : result.message); setLoading(false);
        }).catch(() => { if (active) { setError("Templates could not be loaded. Reload to try again."); setLoading(false); } });
        return () => { active = false; };
    }, [page, selectedId, version]);
    function reload() { setLoading(true); setData(null); setModal(null); setVersion(v => v + 1); }
    const selected = data?.selected;
    const activationReady = !loading && data?.activationReady === true;
    return <section className={`dashboard-panel ${styles.panel} ${styles.templateWorkspace}`} aria-labelledby={id} aria-busy={loading}>
        <header className={styles.templateHeader}><div><h2 id={id}>Institutional templates</h2><p>Import requirements from Excel, review the Draft, then activate for future papers.</p></div>
            <div className={`${styles.actions} ${styles.templateEntryActions}`}><button type="button" onClick={() => setImportTarget("create")}>Import Excel</button><TrackerWorkbookDownload /><ReloadControl label="Reload templates" loading={loading} onClick={reload} /></div></header>
        <details className={styles.templateGate}><summary>{activationReady ? "Local activation available" : "Activation guarded"}</summary><p>{activationReady ? "Review requirements before activating. Existing papers will not change." : "Drafts can be prepared and reviewed. Activation remains unavailable pending operational release prerequisites."} Active and Historical templates are read-only; create a Draft revision to change requirements for future papers.</p></details>
        {loading && !data ? <TrackerTabSkeleton label="Loading templates…" tab="templates" main />
            : <p className={loading && data ? styles.loadingStatus : undefined} role={error ? "alert" : "status"}>{loading ? "Updating templates…" : error}</p>}
        {data && <>
            {!data.rows.length && !selected ? <div className={styles.templateEmpty}><h3>No templates yet</h3><p>Download the Excel template to prepare your requirements, then choose Import Excel.</p></div> : <div className={styles.templateLayout}>
            <aside className={styles.templateLibrary} aria-label="Template library"><div className={styles.templateLibraryHeading}><h3>Templates</h3><span>{data.rows.length} on this page</span></div>
            <ul className={styles.templateChoices}>{data.rows.map(row => {
                const count = row.requirementCount;
                return <li key={row.id}><button type="button" aria-label={row.name} aria-pressed={selected?.id === row.id} aria-controls={`${id}-selected`} disabled={loading} onClick={() => { if (row.id === selected?.id) return; setLoading(true); setSelectedId(row.id); }}>
                    <span className={styles.templateChoiceName}>{row.name}</span><span className={styles.templateChoiceMeta}>{row.schoolYear} · {count} {count === 1 ? "requirement" : "requirements"}</span>
                    <span className={`${styles.templateStatus} ${row.lifecycleState === "Active" ? styles.templateActive : ""}`}>{row.lifecycleState}</span>
                </button></li>;
            })}</ul>
            <div className={`${styles.pagination} ${styles.templatePages}`} data-icon-pagination role="navigation" aria-label="Template pages"><button type="button" aria-label="Previous templates" title="Previous templates" disabled={page === 1 || loading} onClick={() => { setLoading(true); setSelectedId(undefined); setPage(p => p - 1); }}><NavigationIcon name="arrow-left" size={18} /></button>
                <span aria-current="page">Page {page}</span><button type="button" aria-label="Next templates" title="Next templates" disabled={!data.hasMore || loading} onClick={() => { setLoading(true); setSelectedId(undefined); setPage(p => p + 1); }}><NavigationIcon name="arrow-right" size={18} /></button></div>
            </aside>
            {selected ? <section id={`${id}-selected`} className={styles.templateDetail} aria-label={`Template ${selected.name}`}>
                <header className={styles.templateDetailHeading}><h3>{selected.name}</h3><span className={`${styles.templateStatus} ${selected.lifecycleState === "Active" ? styles.templateActive : ""}`}>{selected.lifecycleState}</span></header>
                <div className={styles.templateMetadata}><span>{selected.schoolYear}</span><span>Revision {selected.revision}</span>{selected.activatedAt && <span>Activated <time dateTime={new Date(selected.activatedAt).toISOString()}>{new Date(selected.activatedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</time></span>}</div>
                <div className={`${styles.actions} ${styles.templateManagement}`}>{selected.lifecycleState === "Draft" ? <><button type="button" disabled={loading} onClick={() => setModal("update")}>Edit draft requirements</button>
                    <button type="button" disabled={loading} onClick={() => setImportTarget({ id: selected.id, name: selected.name, schoolYear: selected.schoolYear })}>Replace from Excel</button>
                    <button type="button" disabled={loading || !selected.requirements.length} onClick={() => setModal("activate")}>Review activation</button>
                    <button type="button" className={styles.deleteDraft} disabled={loading} onClick={() => setModal("delete")}>Delete Draft</button></>
                    : <button type="button" disabled={loading} onClick={() => setModal("revise")}>Create new draft revision</button>}</div>
                <div className={styles.templateRequirementsHeading}><h4>Requirements</h4><span>{selected.requirements.length} configured</span></div>
                {!selected.requirements.length && <p className={styles.templateEmpty}>No requirements yet. Use Replace from Excel to populate this Draft.</p>}
                <ol className={styles.templateRequirements}>{selected.requirements.map((row, index) => <li key={row.id}><details><summary><span className={styles.templateRequirementTitle}><span className={styles.templateChevron} aria-hidden="true">›</span><span className={styles.templateNumber}>{index + 1}</span>{row.title}</span><span className={styles.templateVerification}>{row.verificationType === "manual" ? "Manual verification" : "Approved manuscript"}</span><time dateTime={row.baselineDueDate}>{taskDueDate(row.baselineDueDate)}</time></summary>
                    <div className={styles.templateRequirementBody}><dl><div><dt>Description</dt><dd>{row.description || "Not specified"}</dd></div><div><dt>Completion criteria</dt><dd>{row.completionCriteria || "Not specified"}</dd></div></dl><p>Display sequence: {row.displaySequence}</p></div>
                </details></li>)}</ol>
            </section> : <p id={`${id}-selected`} className={styles.templateEmpty}>Select a template to review its requirements.</p>}
            </div>}
        </>}
        {importTarget && <ResearchTrackerImport target={importTarget === "create" ? undefined : importTarget} schoolYears={data?.rows.map(row => row.schoolYear)} onClose={() => setImportTarget(null)} onSaved={templateId => { if (templateId) setSelectedId(templateId); setImportTarget(null); reload(); }} />}
        {modal === "update" && selected && <TemplateEditor key={selected.id} template={selected} onClose={() => setModal(null)} onSaved={reload} />}
        {modal === "delete" && selected && <ResearchDialog title="Delete Draft template" className={styles.deleteDialog}
            showCancel cancelFirst initialFocus="cancel" submitLabel="Delete Draft" onClose={() => setModal(null)}
            onSuccess={() => { setSelectedId(undefined); setPage(1); reload(); }}
            action={() => mutateResearchMilestoneTemplateAction({ operation: "delete", templateId: selected.id, expectedRevision: selected.revision })}>
            <p>Delete <strong>{selected.name}</strong> ({selected.schoolYear}) and its {selected.requirements.length} Draft requirements? This cannot be undone.</p>
            <p>Existing papers and template history will remain unchanged.</p>
        </ResearchDialog>}
        {(modal === "activate" || modal === "revise") && selected && <ResearchDialog title={modal === "activate" ? activationReady ? "Activate institutional template" : "Template activation prerequisites" : "Create draft revision"}
            showCancel submitDisabled={modal === "activate" && !activationReady} submitLabel={modal === "activate" ? activationReady ? "Activate template" : "Activation guarded" : "Create new draft"} onClose={() => setModal(null)} onSuccess={reload}
            action={async () => {
                const result = await mutateResearchMilestoneTemplateAction({ operation: modal, templateId: selected.id, expectedRevision: selected.revision });
                const savedId = "data" in result && result.data && typeof result.data === "object" && "id" in result.data ? result.data.id : undefined;
                if (modal === "revise" && result.success && typeof savedId === "number" && Number.isSafeInteger(savedId) && savedId > 0) setSelectedId(savedId);
                return result;
            }}>
            {modal === "activate" ? activationReady ? <p>Activate <strong>{selected.name}</strong> for {selected.schoolYear}? This replaces the current institutional template for newly created papers in the matching school year. Existing papers, milestones and verification history remain unchanged. Activated requirements become immutable.</p>
                : <p>Activation remains unavailable until RT-C establishes the compatible operational release, database verification and required privileges, and excludes older incompatible writable deployments. This template will remain a Draft.</p>
                : <p>This creates an independent Draft. Existing papers, requirements and verification history remain unchanged.</p>}
        </ResearchDialog>}
    </section>;
}
function TemplateEditor({ template, onClose, onSaved }: { template: NonNullable<Directory["selected"]>; onClose: () => void; onSaved: () => void }) {
    const id = useId();
    const [requirements, setRequirements] = useState<Requirement[]>(() => template?.requirements.map(row => ({ ...row, key: String(row.id) })) ?? []);
    return <ResearchDialog title="Edit draft template" showCancel initialFocus="first" submitLabel="Save draft" onClose={onClose} onSuccess={onSaved}
        action={form => mutateResearchMilestoneTemplateAction({ operation: "update", templateId: template.id, expectedRevision: template.revision,
            draft: { name: form.get("name"), schoolYear: form.get("schoolYear"), requirements: requirements.map((row, index) => ({ id: row.id, title: form.get(`r${index}-title`),
                description: form.get(`r${index}-description`), completionCriteria: form.get(`r${index}-criteria`), verificationType: form.get(`r${index}-type`),
                displaySequence: Number(form.get(`r${index}-sequence`)), baselineDueDate: form.get(`r${index}-deadline`) })) } })}>
        <label htmlFor={`${id}-name`}>Template name</label><input id={`${id}-name`} name="name" required maxLength={200} defaultValue={template?.name} />
        <label htmlFor={`${id}-year`}>School year (YYYY-YYYY)</label><input id={`${id}-year`} name="schoolYear" required pattern="[1-9][0-9]{3}-[1-9][0-9]{3}" maxLength={9} defaultValue={template?.schoolYear} placeholder="2026-2027" />
        {!requirements.length && <p>No requirements. Use Excel replacement to add requirements to this Draft.</p>}
        {requirements.map((row, index) => <details key={row.key}><summary>Requirement {index + 1}: {row.title}</summary><fieldset className={styles.requirementEditor}><legend>Requirement {index + 1}</legend>
            <label htmlFor={`${id}-${row.key}-title`}>Title</label><input id={`${id}-${row.key}-title`} name={`r${index}-title`} required maxLength={200} defaultValue={row.title} />
            <label htmlFor={`${id}-${row.key}-description`}>Description</label><textarea id={`${id}-${row.key}-description`} name={`r${index}-description`} maxLength={2000} defaultValue={row.description} />
            <label htmlFor={`${id}-${row.key}-criteria`}>Completion criteria</label><textarea id={`${id}-${row.key}-criteria`} name={`r${index}-criteria`} maxLength={2000} defaultValue={row.completionCriteria} />
            <label htmlFor={`${id}-${row.key}-type`}>Verification type</label><select id={`${id}-${row.key}-type`} name={`r${index}-type`} defaultValue={row.verificationType}><option value="manual">Manual</option><option value="manuscript">Approved manuscript</option></select>
            <label htmlFor={`${id}-${row.key}-sequence`}>Display sequence</label><input id={`${id}-${row.key}-sequence`} name={`r${index}-sequence`} type="number" required min={0} max={999} defaultValue={row.displaySequence} />
            <label htmlFor={`${id}-${row.key}-deadline`}>Fixed institutional deadline</label><input id={`${id}-${row.key}-deadline`} name={`r${index}-deadline`} type="date" required min="1900-01-01" max="9999-12-31" defaultValue={row.baselineDueDate} />
            <button type="button" onClick={() => setRequirements(items => items.filter(item => item.key !== row.key))}>Remove requirement {index + 1}</button>
        </fieldset></details>)}
        <p>Edit existing details here. Add requirements through Excel replacement. A nonempty template is required for activation.</p>
    </ResearchDialog>;
}
