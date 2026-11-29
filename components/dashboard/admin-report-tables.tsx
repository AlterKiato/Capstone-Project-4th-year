import { reportGenerationLabel, SNAPSHOT_LABEL } from "@/lib/reporting/admin-report";
import { GROUP_REPORT_COLUMNS, groupReportValues, type SnapshotReport } from "@/lib/reporting/snapshot-report";
import styles from "./admin-report.module.css";

const interpretation: Record<string, string> = {
    users: "Current accounts, including inactive accounts.",
    groups: "Includes active and archived groups.",
    papers: "Current papers, not submission versions; includes archived groups.",
    submissions: "Submission versions, including older versions.",
    revisions: "Current version status; overlaps reviewed workload.",
    "group-summary": "All groups. Projects count papers; workload counts submission versions.",
    repository: "Published Approved papers with an Approved submission.",
};

export default function AdminReportTables({ report }: { report: SnapshotReport }) {
    return <section aria-label="Report tables" className={styles.results}>
        <div className={styles.metadata}>
            <h3>Reporting tables</h3>
            <p className="form-help">Generated <time dateTime={report.generatedAt}>{reportGenerationLabel(report.generatedAt)}</time> ({report.timezone}). {report.scope}.</p>
            <p className="form-help">{SNAPSHOT_LABEL}. These values do not describe the end of a historical period.</p>
        </div>
        <div className={styles.tables}>{report.sections.map(section => <div className={`${styles.tableBlock} ${section.groupRows ? styles.groupBlock : ""}`} key={section.id}>
            <div className={styles.scroll} tabIndex={0} role="region" aria-label={`${section.label} table`}>
                <table className={section.groupRows ? styles.groupTable : undefined}>
                    <caption>{section.label}</caption>
                    <thead><tr>{(section.groupRows ? GROUP_REPORT_COLUMNS : ["Metric", "Count"]).map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
                    <tbody>{section.groupRows ? section.groupRows.map(group => <tr key={group.id}>{groupReportValues(group).map((value, index) =>
                        index === 0 ? <th scope="row" key={index}>{value}</th> : <td key={index}>{typeof value === "number" ? value.toLocaleString("en-PH") : value}</td>)}</tr>) :
                        section.rows.map(row => <tr key={row.id}><th scope="row">{row.label}</th><td>{row.value.toLocaleString("en-PH")}</td></tr>)}</tbody>
                </table>
            </div>
            <p className="form-help">{interpretation[section.id] ?? section.note}</p>
            {(section.groupRows ? !section.groupRows.length : section.rows.every(row => row.value === 0)) ? <p className="form-help">No records are currently available for this section.</p> : null}
        </div>)}</div>
        <details className={styles.notes}><summary>Report Notes</summary>
            {report.reportType === "current-summary" ? <p>The overview and report tables are separate live reads. Each shows a current snapshot at its generation time.</p> : null}
            <dl>{report.sections.map(section => <div key={section.id}><dt>{section.label}</dt><dd>{section.note}</dd></div>)}</dl>
            {report.notes.map(note => <p key={note}>{note}</p>)}
        </details>
    </section>;
}
