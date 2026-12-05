import type { AcademicClearanceEligibility } from "@/lib/academic-clearance";
import styles from "./academic-clearance-eligibility.module.css";

export default function AcademicClearanceEligibilitySummary({ result, embedded = false }: { result: AcademicClearanceEligibility; embedded?: boolean }) {
    return <section className={`${embedded ? "" : "dashboard-panel"} ${styles.section}`} aria-labelledby="clearance-eligibility-heading">
        <h2 id="clearance-eligibility-heading">Academic Clearance Eligibility</h2>
        <p className={styles.state}>{result.eligible ? "System prerequisites satisfied — Ready for final clearance review." : "System prerequisites incomplete"}</p>
        <p className="form-help">Read-only prerequisite check. Eligibility alone does not grant Final Research Clearance.</p>
        <dl className={styles.counts}>
            <div><dt>Official result</dt><dd>{result.academicResultId ? `#${result.academicResultId} · ${result.academicResult?.recommendation}` : "Unavailable"}</dd></div>
            <div><dt>Official score</dt><dd>{result.scoreAvailable ? result.academicResult?.score : "Pending / unavailable"}</dd></div>
            <div><dt>Correction responses</dt><dd>{result.corrections.completed} / {result.corrections.required}</dd></div>
            <div><dt>Final manuscript</dt><dd>{result.finalManuscript ? `${result.finalManuscript.version} · ${result.finalManuscript.status}` : "Unavailable"}</dd></div>
            <div><dt>Verified Tracker milestones</dt><dd>{result.tracker.verified} / {result.tracker.assigned}</dd></div>
        </dl>
        {result.unmetConditions.length > 0 && <div><h3>Remaining prerequisites</h3><ul>{result.unmetConditions.map(row => <li key={row.code}>{row.message}</li>)}</ul></div>}
        <details><summary>Completed prerequisites ({result.conditions.filter(row => row.satisfied).length})</summary>
            <ul>{result.conditions.filter(row => row.satisfied).map(row => <li key={row.code}>{row.message}</li>)}</ul>
        </details>
    </section>;
}
