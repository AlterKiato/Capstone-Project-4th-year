"use client";
import { useRef, useState } from "react";
import { confirmAcademicSectionImportAction, previewAcademicSectionImportAction } from "@/lib/actions/academic-section-import.actions";
import { ACADEMIC_IMPORT_MAX_BYTES, type AcademicImportConfirmResult, type AcademicImportFailure,
    type AcademicImportPreview, type AcademicImportPreviewResult } from "@/lib/academic-section-import/types";
import ResearchDialog from "./research-dialog";
import styles from "./academic-section-bulk-import.module.css";

type Stage = "select" | "preview" | "confirm" | "result";
type ConfirmedImport = Extract<AcademicImportConfirmResult, { success: true }>;
type ImportOutcome = { kind: "confirmed"; result: ConfirmedImport } | { kind: "uncertain" } | { kind: "denied" };

const workbookMime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const fileInputId = "academic-section-import-file";

function formatFileSize(bytes: number) {
    const kilobytes = bytes / 1024;
    return kilobytes < 1 ? `${bytes.toLocaleString()} bytes` : `${kilobytes.toFixed(1)} KB (${bytes.toLocaleString()} bytes)`;
}

function SpreadsheetIcon() {
    return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
    </svg>;
}

function DownloadIcon() {
    return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v4h14v-4" />
    </svg>;
}

function UploadIcon() {
    return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">
        <path d="M12 16V4m0 0L8 8m4-4 4 4M5 17v4h14v-4" />
    </svg>;
}

function ImportProgress({ stage }: { stage: Stage }) {
    const activeStep = stage === "select" ? 0 : stage === "result" ? 2 : 1;
    const steps = ["Upload", "Preview", "Result"];

    return <ol className={styles.progress} aria-label="Import progress">
        {steps.map((label, index) => <li key={label} aria-current={index === activeStep ? "step" : undefined}
            data-complete={index < activeStep ? "true" : undefined}>
            <span className={styles.progressNumber} aria-hidden="true">{index + 1}</span>
            <span>{label}</span>
        </li>)}
    </ol>;
}

function WorkbookSummary({ file }: { file: File }) {
    return <div className={styles.workbookSummary}>
        <div className={styles.selectedFileInfo}>
            <SpreadsheetIcon />
            <div><strong>{file.name}</strong><span>{formatFileSize(file.size)}</span></div>
        </div>
    </div>;
}

function previewFailureMessage(failure: AcademicImportFailure) {
    if (failure.kind === "denied") return "Administrator access could not be verified. Reload the page and sign in again.";
    if (failure.kind === "unavailable") return "The workbook could not be previewed. Check your connection and try again.";
    if (failure.kind === "fresh-preview-required") return "This workbook or preview expired or changed. Select the workbook and preview it again.";
    return failure.message;
}

function makeFileForm(file: File) {
    const form = new FormData();
    form.set("file", file);
    return form;
}

