"use client";
import { useEffect, useRef, useState } from "react";
import ResearchDialog from "./research-dialog";
import { initiateSubmissionUploadAction, renewSubmissionUploadAction, getSubmissionUploadStatusAction,
    cancelSubmissionUploadAction, finalizeSubmissionUploadAction } from "@/lib/actions/submission-upload.action";
import { UPLOAD_MAX_BYTES, safeUploadFileName, uploadIdSchema } from "@/lib/uploads/contract";
import type { UploadResult } from "@/lib/uploads/contract";
import type { RevisionPrecondition } from "@/lib/revision-workflow";
import { uploadPdfDirect } from "@/lib/uploads/browser-upload";
import NavigationIcon from "./navigation-icon";
import styles from "./submission-upload-dialog.module.css";

type Phase = "choose" | "uploading" | "retry" | "ready" | "finalizing" | "unknown";
export default function SubmissionUploadDialog({ project, revision, onSuccess, onClose }: {
    project: { id: number; title: string }; revision?: RevisionPrecondition; onSuccess: () => void; onClose: () => void;
}) {
    const storageKey = `thesishs.pending-upload.${project.id}`;
    const [intentId, setIntentId] = useState<string | undefined>(() => {
        try { const saved = sessionStorage.getItem(storageKey); return saved && uploadIdSchema.safeParse(saved).success ? saved : undefined; }
        catch { return undefined; }
    });
    const [phase, setPhase] = useState<Phase>(intentId ? "unknown" : "choose"), [percent, setPercent] = useState<number>();
    const [message, setMessage] = useState(intentId ? "An unfinished upload is available. Check its status before continuing." : "");
    const [fileLabel, setFileLabel] = useState("");
    const [hasFile, setHasFile] = useState(false), [canStop, setCanStop] = useState(false), [cancelPending, setCancelPending] = useState(false);
    const [confirmNew, setConfirmNew] = useState(false);
    const file = useRef<File | null>(null), requestKey = useRef<string | null>(null);
    const currentId = useRef<string | undefined>(intentId), transfer = useRef<AbortController | null>(null), cancelling = useRef(false);
    const expected = useRef<{ size?: number; fileName?: string }>({});
    const busy = phase === "uploading" || phase === "finalizing" || cancelPending;
    useEffect(() => () => transfer.current?.abort(), []);
    function remember(result: UploadResult) {
        if (!result.intentId) return;
        currentId.current = result.intentId; setIntentId(result.intentId);
        expected.current = { size: result.size ?? expected.current.size, fileName: result.fileName ?? expected.current.fileName };
        if (result.fileName) setFileLabel(result.fileName);
        try { sessionStorage.setItem(storageKey, result.intentId); } catch { /* Never store capabilities or files. */ }
    }
    function forget() {
        currentId.current = undefined; setIntentId(undefined); requestKey.current = null; file.current = null; expected.current = {}; setHasFile(false); setFileLabel("");
        try { sessionStorage.removeItem(storageKey); } catch { /* Locator only, never an authorization credential. */ }
    }
    function resultState(result: UploadResult) {
        setMessage(result.message);
        if (result.code === "completed") { forget(); return { success: true, message: result.message }; }
        remember(result);
        if (result.code === "closed") { forget(); setPhase("choose"); }
        else if (result.uploaded || result.code === "ready") setPhase("ready");
        else if (result.success) setPhase("retry");
        else setPhase(currentId.current ? "unknown" : "choose");
        return { success: result.success, message: result.message, keepOpen: true };
    }
    async function submit(data: FormData) {
        setMessage(""); cancelling.current = false;
        try {
            if (phase === "unknown" && currentId.current) return resultState(await getSubmissionUploadStatusAction(currentId.current));
            if (phase === "ready" && currentId.current) {
                setPhase("finalizing"); return resultState(await finalizeSubmissionUploadAction(currentId.current, revision));
            }
            const selected = file.current ?? data.get("file");
            if (!(selected instanceof File) || selected.type !== "application/pdf" || selected.size < 1 || selected.size > UPLOAD_MAX_BYTES) {
                return { success: false, message: "Choose a nonempty PDF no larger than 10 MiB.", keepOpen: true };
            }
            if (intentId && (expected.current.size !== undefined && selected.size !== expected.current.size ||
                expected.current.fileName !== undefined && safeUploadFileName(selected.name) !== expected.current.fileName))
                return { success: false, message: "Select the original file, or cancel this upload before choosing a different PDF.", keepOpen: true };
            file.current = selected; setHasFile(true); setPhase("uploading"); setPercent(undefined);
            requestKey.current ??= crypto.randomUUID();
            const result = currentId.current ? await renewSubmissionUploadAction(currentId.current) : await initiateSubmissionUploadAction({
                requestKey: requestKey.current, paperId: project.id, fileName: selected.name, size: selected.size,
                contentType: selected.type, remarks: String(data.get("remarks") ?? ""),
            });
            remember(result);
            if (!result.success || !result.capability) return resultState(result);
            transfer.current = new AbortController();
            setCanStop(true);
            await uploadPdfDirect(selected, result.capability, transfer.current.signal, setPercent);
            setPhase("ready"); setMessage("PDF uploaded. It has not been submitted yet. Select Submit research to continue.");
            return { success: true, keepOpen: true, message: "PDF uploaded. Select Submit research to create the submission." };
        } catch {
            if (!cancelling.current) { setPhase(currentId.current ? "unknown" : "choose"); setMessage("The result could not be confirmed. Check upload status before retrying."); }
            return { success: false, keepOpen: true, message: cancelling.current ? "Transfer stopped." : "The result could not be confirmed. Check upload status before retrying." };
        } finally { transfer.current = null; setCanStop(false); }
    }
    async function cancel() {
        setCancelPending(true);
        try {
        cancelling.current = true; transfer.current?.abort();
        if (!currentId.current) return;
        const result = await cancelSubmissionUploadAction(currentId.current).catch(() => null);
        if (result?.code === "completed") { forget(); onSuccess(); return; }
        if (result?.success) { forget(); setPhase("choose"); setMessage(result.message); }
        else { setPhase("unknown"); setMessage("Cancellation could not be confirmed. Check upload status before continuing."); }
        } finally { setCancelPending(false); }
    }
    const label = phase === "ready" ? "Submit research" : phase === "unknown" ? "Check upload status" : phase === "retry" ? "Retry PDF upload" : "Upload PDF";
    const fileLocked = !!intentId && (hasFile || phase === "unknown" || phase === "ready");
    return <ResearchDialog title="Submit Research PDF" className={styles.dialog} submitLabel={label} action={submit} onSuccess={onSuccess} onClose={onClose} initialFocus="first" scrollContent
        busy={busy} transferControls={intentId && phase !== "finalizing" ? <div className={styles.transferActions}>
            {phase !== "unknown" && phase !== "uploading" && <button type="button" onClick={cancel} disabled={busy}>Change PDF or remarks</button>}
            <button type="button" onClick={cancel} disabled={cancelPending || phase === "uploading" && !canStop}>Cancel upload</button>
            {phase === "unknown" && (confirmNew ? <div aria-label="Confirm new upload"><p role="alert">Check Submission History first if the previous result was uncertain.</p>
                <p>Starting a new upload discards access to the unfinished upload. The unfinished upload will expire separately.</p>
                <button type="button" disabled={busy} onClick={() => { forget(); setConfirmNew(false); setPhase("choose"); setMessage("Choose a PDF for the new upload."); }}>Start new upload</button>
                <button type="button" disabled={busy} onClick={() => setConfirmNew(false)}>Keep unfinished upload</button>
            </div> : <button type="button" disabled={busy} onClick={() => setConfirmNew(true)}>Start new upload</button>)}
        </div> : undefined}>
        <div className={styles.project}><p>Research project</p><h3>{project.title}</h3>
            <p>Revised versions can be submitted after the latest version is marked Revision Required.</p></div>
        <ol className={styles.steps} aria-label="Submission steps">
            <li aria-current={phase === "choose" || phase === "uploading" || phase === "retry" ? "step" : undefined}><span aria-hidden="true">1</span> Upload PDF</li>
            <li aria-current={phase === "ready" || phase === "finalizing" ? "step" : undefined}><span aria-hidden="true">2</span> Submit research</li>
        </ol>
        <div className={styles.fileSection}><div className={styles.fileHeading}><NavigationIcon name="document" size={20} />{fileLocked ? <span>Research PDF</span> : <label htmlFor="direct-research-pdf">Research PDF</label>}</div>
            <p id="direct-pdf-help" className={styles.help}>PDF only · Up to 10 MiB. Upload, then submit to finish.</p>
            {!fileLocked && <input id="direct-research-pdf" name="file" type="file" accept="application/pdf,.pdf"
            required={!intentId} aria-describedby="direct-pdf-help" onChange={event => {
                const selected = event.target.files?.[0] ?? null; file.current = selected; setHasFile(!!selected);
                if (!intentId) requestKey.current = null;
                setMessage(selected && (selected.type !== "application/pdf" || selected.size < 1 || selected.size > UPLOAD_MAX_BYTES)
                    ? "Choose a nonempty PDF no larger than 10 MiB." : "");
            }} />}
            {fileLocked && <p className={styles.fileName}><NavigationIcon name="document" size={16} /><span>{fileLabel || "Recovering saved PDF details…"}</span></p>}
        </div>
        <div className={styles.remarks}><label htmlFor="direct-research-remarks">Remarks <span>(optional)</span></label><textarea id="direct-research-remarks" name="remarks" maxLength={500} rows={3} disabled={!!intentId} aria-describedby={intentId ? "direct-upload-edit-help" : undefined} /></div>
        {intentId && <p id="direct-upload-edit-help" className={styles.help}>{phase === "unknown"
            ? "Check upload status to recover this unfinished upload before changing the PDF or remarks."
            : "The PDF and remarks were saved when this upload started. Choose Change PDF or remarks to cancel this unfinished upload and edit them, then upload again. No research submission has been created yet."}</p>}
        {phase === "uploading" && <p><label htmlFor="direct-upload-progress">{percent === undefined ? canStop ? "Uploading PDF…" : "Preparing PDF upload…" : `Uploading PDF: ${percent}%`}</label><progress id="direct-upload-progress" max={100} value={percent} /></p>}
        <p className={styles.status} role="status" aria-live="polite">{phase === "finalizing" ? "Validating and finalizing your PDF. This may take up to a minute." : phase === "ready" ? "" : message}</p>
    </ResearchDialog>;
}
