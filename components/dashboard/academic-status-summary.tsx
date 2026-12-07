import Link from "next/link";
import type { AcademicPresentation } from "@/lib/academic-presentation";
import { clearanceStateLabel, studentRequirementMessage } from "@/lib/academic-presentation";
import styles from "./academic-status-summary.module.css";

export default function AcademicStatusSummary({ data }: { data: AcademicPresentation }) {
    return <section className={styles.summary} aria-labelledby={`academic-status-${data.project.id}`}>
        <div className={styles.header}><div><h2 id={`academic-status-${data.project.id}`}>Academic status</h2><p className={styles.state}>{clearanceStateLabel(data.clearance.state)}</p></div>
            <Link className={styles.printLink} href={`/research-clearance/${data.project.id}`} target="_blank" rel="noopener">Prepare signature form <span className="sr-only">(opens a new tab)</span></Link>
        </div>
        <dl className={styles.facts}>
            <div><dt>Official recommendation</dt><dd>{data.academic?.recommendation ?? "Not recorded"}</dd></div>
            <div><dt>Official score</dt><dd>{data.academic?.score == null ? "Pending / not recorded" : `${data.academic.score} / 100`}</dd></div>
            <div><dt>Evaluated manuscript</dt><dd>{data.academic?.evaluatedVersion ?? "Not recorded"}</dd></div>
            <div><dt>Latest manuscript</dt><dd>{data.manuscript ? `${data.manuscript.version} · ${data.manuscript.approved ? "Manuscript Approved" : data.manuscript.status}` : "Not submitted"}</dd></div>
            <div><dt>Correction responses</dt><dd>{data.corrections.completed} / {data.corrections.required}</dd></div>
            <div><dt>Verified Tracker milestones</dt><dd>{data.tracker.verified} / {data.tracker.assigned}{!data.tracker.configured && " · Not configured"}</dd></div>
            <div><dt>Repository</dt><dd>{data.publication.published ? `Published · ${data.publication.version ?? "Version unavailable"}` : "Not published"}</dd></div>
        </dl>
        {data.academic?.requiresRedefense && <p className={styles.notice}>Re-defense is outstanding. Contact your Main Research Adviser.</p>}
        {data.clearance.state === "renewal" && <p className={styles.notice}>Academic evidence changed after the earlier clearance. A new authorized clearance decision is required.</p>}
        {data.clearance.state !== "valid" && <details className={styles.requirements}><summary>Remaining requirements ({data.unmetConditionCodes.length})</summary>{data.unmetConditionCodes.length ? <ul className={styles.requirementsList}>{data.unmetConditionCodes.map((code, index) => <li key={code}>{studentRequirementMessage(code, data.blockers[index])}</li>)}</ul>
            : <p className={styles.requirementsEmpty}>System prerequisites are satisfied. Your Main Research Adviser must verify external conditions and physical institutional approvals before granting clearance.</p>}</details>}
        <p className={styles.help}>A recommendation records the defense outcome. Minor or major revisions may remain recorded after corrections and final clearance; routine manuscript revisions do not require another defense result.</p>
        {data.archived && <p className={styles.help}>Archived research history is read-only.</p>}
    </section>;
}