export default function AcademicSectionBulkImport({ onClose, onRefresh }: { onClose: () => void; onRefresh: () => void }) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [stage, setStage] = useState<Stage>("select");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<AcademicImportPreview | null>(null);
    const [fileError, setFileError] = useState("");
    const [requestError, setRequestError] = useState("");
    const [requestPending, setRequestPending] = useState<"preview" | "confirm" | null>(null);
    const [templateMessage, setTemplateMessage] = useState("");
    const [templatePending, setTemplatePending] = useState(false);
    const [confirmationChecked, setConfirmationChecked] = useState(false);
    const [outcome, setOutcome] = useState<ImportOutcome | null>(null);

    const confirmationEligible = Boolean(selectedFile && preview?.canConfirm && preview.confirmationToken
        && preview.invalidCount === 0 && preview.readyCount > 0);

    function chooseFile(file: File | undefined) {
        if (!file) return;
        setSelectedFile(file);
        setPreview(null);
        setConfirmationChecked(false);
        setOutcome(null);
        setStage("select");
        setRequestError("");
        setTemplateMessage("");
        setFileError(file.size === 0
            ? "Choose a nonempty XLSX workbook."
            : file.size > ACADEMIC_IMPORT_MAX_BYTES
                ? "Choose an XLSX file no larger than 1 MiB (1,048,576 bytes)."
                : !/\.xlsx$/i.test(file.name)
                    ? "Choose an .xlsx workbook using the Academic Sections template."
                    : "");
    }

    async function downloadTemplate() {
        if (templatePending) return;
        setTemplatePending(true);
        setTemplateMessage("");
        try {
            const response = await fetch("/api/admin/academic-sections/template", {
                method: "GET",
                credentials: "same-origin",
                cache: "no-store",
            });
            if (!response.ok) {
                setTemplateMessage(response.status === 403
                    ? "Template download is not authorized. Sign in with an active Administrator account."
                    : response.status === 503
                        ? "The template is temporarily unavailable. Try again later."
                        : "The template could not be downloaded. Check your connection and try again.");
                return;
            }
            if (response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== workbookMime) {
                setTemplateMessage("The template download could not be verified. Try again later.");
                return;
            }
            const blob = await response.blob();
            if (!blob.size) {
                setTemplateMessage("The template download was empty. Try again later.");
                return;
            }
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "Academic_Sections_Template.xlsx";
            link.hidden = true;
            document.body.append(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            setTemplateMessage("Template download started.");
        } catch {
            setTemplateMessage("The template could not be downloaded. Check your connection and try again.");
        } finally {
            setTemplatePending(false);
        }
    }

    function resetPreview(message = "") {
        if (fileInputRef.current) fileInputRef.current.value = "";
        setPreview(null);
        setSelectedFile(null);
        setConfirmationChecked(false);
        setStage("select");
        setRequestError(message);
        setFileError("");
    }

    function clearSelectedFile() {
        if (fileInputRef.current) fileInputRef.current.value = "";
        setSelectedFile(null);
        setPreview(null);
        setConfirmationChecked(false);
        setOutcome(null);
        setFileError("");
        setRequestError("");
        setStage("select");
    }

    function previewFailure(failure: AcademicImportFailure) {
        if (failure.kind === "denied") {
            setOutcome({ kind: "denied" });
            setSelectedFile(null);
            setStage("result");
        } else {
            resetPreview(previewFailureMessage(failure));
        }
        return { success: false, message: "" };
    }

    function confirmationFailure(failure: AcademicImportFailure) {
        if (failure.kind === "uncertain") {
            setOutcome({ kind: "uncertain" });
            setSelectedFile(null);
            setPreview(null);
            setStage("result");
        } else if (failure.kind === "denied") {
            setOutcome({ kind: "denied" });
            setSelectedFile(null);
            setPreview(null);
            setStage("result");
        } else {
            resetPreview(failure.kind === "invalid"
                ? failure.message
                : failure.kind === "fresh-preview-required"
                    ? "This workbook or preview expired or changed. Select the workbook and preview it again."
                    : "The import could not be started. Preview the workbook again before continuing.");
        }
        return { success: false, message: "" };
    }

    async function submitImport() {
        if (stage === "select") {
            if (!selectedFile || fileError) {
                setRequestError("Choose a valid XLSX workbook before previewing it.");
                return { success: false, message: "" };
            }
            setRequestError("");
            setRequestPending("preview");
            try {
                const result: AcademicImportPreviewResult = await previewAcademicSectionImportAction(makeFileForm(selectedFile));
                if (!result.success) return previewFailure(result);
                setPreview(result.preview);
                setConfirmationChecked(false);
                setStage("preview");
                return { success: true, keepOpen: true, message: "" };
            } catch {
                setRequestError("The workbook could not be previewed. Check your connection and try again.");
                return { success: false, message: "" };
            } finally {
                setRequestPending(null);
            }
        }

        if (stage === "preview") {
            if (!confirmationEligible) {
                setRequestError(preview?.invalidCount
                    ? "Correct every invalid row in the workbook, then upload and preview it again."
                    : "There are no new sections ready to import.");
                return { success: false, message: "" };
            }
            setRequestError("");
            setStage("confirm");
            return { success: true, keepOpen: true, message: "" };
        }

        if (stage === "confirm") {
            if (!selectedFile || !preview?.confirmationToken || !confirmationEligible || !confirmationChecked) {
                setRequestError("Review the preview and confirm the import before submitting.");
                return { success: false, message: "" };
            }
            const form = makeFileForm(selectedFile);
            form.set("confirmationToken", preview.confirmationToken);
            setRequestError("");
            setRequestPending("confirm");
            try {
                const result = await confirmAcademicSectionImportAction(form);
                if (!result.success) return confirmationFailure(result);
                setOutcome({ kind: "confirmed", result });
                setSelectedFile(null);
                setPreview(null);
                setConfirmationChecked(false);
                setStage("result");
                onRefresh();
                return { success: true, keepOpen: true, message: "" };
            } catch {
                setOutcome({ kind: "uncertain" });
                setSelectedFile(null);
                setPreview(null);
                setConfirmationChecked(false);
                setStage("result");
                return { success: false, message: "" };
            } finally {
                setRequestPending(null);
            }
        }

        return { success: false, message: "" };
    }

    const submitLabel = stage === "select" ? "Preview Import"
        : stage === "preview" ? "Continue to confirm"
            : stage === "confirm" ? "Confirm Import"
                : "Import complete";
    const submitDisabled = stage === "result" || templatePending
        || (stage === "select" && (!selectedFile || Boolean(fileError)))
        || (stage === "preview" && !confirmationEligible)
        || (stage === "confirm" && (!confirmationEligible || !confirmationChecked));
    const subtitle = stage === "select" ? "Upload a completed XLSX workbook and review its rows before importing."
        : stage === "preview" ? "Review the server-checked rows before continuing."
            : stage === "confirm" ? "Confirm the proposed additions. Existing sections will remain unchanged."
                : "Review the confirmed import result.";

    return <ResearchDialog title="Import Academic Sections" className={styles.dialog} submitLabel={submitLabel} action={submitImport}
        onSuccess={() => {}} onClose={onClose} initialFocus="first" submitDisabled={submitDisabled}
        transferControls={stage !== "result" ? <div className={styles.footerActions}>
            <button type="button" className={styles.secondary} disabled={requestPending !== null || templatePending} onClick={onClose}>Cancel</button>
            <button type="submit" className={styles.footerPrimary} disabled={submitDisabled || requestPending !== null}>
                {requestPending === "preview" ? "Checking workbook..."
                    : requestPending === "confirm" ? "Importing..."
                        : submitLabel}
            </button>
        </div> : undefined}>
        <div className={styles.content} data-academic-import-content="true">
            <p className={styles.subtitle}>{subtitle}</p>
            <ImportProgress stage={stage} />
            {stage === "select" && <>
                <div className={styles.templateCard}>
                    <div className={styles.templateInfo}>
                        <SpreadsheetIcon />
                        <div>
                            <strong>Academic_Sections_Template.xlsx</strong>
                            <span>Required XLSX workbook template</span>
                        </div>
                    </div>
                    <button type="button" className={styles.templateDownload} disabled={templatePending}
                        onClick={() => void downloadTemplate()}>
                        <DownloadIcon />
                        <span>{templatePending ? "Downloading..." : "Download template"}</span>
                    </button>
                </div>
                {templateMessage && <p role="status" aria-live="polite" className={templateMessage === "Template download started." ? "form-help" : "form-message"}>{templateMessage}</p>}
                {requestPending === "preview" && <p role="status" aria-live="polite" className="form-help">Checking the workbook...</p>}

                <div className={styles.fileField}>
                    <label className={styles.fileLabel} htmlFor={fileInputId}>XLSX workbook</label>
                    <div className={styles.filePicker}>
                        <input ref={fileInputRef} id={fileInputId} className={styles.fileInput} type="file"
                            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                            aria-invalid={Boolean(fileError)}
                            aria-required="true"
                            aria-describedby={`academic-section-import-limits academic-section-import-help${fileError ? " academic-section-import-file-error" : ""}`}
                            onClick={event => { event.currentTarget.value = ""; }}
                            onChange={event => {
                                event.stopPropagation();
                                chooseFile(event.currentTarget.files?.[0]);
                            }} />
                        {selectedFile ? <div className={styles.selectedFile}>
                            <div className={styles.selectedFileInfo}>
                                <SpreadsheetIcon />
                                <div><strong>{selectedFile.name}</strong><span>{formatFileSize(selectedFile.size)}</span></div>
                            </div>
                            <div className={styles.fileActions}>
                                <label className={styles.fileAction} htmlFor={fileInputId}>Replace file</label>
                                <button type="button" className={styles.removeFile} onClick={clearSelectedFile}>Remove file</button>
                            </div>
                        </div> : <label className={styles.uploadArea} htmlFor={fileInputId}>
                            <UploadIcon />
                            <span className={styles.uploadCopy}><strong>Choose your completed workbook</strong><span>Select the Academic Sections template from your device.</span></span>
                            <span className={styles.browseAction}>Browse files</span>
                        </label>}
                    </div>
                    <p id="academic-section-import-limits" className={styles.fileLimits}>XLSX only &middot; Up to 1 MiB &middot; 200 nonblank data rows maximum</p>
                    <p id="academic-section-import-help" className="form-help">The selected workbook stays in browser memory only. Selecting another file clears the previous preview.</p>
                    {fileError && <p id="academic-section-import-file-error" role="alert" className="form-message">{fileError}</p>}
                </div>
                <details className={styles.requirements}>
                    <summary>Template requirements</summary>
                    <div className={styles.requirementsContent}>
                        <ul className={styles.instructions}>
                            <li>Use the visible worksheet named <strong>Academic Sections</strong> with the exact ordered columns <strong>School Year</strong>, <strong>Strand</strong>, and <strong>Section</strong>. Do not add populated columns.</li>
                            <li>School years must use consecutive four-digit years in <code>YYYY-YYYY</code> format.</li>
                            <li>Use plain-text cell values only. Formulas, numbers, dates, booleans, errors, and rich-text values are not accepted.</li>
                            <li>Keep the supplied workbook structure. Merged cells, macros, hyperlinks, and other unsupported workbook features may be rejected.</li>
                        </ul>
                        <div className={styles.exampleTable}>
                            <table>
                                <caption>Fictional formatting example only. These are not institutional records.</caption>
                                <thead><tr><th scope="col">School Year</th><th scope="col">Strand</th><th scope="col">Section</th></tr></thead>
                                <tbody><tr><td>2026-2027</td><td>Example Strand</td><td>Example Section</td></tr></tbody>
                            </table>
                        </div>
                    </div>
                </details>
            </>}

            {stage === "preview" && preview && <>
                {selectedFile && <WorkbookSummary file={selectedFile} />}
                <div className={styles.summary} role="group" aria-label="Import preview totals" aria-live="polite">
                    <p><span>Total data rows</span><strong>{preview.totalRows}</strong></p>
                    <p><span>Ready to import</span><strong>{preview.readyCount}</strong></p>
                    <p><span>Duplicates to skip</span><strong>{preview.duplicateCount}</strong></p>
                    <p><span>Invalid rows</span><strong>{preview.invalidCount}</strong></p>
                </div>
                {preview.invalidCount > 0
                    ? <p className="form-message">Invalid rows block the entire import. Correct the listed spreadsheet rows, then upload and preview the workbook again.</p>
                    : preview.readyCount === 0
                        ? <p className="form-help">No new sections are ready. Existing sections will be skipped without modification or reactivation.</p>
                        : <p className="form-help">Existing sections are skipped without modification or reactivation. Review each row before continuing.</p>}
                {preview.totalRows === 0
                    ? <p className={styles.empty}>No nonblank data rows were found. Add section rows to the workbook and preview it again.</p>
                    : <div className={styles.previewScroll} role="region" aria-label="Workbook row preview" tabIndex={0}>
                        <table className={styles.previewTable}>
                            <caption className={styles.visuallyHidden}>Academic section import preview. Invalid rows must be corrected before confirmation.</caption>
                            <thead><tr><th scope="col">Row</th><th scope="col">School year</th><th scope="col">Strand</th><th scope="col">Section</th><th scope="col">Classification</th><th scope="col">Explanation</th></tr></thead>
                            <tbody>{preview.rows.map(row => {
                                const classification = row.classification === "ready" ? "Ready"
                                    : row.classification === "duplicate" ? "Duplicate, skipped" : "Invalid, correct in workbook";
                                const statusClass = row.classification === "ready" ? styles.ready
                                    : row.classification === "duplicate" ? styles.duplicate : styles.invalid;
                                return <tr key={row.rowNumber} className={row.classification === "invalid" ? styles.invalidRow : undefined}>
                                    <td data-label="Row">{row.rowNumber}</td>
                                    <td data-label="School year">{row.schoolYear ?? "Not provided"}</td>
                                    <td data-label="Strand">{row.strand ?? "Not provided"}</td>
                                    <td data-label="Section">{row.section ?? "Not provided"}</td>
                                    <td data-label="Classification"><span className={`${styles.status} ${statusClass}`}>{classification}</span></td>
                                    <td data-label="Explanation">{row.message}</td>
                                </tr>;
                            })}</tbody>
                        </table>
                    </div>}
                {requestError && <p role="alert" className="form-message">{requestError}</p>}
                <div className={styles.actions}>
                    <button type="button" className={styles.secondary} onClick={clearSelectedFile}>Replace file</button>
                </div>
            </>}

            {stage === "confirm" && preview && <>
                <h3 className={styles.sectionHeading}>Confirm this import</h3>
                <p>Check the proposed additions and duplicates before sending the workbook.</p>
                {selectedFile && <WorkbookSummary file={selectedFile} />}
                <dl className={styles.proposedCounts}>
                    <div><dt>New sections proposed</dt><dd>{preview.readyCount}</dd></div>
                    <div><dt>Duplicate rows to skip</dt><dd>{preview.duplicateCount}</dd></div>
                </dl>
                <label className={styles.confirmation}>
                    <input type="checkbox" checked={confirmationChecked} aria-describedby="academic-section-import-confirm-help"
                        onChange={event => {
                            event.stopPropagation();
                            setConfirmationChecked(event.currentTarget.checked);
                            setRequestError("");
                        }} />
                    <span>I am an Administrator and confirm importing the new academic sections shown above.</span>
                </label>
                <p id="academic-section-import-confirm-help" className="form-help">The workbook will be checked again by the server before records are written.</p>
                {requestPending === "confirm" && <p role="status" aria-live="polite" className="form-help">Importing sections...</p>}
                {requestError && <p role="alert" className="form-message">{requestError}</p>}
                <div className={styles.actions}>
                    <button type="button" className={styles.secondary} onClick={() => {
                        setStage("preview");
                        setConfirmationChecked(false);
                        setRequestError("");
                    }}>Back to preview</button>
                </div>
            </>}

            {stage === "result" && outcome?.kind === "confirmed" && <>
                <h3 className={styles.sectionHeading}>{outcome.result.kind === "imported" ? "Import complete" : "No new sections imported"}</h3>
                <p role="status" aria-live="polite">{outcome.result.message}</p>
                <dl className={styles.proposedCounts}>
                    <div><dt>Rows processed</dt><dd>{outcome.result.totalRows}</dd></div>
                    <div><dt>Sections added</dt><dd>{outcome.result.insertedCount}</dd></div>
                    <div><dt>Duplicates skipped</dt><dd>{outcome.result.duplicateCount}</dd></div>
                </dl>
                <p className="form-help">The Academic Sections directory has been refreshed.</p>
                <div className={styles.resultActions}><button type="button" onClick={onClose}>Done</button></div>
            </>}

            {stage === "result" && outcome?.kind === "uncertain" && <>
                <h3 className={styles.sectionHeading}>Import outcome not confirmed</h3>
                <p role="alert" className="form-message">The import outcome could not be confirmed. Refresh Academic Sections and Activity Log, then verify existing records before any manual retry. This interface will not resubmit automatically.</p>
                <div className={styles.resultActions}>
                    <button type="button" className={styles.secondary} onClick={onRefresh}>Refresh Academic Sections</button>
                    <button type="button" onClick={onClose}>Done</button>
                </div>
            </>}

            {stage === "result" && outcome?.kind === "denied" && <>
                <h3 className={styles.sectionHeading}>Import stopped</h3>
                <p role="alert" className="form-message">Administrator access could not be verified. No further import requests will be sent. Reload the page and sign in again.</p>
                <div className={styles.resultActions}><button type="button" onClick={onClose}>Close</button></div>
            </>}

            {stage !== "result" && requestError && stage !== "preview" && stage !== "confirm" && <p role="alert" className="form-message">{requestError}</p>}
        </div>
    </ResearchDialog>;
}
