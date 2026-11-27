"use client";

import { useEffect, useRef, useState } from "react";
import type { AdminActivityQuery } from "@/lib/validations/admin-activity";
import styles from "./admin-activity-logs.module.css";

export default function ActivityLogExport({ query }: { query: Pick<AdminActivityQuery, "q" | "category"> }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [download, setDownload] = useState<{ url: string; name: string } | null>(null);
    const locked = useRef(false);
    const dropdown = useRef<HTMLDetailsElement>(null);
    const controller = useRef<AbortController | null>(null);
    useEffect(() => () => controller.current?.abort(), []);
    useEffect(() => () => { if (download) URL.revokeObjectURL(download.url); }, [download]);

    async function generate(format: "pdf" | "xlsx") {
        if (locked.current) return;
        locked.current = true; setBusy(true); setError(""); setDownload(null);
        if (dropdown.current) dropdown.current.open = false;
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
        <details ref={dropdown} className={styles.exportDropdown}>
            <summary aria-disabled={busy} onClick={event => { if (locked.current) event.preventDefault(); }}>{busy ? "Generating export..." : "Export"}</summary>
            <div className={styles.exportOptions}>
                <button type="button" disabled={busy} onClick={() => void generate("pdf")}>Export PDF</button>
                <button type="button" disabled={busy} onClick={() => void generate("xlsx")}>Export Excel</button>
            </div>
        </details>
        <p role="status" aria-live="polite" className={download ? `research-notice ${styles.exportSuccess}` : undefined}>
            {busy ? "Generating activity log export..." : download ? <>Report generated. Download requested. <a href={download.url} download={download.name}>Download again</a></> : null}
        </p>
        {error && <p role="alert" className="form-message">{error}</p>}
    </div>;
}
