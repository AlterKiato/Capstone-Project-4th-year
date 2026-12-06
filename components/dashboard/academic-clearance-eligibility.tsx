import type { AcademicClearanceEligibility, ClearanceCondition } from "@/lib/academic-clearance";
import styles from "./academic-clearance-eligibility.module.css";

export default function AcademicClearanceEligibilitySummary({ result, embedded = false }: { result: AcademicClearanceEligibility; embedded?: boolean }) {
    function condition(row: ClearanceCondition) {
        const evidence = row.code === "responses" || row.code === "corrections_documented" ? `${result.corrections.completed} / ${result.corrections.required} correction responses`
            : row.code === "manuscript" ? result.finalManuscript ? `${result.finalManuscript.version} - ${result.finalManuscript.status}` : "No final manuscript available"
                : row.code === "tracker" ? `${result.tracker.verified} / ${result.tracker.assigned} milestones verified` : null;
        return <li key={row.code}><p>{row.message}</p>{evidence && <span className={styles.evidence}>{evidence}</span>}</li>;
    }
    const satisfied = result.conditions.filter(row => row.satisfied);
    return <section className={`${embedded ? "" : "dashboard-panel"} ${styles.section}`} aria-labelledby="clearance-eligibility-heading">
        <h2 id="clearance-eligibility-heading">Clearance Eligibility</h2>
        <p className={`${styles.state} ${result.eligible ? styles.satisfied : styles.outstanding}`}>{result.eligible ? "System prerequisites satisfied" : `Outstanding requirements (${result.unmetConditions.length})`}</p>
        {result.unmetConditions.length > 0 && <ul className={styles.requirements}>{result.unmetConditions.map(condition)}</ul>}
        <details className={styles.completed}><summary>Satisfied requirements ({satisfied.length})</summary><ul className={styles.requirements}>{satisfied.map(condition)}</ul></details>
        <p className="form-help">System eligibility alone does not grant Final Research Clearance.</p>
    </section>;
}
