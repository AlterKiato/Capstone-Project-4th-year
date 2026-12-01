"use client";
import { useId, useState } from "react";
import { previewTrackerImportAction, confirmTrackerImportAction } from "@/lib/actions/research-tracker-import.actions";
import { TRACKER_IMPORT_MAX_BYTES, type TrackerImportPreview } from "@/lib/research-tracker-import/types";
import ResearchDialog from "./research-dialog";
import styles from "./research-tracker.module.css";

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
export default function ResearchTrackerImport({ target, onClose, onSaved }: {
    target: { id: number; name: string; schoolYear: string }; onClose: () => void; onSaved: () => void;
}) {
    const id = useId();
    const [file, setFile] = useState<File | null>(null), [preview, setPreview] = useState<TrackerImportPreview | null>(null);
    const [stage, setStage] = useState<"select" | "preview" | "confirm" | "result">("select");
    const [checked, setChecked] = useState(false), [replacementChecked, setReplacementChecked] = useState(false), [message, setMessage] = useState("");
    const eligible = Boolean(preview?.confirmationToken);
    function form() { const input = new FormData(); input.set("templateId", String(target.id)); if (file) input.set("file", file); return input; }
    return <ResearchDialog title="Import Draft requirements from Excel" initialFocus="first" showCancel onClose={onClose} onSuccess={() => {}}
        submitLabel={stage === "select" ? "Preview workbook" : stage === "preview" ? "Continue to confirmation" : stage === "confirm" ? preview?.replacement ? "Replace all Draft requirements" : "Confirm initial import" : "Import finished"}
        submitDisabled={stage === "result" || stage === "select" && !file || stage === "preview" && !eligible || stage === "confirm" && (!checked || !eligible || Boolean(preview?.replacement && !replacementChecked))}
        action={async () => {
            setMessage("");
            if (stage === "select") {
                try {
                    const result = await previewTrackerImportAction(form());
                    if (!result.success) { setMessage(result.message); return { success: false, message: "" }; }
                    setPreview(result.preview); setStage("preview");
                    return { success: true, keepOpen: true, message: "" };
                } catch { setMessage("Preview could not be loaded. Choose the workbook and preview again."); return { success: false, message: "" }; }
            }
            if (stage === "preview" && eligible) { setStage("confirm"); return { success: true, keepOpen: true, message: "" }; }
            if (stage === "confirm" && preview && eligible && checked && (!preview.replacement || replacementChecked)) {
                const input = form(); input.set("confirmationToken", preview.confirmationToken!); input.set("confirmImport", "on");
                if (replacementChecked) input.set("confirmReplacement", "on");
                try {
                    const result = await confirmTrackerImportAction(input);
                    setMessage(result.message); setStage("result"); setFile(null); setPreview(null);
                    if (result.success) onSaved();
                    return { success: result.success, keepOpen: true, message: "" };
                } catch {
                    setMessage("The import outcome is uncertain. Reload the Draft and inspect its requirements and Activity Log before deliberately retrying.");
                    setStage("result"); setFile(null); setPreview(null);
                    return { success: false, message: "" };
                }
            }
            return { success: false, message: "Review and confirm a fresh workbook preview." };
        }}>
        <p>{preview?.name ?? target.name} · school year {preview?.schoolYear ?? target.schoolYear}</p>
        <p role="status" aria-live="polite">{message}</p>
        {stage === "select" && <>
            <p>Use the blank workbook with exactly one Research Tracker worksheet and six original headers. Up to 200 populated rows and 1 MiB. Sequence must be unique (0–999); title is required (up to 200 characters); description and criteria are optional (up to 2000 characters each).</p>
            <p>Verification Type: Manual or Manuscript. Deadline: YYYY-MM-DD text, or an Excel date-only cell from 1900-03-01 onward. Times, ambiguous dates, formulas, links, rich values and advanced worksheet features are unsupported. School year is selected in this system.</p>
            <label htmlFor={`${id}-file`}>Completed .xlsx workbook</label><input id={`${id}-file`} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={event => {
                const value = event.target.files?.[0] ?? null;
                const valid = value && /\.xlsx$/i.test(value.name) && value.size > 0 && value.size <= TRACKER_IMPORT_MAX_BYTES;
                setFile(valid ? value : null); setPreview(null); setChecked(false); setReplacementChecked(false);
                setMessage(value && !valid ? "Choose a nonempty .xlsx workbook no larger than 1 MiB." : "");
            }} />
        </>}
        {preview && <>
            <p><strong>{preview.replacement ? "Complete Draft replacement" : "Initial import into empty Draft"}</strong>: {preview.existingCount} existing requirements; {preview.importedCount} imported requirements.</p>
            {stage === "preview" && <>
                <ol className={styles.requirements}>{preview.rows.map(row => <li key={row.rowNumber}><h3>Worksheet row {row.rowNumber}</h3>
                    <dl>{["Sequence", "Milestone Title", "Description", "Completion Criteria", "Verification Type", "Deadline"].map((label, index) => <div key={label}><dt>{label}</dt><dd className={styles.prose}>{row.values[index] || "—"}</dd></div>)}</dl>
                    {row.errors.length ? <ul>{row.errors.map((error, index) => <li key={index}>{error}</li>)}</ul> : <p>Valid requirement</p>}
                </li>)}</ol>
                {!eligible && <p>Import is blocked. Correct every invalid row and preview the workbook again.</p>}
                <button type="button" onClick={() => { setPreview(null); setStage("select"); }}>Choose another workbook</button>
            </>}
            {stage === "confirm" && <>
                <p>{preview.replacement ? "This import will replace all existing requirements in this draft template." : "This import will populate this empty draft template."} Active and historical templates, assigned milestones, and existing research projects will not be affected.</p>
                <label><input type="checkbox" checked={checked} onChange={event => setChecked(event.target.checked)} /> I reviewed the workbook preview and confirm this import.</label>
                {preview.replacement && <label><input type="checkbox" checked={replacementChecked} onChange={event => setReplacementChecked(event.target.checked)} /> I explicitly confirm replacement of all {preview.existingCount} existing Draft requirements.</label>}
                <p>The preview expires after 15 minutes. Changes to the Draft require a fresh preview. Import does not activate the template.</p>
                <button type="button" onClick={() => { setChecked(false); setReplacementChecked(false); setStage("preview"); }}>Back to preview</button>
            </>}
        </>}
        {stage === "result" && <p>Close this dialog and inspect the Draft. Its requirements remain individually editable.</p>}
    </ResearchDialog>;
}
