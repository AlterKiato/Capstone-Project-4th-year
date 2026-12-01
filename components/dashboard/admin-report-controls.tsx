"use client";

import { useEffect, useRef, useState } from "react";
import { ADMIN_REPORT_SECTIONS } from "@/lib/reporting/admin-report";
import { MAIN_REPORT_SECTIONS } from "@/lib/reporting/main-adviser-report";
import { reportTypeLabel, type SnapshotReport } from "@/lib/reporting/snapshot-report";
import AdminReportTables from "./admin-report-tables";
import styles from "./admin-report.module.css";
import NavigationIcon from "./navigation-icon";
import CompactBarChart from "./compact-bar-chart";
import RadialProgressChart from "./radial-progress-chart";
import ContextHelp from "./context-help";
import chartStyles from "./native-charts.module.css";

export default function AdminReportControls({ initialReport, initialError, kind = "admin" }: {
    initialReport: SnapshotReport | null; initialError?: string; kind?: "admin" | "main";
}) {
    const catalog = kind === "main" ? MAIN_REPORT_SECTIONS : ADMIN_REPORT_SECTIONS;
    const reportType = kind === "main" ? "current-supervision-summary" : "current-summary";
    const title = reportTypeLabel({ reportType });
    const [selection, setSelection] = useState<"all" | "custom">("all");
    const [sections, setSections] = useState<string[]>(catalog.map(section => section.id));
    const [format, setFormat] = useState<"xlsx" | "pdf">("xlsx");
    const [report, setReport] = useState(initialReport);
    const [busy, setBusy] = useState<"preview" | "download" | null>(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState(initialError ?? "");
    const [dirty, setDirty] = useState(false);
    const [download, setDownload] = useState<{ url: string; name: string } | null>(null);
    const controller = useRef<AbortController | null>(null);
    useEffect(() => () => controller.current?.abort(), []);
    useEffect(() => () => { if (download) URL.revokeObjectURL(download.url); }, [download]);
    function changed() { setDirty(true); setMessage(""); setError(""); setDownload(null); }
    async function generate(action: "preview" | "download") {
        if (busy) return;
        setDownload(null); setMessage(""); setError("");
        if (selection === "custom" && !sections.length) { setError("Select at least one report section."); return; }
        setBusy(action);
        const abort = new AbortController();
        controller.current = abort;
        const request = { reportType, selection, sections: selection === "all" ? [] : sections, format: action === "preview" ? "preview" : format };
        try {
            const response = await fetch(kind === "main" ? "/api/adviser/reports" : "/api/admin/reports", { method: "POST", credentials: "same-origin", cache: "no-store",
                headers: { "Content-Type": "application/json" }, body: JSON.stringify(request), signal: abort.signal });
            if (!response.ok) {
                const failure = await response.json().catch(() => null);
                throw new Error(failure?.message || "Report generation failed. Please try again.");
            }
            if (action === "preview") {
                setReport(await response.json()); setDirty(false); setMessage("Reporting tables updated.");
            } else {
                const blob = await response.blob();
                const name = response.headers.get("Content-Disposition")?.match(/filename="([a-zA-Z0-9._-]+)"/)?.[1] ?? `thesishs-${kind === "main" ? "current-research-supervision-summary" : "current-research-summary"}.${format}`;
                const url = URL.createObjectURL(blob);
                setDownload({ url, name });
                const anchor = document.createElement("a");
                anchor.href = url; anchor.download = name; document.body.appendChild(anchor); anchor.click(); anchor.remove();
                setMessage("Report generated. Download requested; use the download link if it did not start.");
            }
        } catch (failure) {
            if (!abort.signal.aborted) setError(failure instanceof Error ? failure.message : "Report generation failed. Please try again.");
        } finally { if (!abort.signal.aborted) setBusy(null); }
    }
    return <>
        <section className={`dashboard-panel ${chartStyles.snapshotChart}`} aria-label={kind === "admin" ? "Registered Students by Academic Section" : "Research Milestone Progress"} aria-busy={busy === "preview"}>
            <div className={chartStyles.heading}>
                <h2>{kind === "admin" ? "Registered Students by Academic Section" : "Research Milestone Progress"}</h2>
                <ContextHelp label={kind === "admin" ? "About academic cohort counts" : "About milestone progress"}>
                    {kind === "admin" ? "Current registered Student affiliations include inactive accounts, inactive sections and Unassigned Students. Cohorts use school year, strand and section. Affiliation is not verified institutional enrollment or historical affiliation and is independent of research groups. Select User Statistics and update tables to refresh this chart."
                        : "Current snapshot of papers in active groups, independent of the activity reporting period. Progress is verified configured milestones divided by all configured milestones. Papers without configured milestones do not contribute an artificial progress value. Select Supervised Papers and update tables to refresh this chart."}
                </ContextHelp>
            </div>
            <p className="form-help">{kind === "admin" ? "Student affiliations by academic cohort." : "Verified milestones in active groups."}</p>
            {kind === "admin" && report?.analytics?.studentAffiliation ?
                <CompactBarChart label="Registered Students by Academic Section" rows={report.analytics.studentAffiliation.sections} scrollable emptyMessage="No registered Students." />
                : kind === "main" && report?.analytics?.milestoneProgress ? <RadialProgressChart progress={report.analytics.milestoneProgress} />
                    : <p className={chartStyles.placeholder}>{report ? `Include ${kind === "admin" ? "User Statistics" : "Supervised Papers"} and use Update tables below to show this chart.` : "Chart data is unavailable. Use Update tables below to try again."}</p>}
            <div className={chartStyles.chartMetadata}>
            {report ? <p className="form-help">Snapshot generated <time dateTime={report.generatedAt}>{new Date(report.generatedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</time> (Asia/Manila).</p> : null}
            {busy === "preview" ? <p className="form-help">Updating snapshot; the last successful response remains visible.</p>
                : dirty ? <p className="form-help">Selections changed. This chart shows the last successful snapshot until you update tables.</p>
                    : error && report ? <p className="form-help">Report request failed. This chart still shows the last successful snapshot.</p> : null}
            </div>
        </section>
        <section aria-labelledby="report-export-heading" className={`dashboard-panel ${styles.panel} ${chartStyles.snapshotWorkflow}`}>
        <h2 id="report-export-heading">{title}</h2>
        <p className="form-help">{kind === "main" ? "Export supervised groups, current paper statuses and submission-version workload." : "Export current user, group, research status and repository statistics."} Each update or download reads a fresh current snapshot.</p>
        <form onSubmit={event => { event.preventDefault(); void generate("download"); }}>
            <fieldset disabled={busy !== null} className={styles.fields} data-report-options={kind === "admin" ? "snapshot" : undefined}>
                <legend className="sr-only">Report options</legend>
                <label>Data selection<select value={selection} onChange={event => { changed(); setSelection(event.target.value as "all" | "custom"); }}>
                    <option value="all">Export All</option><option value="custom">Custom Selection</option>
                </select></label>
                <label>File format<select value={format} onChange={event => { setFormat(event.target.value as "xlsx" | "pdf"); setDownload(null); setMessage(""); }}>
                    <option value="xlsx">Excel (.xlsx)</option><option value="pdf">PDF (.pdf)</option>
                </select></label>
                {selection === "custom" ? <fieldset className={styles.sections}><legend>Report sections</legend>
                    {catalog.map(section => <label key={section.id}><input type="checkbox" checked={sections.includes(section.id)}
                        onChange={event => { changed(); setSections(current => event.target.checked ? [...current, section.id] : current.filter(id => id !== section.id)); }} />{section.label}</label>)}
                </fieldset> : null}
                <div className={styles.actions}>
                    <button type="button" data-report-action={kind === "admin" ? "refresh" : undefined} className={`${styles.secondary} action-with-icon`} onClick={event => { if (event.currentTarget.form?.reportValidity()) void generate("preview"); }}><NavigationIcon name="refresh" size={18} />{busy === "preview" ? "Updating tables…" : "Update tables"}</button>
                    <button type="submit" data-report-action={kind === "admin" ? "download" : undefined} className="action-with-icon"><NavigationIcon name="download" size={18} />{busy === "download" ? "Generating report..." : "Download Report"}</button>
                </div>
            </fieldset>
        </form>
        <div role="status" aria-live="polite" aria-atomic="true">{busy ? "Report request in progress." : message}
            {download ? <a className={styles.download} href={download.url} download={download.name}>Download {download.name}</a> : null}
        </div>
        {error ? <p role="alert" className="form-message">{error}</p> : null}
        {dirty ? <p className="form-help">Selections changed. Update tables to show this selection; downloads use the current controls.</p> : null}
        <div aria-busy={busy === "preview"}>
            {report ? <AdminReportTables report={report} /> : <p className="form-help">Reporting tables are unavailable. Use Update tables to try again.</p>}
        </div>
        </section>
    </>;
}
