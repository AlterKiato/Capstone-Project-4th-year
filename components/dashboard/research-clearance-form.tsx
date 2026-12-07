import type { AcademicPresentation } from "@/lib/academic-presentation";
import { clearanceStateLabel, printableRequirementMessage } from "@/lib/academic-presentation";
import styles from "./research-clearance-form.module.css";
const date = (value: string | null) => value ? new Date(value).toLocaleDateString("en-PH", { timeZone: "Asia/Manila", year: "numeric", month: "short", day: "numeric" }) : "Not recorded";
export default function ResearchClearanceForm({ data }: { data: AcademicPresentation }) {
    const valid = data.clearance.state === "valid";
    return <article className={styles.sheet}>
        <header className={styles.heading}><p>College of Arts &amp; Sciences of Asia &amp; the Pacific</p><p>CASAP Rodriguez Campus · Senior High School Research</p><h1>Research Clearance Form</h1>
            <p className={styles.status}>{valid ? "Final Research Clearance — Current Recorded Approval" : "For Institutional Signatures — Clearance Pending"}</p>
            {data.clearance.state === "renewal" && <p><strong>Previous clearance invalidated — renewed clearance required.</strong></p>}
        </header>
        <p className={styles.disclaimer}>Supplementary application-generated document. This is not a certified official institutional form. CASAP&apos;s required template and signatories are unconfirmed; the institution determines applicable approvals.</p>
        <section><h2>Research information</h2><h3 className={styles.title}>{data.project.title}</h3>
            <dl className={styles.facts}><div><dt>Research group</dt><dd>{data.project.groupName}</dd></div><div><dt>School year</dt><dd>{data.project.schoolYear}</dd></div>
                <div><dt>Strand / section</dt><dd>{data.project.strand} · {data.project.section}</dd></div><div><dt>Group members</dt><dd>{data.project.members.join(", ") || "Not recorded"}</dd></div>
                <div><dt>Evaluated manuscript</dt><dd>{data.academic?.evaluatedVersion ?? "Not recorded"}</dd></div><div><dt>Latest / final manuscript</dt><dd>{data.manuscript ? `${data.manuscript.version} · ${data.manuscript.approved ? "Manuscript Approved" : data.manuscript.status}` : "Not submitted"}</dd></div></dl>
        </section>
        <section><h2>Academic record and requirements</h2><dl className={styles.facts}>
            <div><dt>Academic recommendation</dt><dd>{data.academic?.recommendation ?? "Not recorded"}</dd></div><div><dt>Official consolidated score</dt><dd>{data.academic?.score == null ? "Pending / not recorded" : `${data.academic.score} / 100`}</dd></div>
            <div><dt>Defense / evaluation date</dt><dd>{data.academic?.evaluationDate ?? "Not recorded"}</dd></div><div><dt>Re-defense</dt><dd>{data.academic?.requiresRedefense ? "Outstanding" : data.academic ? "No outstanding requirement recorded" : "Academic result not recorded"}</dd></div>
            <div><dt>Correction responses</dt><dd>{data.corrections.completed} / {data.corrections.required} completed{!data.corrections.documented && " · Required corrections undocumented"}</dd></div>
            <div><dt>Tracker milestones</dt><dd>{data.tracker.verified} / {data.tracker.assigned} officially verified{!data.tracker.configured && " · Not configured"}</dd></div></dl>
            {!valid && <div className={styles.requirements}><strong>Remaining Requirements</strong>{data.unmetConditionCodes.length ? <ul>{data.unmetConditionCodes.map((code, index) => <li key={code}>{printableRequirementMessage(code, data.blockers[index])}</li>)}</ul> : <p>System prerequisites satisfied; external academic conditions and physical approvals still require Main Adviser confirmation and a clearance decision.</p>}</div>}
            <p className={styles.small}>The recommendation records the academic outcome and may remain Minor or Major Revisions after corrections are completed. Preparing or signing this form does not grant application clearance.</p>
        </section>
        <section className={styles.clearance}><h2>Recorded clearance status</h2><p><strong>{clearanceStateLabel(data.clearance.state)}</strong>{data.archived && " · Archived research history"}</p>
            {valid ? <p>Clearance #{data.clearance.id} · Cleared manuscript {data.clearance.clearedVersion} · Recorded by {data.clearance.adviser} · {date(data.clearance.grantedAt)}</p>
                : data.clearance.invalidatedAt && <p>Previous record #{data.clearance.id} invalidated {date(data.clearance.invalidatedAt)}. It is not a current approval.</p>}
            <p>Repository: {data.publication.published ? `Published · ${data.publication.version ?? "Version unavailable"}` : "Not published"}. Publication is separate from academic clearance.</p>
        </section>
        <section className={styles.signatures}><h2>Physical institutional signatures</h2><p className={styles.small}>Use the institution&apos;s required signatories. Neutral spaces below do not certify that approval or signatures have been obtained.</p>
            {[1, 2].map(number => <div className={styles.signature} key={number}><div><span>Authorized institutional signatory — name / role</span><span className={styles.line} /></div><div><span>Signature</span><span className={styles.line} /></div><div><span>Date</span><span className={styles.line} /></div></div>)}
        </section>
        <footer className={styles.footer}>ThesiSHS AI supplementary form · Project #{data.project.id} · Prepared {date(data.preparedAt)} · Snapshot only; verify current clearance in the application.</footer>
    </article>;
}
