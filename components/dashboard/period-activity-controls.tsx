"use client";

import { useEffect, useId, useRef, useState } from "react";
import { resolveReportPeriod, type ReportPeriod } from "@/lib/reporting/admin-report";
import { ACTIVITY_UNAVAILABLE, ACTIVITY_COVERAGE_LIMITATION, activityPeriodSchema, coverageLabel, type ActivityAvailability, type PeriodActivityReport, type defaultActivityPeriods } from "@/lib/reporting/period-activity";
import styles from "./admin-report.module.css";
import CompactBarChart from "./compact-bar-chart";
import DonutChart, { researchStatusColor } from "./donut-chart";
import NavigationIcon from "./navigation-icon";
import ContextHelp from "./context-help";
import chartStyles from "./native-charts.module.css";

export default function PeriodActivityControls({ kind, availability, defaults, initialReport = null, initialError = "", initialCoverageStatus = null }: {
    kind: "admin" | "main"; availability: ActivityAvailability; defaults: ReturnType<typeof defaultActivityPeriods>;
    initialReport?: PeriodActivityReport | null; initialError?: string;
    initialCoverageStatus?: "before-start" | "unavailable" | null;
}) {
    const heading = useId();
    const [period, setPeriod] = useState<ReportPeriod>(defaults.monthly);
    const [format, setFormat] = useState<"xlsx" | "pdf">("xlsx");
    const [report, setReport] = useState<PeriodActivityReport | null>(initialReport);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(initialError);
    const [message, setMessage] = useState("");
    const [unavailable, setUnavailable] = useState<"before-start" | "unavailable" | null>(initialCoverageStatus);
    const [download, setDownload] = useState<{ url: string; name: string } | null>(null);
    const controller = useRef<AbortController | null>(null);
    const configured = availability === "configured";
    useEffect(() => () => controller.current?.abort(), []);
    useEffect(() => () => { if (download) URL.revokeObjectURL(download.url); }, [download]);
    let periodLabel = "Choose a valid reporting period.";
    try { periodLabel = resolveReportPeriod(activityPeriodSchema.parse(period)).label; } catch { /* Keep invalid input editable. */ }
    function change(next: ReportPeriod) { setPeriod(next); setReport(null); setDownload(null); setError(""); setMessage(""); setUnavailable(null); }
    async function generate(action: "preview" | "download") {
        if (!configured || controller.current || (action === "download" && !report)) return;
        try { resolveReportPeriod(activityPeriodSchema.parse(period)); }
        catch { setError("Choose a valid month or year."); return; }
        const abort = new AbortController(); controller.current = abort;
        setBusy(true); setError(""); setMessage(""); setDownload(null); setUnavailable(null);
        try {
            const response = await fetch(`/api/${kind === "main" ? "adviser" : "admin"}/reports/activity`, {
                method: "POST", credentials: "same-origin", cache: "no-store", signal: abort.signal,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ reportType: "period-activity", period, format: action === "preview" ? "preview" : format,
                    ...(action === "download" ? { expectedTotals: report!.totals } : {}) }),
            });
            if (!response.ok) {
                const failure = await response.json().catch(() => null);
                if (abort.signal.aborted) return;
                setReport(null);
                setUnavailable(failure?.coverageStatus === "before-start" ? "before-start" : "unavailable");
                throw new Error(failure?.message || "Activity reporting is unavailable. Please try again.");
            }
            if (action === "preview") {
                const next: PeriodActivityReport = await response.json();
                if (abort.signal.aborted) return;
                setReport(next); setMessage("Activity tables updated.");
            } else {
                const blob = await response.blob();
                if (abort.signal.aborted) return;
                const name = response.headers.get("Content-Disposition")?.match(/filename="([a-zA-Z0-9._-]+)"/)?.[1] ?? `thesishs-period-activity-${period.value}.${format}`;
                const url = URL.createObjectURL(blob); setDownload({ url, name });
                const anchor = document.createElement("a"); anchor.href = url; anchor.download = name;
                document.body.appendChild(anchor); anchor.click(); anchor.remove();
                setMessage("Activity report generated. Use the download link if the download did not start.");
            }
        } catch (failure) {
            if (!abort.signal.aborted) {
                setReport(null); setUnavailable(current => current ?? "unavailable");
                setError(failure instanceof Error ? failure.message : "Activity reporting is unavailable.");
            }
        }
        finally { controller.current = null; if (!abort.signal.aborted) setBusy(false); }
    }
    const coverageText = !configured ? "UNAVAILABLE: reporting start not configured" : unavailable === "before-start" ? "BEFORE REPORTING START: unavailable" : unavailable ? "UNAVAILABLE: update tables to retry" : report ? coverageLabel(report.coverage.status) : "Update tables to determine coverage";
    return <>
        <section className={`dashboard-panel ${chartStyles.activityChart}`} aria-label={kind === "admin" ? "Research Activity Summary" : "Official Review Outcomes"} aria-busy={busy}>
            <div className={chartStyles.heading}>
                <h2>{kind === "admin" ? "Research Activity Summary" : "Official Review Outcomes"}</h2>
                <ContextHelp label={kind === "admin" ? "About research activity counts" : "About official review outcomes"}>
                    {kind === "admin" ? "Each successful submission version and official decision record counts once within the selected period and eligible reporting window. Submission versions are not research papers."
                        : "Institution-wide recorded official decisions for the selected period include historical decisions by previously authorized Advisers and decisions for archived groups. These are not actions attributed personally to the current Main Adviser."} Co-Adviser recommendations and review-start transitions are excluded. Use Update activity tables below to load or refresh this chart.
                </ContextHelp>
            </div>
            <p className="form-help">{kind === "admin" ? "Research activity within the selected period." : "Official decisions for the selected period."}</p>
            {report ? kind === "admin" ? <CompactBarChart label="Research Activity Summary" rows={[
                { label: "Submissions", value: report.totals.submissions },
                { label: "Approved decisions", value: report.totals.approved },
                { label: "Revision Required decisions", value: report.totals.revisionRequired },
            ]} emptyMessage="No submission or official decision events in this reporting window." />
                : <DonutChart label="Official Review Outcomes" totalLabel="Official decisions" rows={[
                    { label: "Approved", value: report.totals.approved, color: researchStatusColor("Approved") },
                    { label: "Revision Required", value: report.totals.revisionRequired, color: researchStatusColor("Revision Required") },
                ]} emptyMessage="No official decisions in this reporting window." />
                : <p className={chartStyles.placeholder}>{!configured || unavailable ? "Activity chart unavailable. Review coverage in Period Activity below." : "Use Update activity tables below to load this chart for the selected period."}</p>}
            <div className={chartStyles.chartMetadata}>
            <p className="form-help">Selected period: {periodLabel}</p>
            <p className="form-help">Coverage: {coverageText}.</p>
            {report?.coverage.status === "partial" ? <p className="form-help">Activity before the reporting start within this period is excluded.</p> : null}
            {report ? <p className="form-help">Generated <time dateTime={report.generatedAt}>{new Date(report.generatedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</time> (Asia/Manila).</p> : null}
            {busy ? <p className="form-help">Updating activity; any displayed values are from the last successful response.</p> : null}
            <p className="form-help">Counts may be inaccurate or incomplete. Reporting-window eligibility does not establish historical completeness.</p>
            <a className={chartStyles.periodLink} href={`#${heading}`}>Change Period <span aria-hidden="true">→</span></a>
            </div>
        </section>
        <section className={`dashboard-panel ${styles.panel} ${chartStyles.activityWorkflow}`} aria-labelledby={heading}>
        <h2 id={heading} tabIndex={-1} className={chartStyles.periodTarget}>Period Activity</h2>
        <p className="form-help">Research activity within the selected period.</p>
        {!configured ? <p className={styles.notice}>{availability === "invalid" ? "Activity reporting is unavailable pending reporting-start review. Current snapshot reports remain available." : ACTIVITY_UNAVAILABLE}</p> : null}
        <form onSubmit={event => { event.preventDefault(); void generate("preview"); }}>
            <fieldset disabled={busy} className={styles.fields} data-report-options={kind === "admin" ? "activity" : undefined}>
                <legend className="sr-only">Activity report options</legend>
                <label>Period type<select value={period.kind} onChange={event => change(defaults[event.target.value as keyof typeof defaults])}>
                    <option value="monthly">Monthly</option><option value="yearly">Yearly</option>
                </select></label>
                <label>{period.kind === "monthly" ? "Calendar month" : "Calendar year"}
                    <input type={period.kind === "monthly" ? "month" : "number"}
                        value={period.value} required min={period.kind === "yearly" ? 1900 : period.kind === "monthly" ? "1900-01" : undefined}
                        max={period.kind === "yearly" ? 2199 : period.kind === "monthly" ? "2199-12" : undefined}
                        onChange={event => change({ ...period, value: event.target.value })} />
                </label>
                <label>Activity file format<select value={format} onChange={event => { setFormat(event.target.value as "xlsx" | "pdf"); setDownload(null); }}>
                    <option value="xlsx">Excel (.xlsx)</option><option value="pdf">PDF (.pdf)</option>
                </select></label>
                <div className={styles.actions}>
                    <button type="submit" data-report-action={kind === "admin" ? "refresh" : undefined} className="action-with-icon" disabled={!configured}><NavigationIcon name="refresh" size={18} />{busy ? "Updating..." : "Update activity tables"}</button>
                    <button type="button" data-report-action={kind === "admin" ? "download" : undefined} className={`${styles.secondary} action-with-icon`} disabled={!configured || !report} onClick={() => void generate("download")}><NavigationIcon name="download" size={18} />Download activity report</button>
                </div>
            </fieldset>
        </form>
        <p className="form-help">Selected period: {periodLabel}</p>
        <p className="form-help">Coverage: {coverageText}.</p>
        <p className="form-help">Counts may be inaccurate or incomplete. Reporting-window eligibility does not establish historical completeness.</p>
        {report?.coverage.status === "partial" ? <p className="form-help">Activity before the reporting start within this period is excluded.</p> : null}
        <div role="status" aria-live="polite" aria-atomic="true">{busy ? "Activity report request in progress." : message}
            {download ? <a className={styles.download} href={download.url} download={download.name}>Download {download.name}</a> : null}
        </div>
        {error ? <p className="form-message" role="alert">{error}</p> : null}
        {report ? <div className={styles.results} aria-busy={busy}>
            <div className={styles.metadata}>
                <p>Generated: <time dateTime={report.generatedAt}>{new Date(report.generatedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</time> (Asia/Manila).</p>
            </div>
            <div className={styles.scroll}><table><caption>Activity totals</caption><thead><tr><th scope="col">Activity</th><th scope="col">Count</th></tr></thead>
                <tbody>{report.sections[0].rows.map(row => <tr key={row.id}><th scope="row">{row.label}</th><td>{row.value.toLocaleString("en-PH")}</td></tr>)}</tbody>
            </table></div>
        </div> : null}
        <details className={styles.notes}><summary>Reporting Coverage and Technical Details</summary>
            {report ? <>
                <p>{report.scope} · {coverageLabel(report.coverage.status)}</p>
                <p>UTC period: {report.period.startInclusive} (inclusive) to {report.period.endExclusive} (exclusive).</p>
                <p>Reporting start (UTC): {report.coverage.reportingStartUtc}. Included from: {report.coverage.effectiveStartInclusive}.</p>
                {report.sections.map(section => <p key={section.id}>{section.note}</p>)}
                {report.notes.map(note => <p key={note}>{note}</p>)}
            </> : <p>{ACTIVITY_COVERAGE_LIMITATION}</p>}
            <p>Asia/Manila calendar periods are used. Stored event timestamps are interpreted as UTC. Official outcomes include relevant historical decisions by previously authorized Advisers, including archived groups, and are not personal review attribution. Co-Adviser recommendations are excluded.</p>
        </details>
        </section>
    </>;
}
