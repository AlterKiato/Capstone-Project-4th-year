"use client";
import { useEffect, useId, useRef, useState } from "react";
import { previewTrackerImportAction, confirmTrackerImportAction } from "@/lib/actions/research-tracker-import.actions";
import { TRACKER_IMPORT_MAX_BYTES, type TrackerImportPreview, type TrackerImportRow } from "@/lib/research-tracker-import/types";
import { milestoneTemplateMetadataSchema } from "@/lib/validations/research-milestone-template";
import ResearchDialog from "./research-dialog";
import styles from "./research-tracker-import.module.css";

export function TrackerWorkbookDownload() {
    const [pending, setPending] = useState(false), [message, setMessage] = useState("");
    async function download() {
        setPending(true); setMessage("");
        try {
            const response = await fetch("/api/adviser/research-tracker/template", { cache: "no-store", credentials: "same-origin" });
            if (!response.ok || !response.headers.get("content-type")?.includes("spreadsheetml")) throw Error("Download unavailable");
            const url = URL.createObjectURL(await response.blob()), anchor = document.createElement("a");
            anchor.href = url; anchor.download = "Research_Tracker_Template.xlsx"; document.body.appendChild(anchor); anchor.click(); anchor.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000); setMessage("Workbook download started.");
        } catch { setMessage("The workbook could not be downloaded. Reload and try again."); }
        finally { setPending(false); }
    }
    return <div><button type="button" disabled={pending} onClick={() => void download()}>{pending ? "Downloading…" : "Download Excel template"}</button><p role="status">{message}</p></div>;
}
export default function ResearchTrackerImport({ target, schoolYears = [], onClose, onSaved }: {
    target?: { id: number; name: string; schoolYear: string }; schoolYears?: string[]; onClose: () => void; onSaved: (templateId?: number) => void;
}) {
    const id = useId();
    const [file, setFile] = useState<File | null>(null), [preview, setPreview] = useState<TrackerImportPreview | null>(null);
    const [stage, setStage] = useState<"select" | "preview" | "result">("select");
    const [checked, setChecked] = useState(false), [replacementChecked, setReplacementChecked] = useState(false), [message, setMessage] = useState("");
    const [name, setName] = useState(""), [schoolYear, setSchoolYear] = useState(() => {
        const year = Number(new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Manila" }).format(new Date()));
        return `${year}-${year + 1}`;
    });
    const [customYear, setCustomYear] = useState(false);
    const validationRef = useRef<HTMLParagraphElement>(null);
    const stepsRef = useRef<HTMLOListElement>(null);
    const uploadRef = useRef<HTMLFieldSetElement>(null);
    const returningToUpload = useRef(false);
    useEffect(() => { if (message) validationRef.current?.focus(); }, [message]);
    useEffect(() => { if (stage === "preview") stepsRef.current?.focus(); }, [stage]);
    useEffect(() => {
        if (stage === "select" && returningToUpload.current) {
            returningToUpload.current = false;
            uploadRef.current?.querySelector<HTMLElement>('input:not(:disabled), select:not(:disabled)')?.focus();
        }
    }, [stage]);
    const currentYear = Number(new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Manila" }).format(new Date()));
    const yearOptions = [...new Set([...Array.from({ length: 5 }, (_, offset) => `${currentYear + offset - 2}-${currentYear + offset - 1}`), ...schoolYears])]
        .filter(value => milestoneTemplateMetadataSchema.safeParse({ name: "Template", schoolYear: value }).success);
    const yearValid = milestoneTemplateMetadataSchema.safeParse({ name: "Template", schoolYear }).success;
    const eligible = Boolean(preview?.confirmationToken);
    function form() {
        const input = new FormData();
        if (target) input.set("templateId", String(target.id));
        else { input.set("mode", "create"); input.set("name", name); input.set("schoolYear", schoolYear); }
        if (file) input.set("file", file);
        return input;
    }
    function back() { returningToUpload.current = true; setPreview(null); setChecked(false); setReplacementChecked(false); setMessage(""); setStage("select"); }
    const errors = preview?.rows.reduce((count, row) => count + row.errors.length, 0) ?? 0;
    return <ResearchDialog title={target ? "Replace Draft requirements from Excel" : "Import institutional template"} initialFocus="first" focusError scrollContent showCancel cancelFirst
        className={`${styles.importDialog} ${stage !== "select" ? styles.reviewDialog : ""}`} onClose={onClose} onSuccess={() => {}}
        footerControls={stage === "preview" ? <button type="button" onClick={back}>Back</button> : undefined}
        submitLabel={stage === "select" ? "Preview workbook" : stage === "preview" ? preview?.replacement ? "Replace Draft requirements" : "Save template" : "Import finished"}
        submitDisabled={stage === "result" || stage === "preview" && (!eligible || !checked || Boolean(preview?.replacement && !replacementChecked))}
        action={async () => {
            setMessage("");
            if (stage === "select") {
                if (!target && !milestoneTemplateMetadataSchema.safeParse({ name, schoolYear }).success)
                    return { success: false, message: !name.trim() || name.trim().length > 200 ? "Enter a template name using 1–200 characters." : "Enter consecutive school years, for example 2026-2027." };
                if (!file) return { success: false, message: "Choose one nonempty .xlsx workbook no larger than 1 MiB, then preview again." };
                try {
                    const result = await previewTrackerImportAction(form());
                    if (!result.success) return { success: false, message: result.message };
                    setPreview(result.preview); setChecked(false); setReplacementChecked(false); setStage("preview");
                    return { success: true, keepOpen: true, message: "" };
                } catch { return { success: false, message: "Preview could not be loaded. Check your connection, then preview the workbook again." }; }
            }
            if (stage === "preview" && preview && eligible && checked && (!preview.replacement || replacementChecked)) {
                const input = form(); input.set("confirmationToken", preview.confirmationToken!); input.set("confirmImport", "on");
                if (replacementChecked) input.set("confirmReplacement", "on");
                try {
                    const result = await confirmTrackerImportAction(input);
                    setMessage(result.message); setStage("result"); setFile(null); setPreview(null);
                    if (result.success) onSaved(result.templateId);
                    return { success: result.success, keepOpen: true, message: "" };
                } catch {
                    setMessage("The import outcome is uncertain. Reload the Draft and inspect its requirements and Activity Log before deliberately retrying.");
                    setStage("result"); setFile(null); setPreview(null);
                    return { success: false, message: "" };
                }
            }
            return { success: false, message: "Review and explicitly confirm a fresh workbook preview." };
        }}>
        {stage !== "result" && <ol ref={stepsRef} tabIndex={-1} className={styles.steps} aria-label="Import steps"><li aria-current={stage === "select" ? "step" : undefined}>1. Upload workbook</li><li aria-current={stage === "preview" ? "step" : undefined}>2. Review requirements</li></ol>}
        {(preview || target) && <p className={styles.context}>{preview?.name ?? target?.name} · {preview?.schoolYear ?? target?.schoolYear}</p>}
        <fieldset ref={uploadRef} hidden={stage !== "select"} disabled={stage !== "select"} className={styles.upload}>
            {!target && <div className={styles.metadata}>
                <div><label htmlFor={`${id}-name`}>Template name</label><input id={`${id}-name`} name="templateName" required maxLength={200} value={name} onInvalid={() => setMessage("Enter a template name using 1–200 characters.")} onChange={event => setName(event.target.value)} /></div>
                <div><label htmlFor={`${id}-year`}>School year</label><select id={`${id}-year`} name="schoolYearChoice" value={customYear ? "other" : schoolYear} onChange={event => {
                    setCustomYear(event.target.value === "other"); if (event.target.value !== "other") setSchoolYear(event.target.value);
                }}>{yearOptions.map(value => <option key={value} value={value}>{value}</option>)}<option value="other">Other school year…</option></select></div>
                {customYear && <div><label htmlFor={`${id}-custom-year`}>Other school year (YYYY-YYYY)</label><input id={`${id}-custom-year`} name="schoolYear" required maxLength={9} pattern="[1-9][0-9]{3}-[1-9][0-9]{3}" value={schoolYear} aria-invalid={!yearValid} aria-describedby={`${id}-year-help`} onInvalid={() => setMessage("Enter consecutive school years, for example 2026-2027.")} onChange={event => setSchoolYear(event.target.value)} />
                    <p id={`${id}-year-help`} className={yearValid ? styles.help : "form-message"}>Enter consecutive years, for example 2026-2027.</p></div>}
            </div>}
            <div><label htmlFor={`${id}-file`}>Completed .xlsx workbook</label><input id={`${id}-file`} name="file" type="file" required={!file} accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onInvalid={() => setMessage("Choose a completed .xlsx workbook before previewing.")} onChange={event => {
                const value = event.target.files?.[0] ?? null;
                const valid = value && /\.xlsx$/i.test(value.name) && value.size > 0 && value.size <= TRACKER_IMPORT_MAX_BYTES;
                setFile(valid ? value : null); setPreview(null); setChecked(false); setReplacementChecked(false);
                setMessage(value && !valid ? "Choose a nonempty .xlsx workbook no larger than 1 MiB." : "");
            }} /><p className={styles.help}>Up to 200 requirements · 1 MiB maximum.</p></div>
            <details><summary>Workbook help</summary><p>Keep the Research Tracker worksheet and six original headers. Use unique sequences (0–999), Manual or Manuscript verification, and YYYY-MM-DD deadlines or date-only Excel cells from 1900-03-01. Formulas, links, rich values and advanced worksheet features are unsupported.</p></details>
        </fieldset>
        <p ref={validationRef} tabIndex={-1} role={stage === "select" ? "alert" : "status"} className={message ? "form-message" : undefined}>{message}</p>
        {stage === "preview" && preview && <>
            <p className={styles.validation} role="status">{preview.rows.filter(row => !row.errors.length).length} valid requirements · {errors} {errors === 1 ? "error" : "errors"}{!eligible ? " · Saving blocked; correct the errors and preview again." : ""}</p>
            <table className={styles.previewTable}><caption className={styles.help}>Workbook requirements · {file?.name}</caption><thead><tr><th scope="col">Sequence</th><th scope="col">Milestone title</th><th scope="col">Verification type</th><th scope="col">Deadline</th><th scope="col">Details</th></tr></thead>
                {preview.rows.map(row => <WorkbookPreviewRow key={row.rowNumber} row={row} />)}</table>
            <div className={styles.confirmation}>
                {preview.replacement && <p className="form-message">This replaces all {preview.existingCount} existing Draft requirements. Assigned milestones and existing research projects are unaffected.</p>}
                <label><input type="checkbox" checked={checked} disabled={!eligible} onChange={event => setChecked(event.target.checked)} /> I reviewed these requirements and confirm this import.</label>
                {preview.replacement && <label><input type="checkbox" checked={replacementChecked} disabled={!eligible} onChange={event => setReplacementChecked(event.target.checked)} /> Replace all {preview.existingCount} existing Draft requirements.</label>}
                <p className={styles.help}>Preview expires after 15 minutes. Saving creates or updates a Draft; activation remains separate.</p>
            </div>
        </>}
        {stage === "result" && <p>Close this dialog and inspect the Draft. Its requirements remain individually editable.</p>}
    </ResearchDialog>;
}

function WorkbookPreviewRow({ row }: { row: TrackerImportRow }) {
    const [expanded, setExpanded] = useState(row.errors.length > 0);
    const id = useId();
    return <tbody><tr className={row.errors.length ? styles.invalidRow : undefined}>
        <td data-label="Sequence">{row.values[0] || "—"}</td><th scope="row" data-label="Milestone title">{row.values[1] || "Untitled requirement"}{row.errors.length > 0 && <span className={styles.errorBadge}>{row.errors.length} {row.errors.length === 1 ? "error" : "errors"} · row {row.rowNumber}</span>}</th>
        <td data-label="Verification type">{row.values[4] || "—"}</td><td data-label="Deadline">{row.values[5] || "—"}</td>
        <td data-label="Details"><button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(value => !value)}>{expanded ? "Hide details" : "Details"}<span className={styles.srOnly}> for worksheet row {row.rowNumber}</span></button></td>
    </tr><tr id={id} hidden={!expanded}><td colSpan={5}><div className={styles.rowDetails}><p className={styles.help}>Worksheet row {row.rowNumber}</p>
        {row.errors.length > 0 && <ul className={styles.rowErrors}>{row.errors.map((error, index) => <li key={index}>{error}</li>)}</ul>}
        <dl><div><dt>Description</dt><dd>{row.values[2] || "—"}</dd></div><div><dt>Completion criteria</dt><dd>{row.values[3] || "—"}</dd></div></dl>
    </div></td></tr></tbody>;
}
