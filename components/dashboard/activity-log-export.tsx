"use client";

import { useEffect, useRef, useState } from "react";
import type { AdminActivityQuery } from "@/lib/validations/admin-activity";
import styles from "./admin-activity-logs.module.css";
import NavigationIcon from "./navigation-icon";

export default function ActivityLogExport({ query }: { query: Pick<AdminActivityQuery, "q" | "category"> }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [download, setDownload] = useState<{ url: string; name: string } | null>(null);
    const locked = useRef(false);
    const dropdown = useRef<HTMLDetailsElement>(null);
    const controller = useRef<AbortController | null>(null);
    useEffect(() => {
        const closeOutside = (event: PointerEvent) => {
            if (event.target instanceof Node && dropdown.current?.open && !dropdown.current.contains(event.target)) dropdown.current.open = false;
        };
        document.addEventListener("pointerdown", closeOutside);
        return () => document.removeEventListener("pointerdown", closeOutside);
    }, []);
    useEffect(() => () => controller.current?.abort(), []);
    useEffect(() => () => { if (download) URL.revokeObjectURL(download.url); }, [download]);

    async function generate(format: "pdf" | "xlsx") {
        if (locked.current) return;
        locked.current = true; setBusy(true); setError(""); setDownload(null);
        if (dropdown.current) {
            dropdown.current.open = false;
            dropdown.current.querySelector("summary")?.focus();
        }
        const abort = new AbortController(); controller.current = abort;
        try {
            const response = await fetch("/api/admin/activity-logs/export", { method: "POST", credentials: "same-origin", cache: "no-store",
                headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...query, format }), signal: abort.signal });
            if (!response.ok) {
                const failure = await response.json().catch(() => null);
                setError(typeof failure?.message === "string" ? failure.message : "Export unavailable. Try again.");
                return;
            }
            const mime = format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            if (response.headers.get("Content-Type") !== mime) { setError("Export unavailable. Refresh and check your Admin session."); return; }
            const name = response.headers.get("Content-Disposition")?.match(/filename="([a-zA-Z0-9._-]+)"/)?.[1] ?? `thesishs-activity-logs.${format}`;
            const url = URL.createObjectURL(await response.blob());
            setDownload({ url, name });
            const anchor = document.createElement("a");
            anchor.href = url; anchor.download = name; document.body.appendChild(anchor); anchor.click(); anchor.remove();
        } catch {
            if (!abort.signal.aborted) setError("Export unavailable. Check your connection and try again.");
        } finally { if (!abort.signal.aborted) { locked.current = false; setBusy(false); } }
    }
    return <div className={styles.exportControls} aria-busy={busy}>
        <details ref={dropdown} className={styles.exportDropdown} onKeyDown={event => {
            if (event.key === "Escape" && event.currentTarget.open) {
                event.preventDefault();
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary")?.focus();
            }
        }}>
            <summary aria-disabled={busy} onClick={event => { if (locked.current) event.preventDefault(); }}>
                <NavigationIcon name="download" size={18} />
                <span>{busy ? "Generating export…" : "Export"}</span>
                <span className={styles.exportChevron}><NavigationIcon name="chevron-down" size={16} /></span>
            </summary>
            <div className={styles.exportOptions}>
                <p className={styles.exportHeading}>Download activity logs</p>
                <button type="button" aria-label="Export PDF" disabled={busy} onClick={() => void generate("pdf")}>
                    <NavigationIcon name="document" size={20} />
                    <span className={styles.exportOptionText}><strong>Export PDF</strong><span>Portable document</span></span>
                    <span className={styles.exportFormat}>PDF</span>
                </button>
                <button type="button" aria-label="Export Excel" disabled={busy} onClick={() => void generate("xlsx")}>
                    <NavigationIcon name="report" size={20} />
                    <span className={styles.exportOptionText}><strong>Export Excel</strong><span>Spreadsheet workbook</span></span>
                    <span className={styles.exportFormat}>XLSX</span>
                </button>
            </div>
        </details>
        <p role="status" aria-live="polite" className={download ? `research-notice ${styles.exportSuccess}` : undefined}>
            {busy ? "Generating activity log export…" : download ? <>Report generated. Download requested. <a href={download.url} download={download.name}>Download again</a></> : null}
        </p>
        {error && <p role="alert" className="form-message">{error}</p>}
    </div>;
}
