import type { MilestoneProgress } from "@/lib/reporting/analytics";
import styles from "./native-charts.module.css";

export default function RadialProgressChart({ progress }: { progress: MilestoneProgress }) {
    const percentage = progress.configured > 0 ? progress.verified / progress.configured * 100 : null;
    return <figure className={styles.distribution} aria-label="Research Milestone Progress">
        <div className={styles.ring}>
            <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
                <circle cx="60" cy="60" r="48" className={styles.track} />
                {percentage !== null && percentage > 0 ? <circle cx="60" cy="60" r="48" pathLength="100" fill="none"
                    stroke="var(--feedback)" strokeWidth="14" strokeDasharray={`${percentage} ${100 - percentage}`}
                    transform="rotate(-90 60 60)" /> : null}
            </svg>
            <div className={styles.center}><strong>{percentage === null ? "—" : `${percentage.toLocaleString("en-PH", { maximumFractionDigits: 1 })}%`}</strong><span>{percentage === null ? "Not configured" : "Verified"}</span></div>
        </div>
        <dl className={styles.legend}>
            {percentage !== null ? <>
            <div><dt>Verified milestones</dt><dd>{progress.verified.toLocaleString("en-PH")}</dd></div>
            <div><dt>Not yet verified</dt><dd>{progress.notYetVerified.toLocaleString("en-PH")}</dd></div>
            <div><dt>Configured milestones</dt><dd>{progress.configured.toLocaleString("en-PH")}</dd></div>
            </> : null}
            <div><dt>Papers with milestones</dt><dd>{progress.papersWithMilestones.toLocaleString("en-PH")}</dd></div>
            <div><dt>Papers without milestones</dt><dd>{progress.papersWithoutMilestones.toLocaleString("en-PH")}</dd></div>
        </dl>
        {percentage === null ? <details><summary>Milestone Counts</summary>
            <p className="form-help">No milestones are configured for papers in active groups.</p>
            <dl className={styles.legend}>
                <div><dt>Verified milestones</dt><dd>{progress.verified.toLocaleString("en-PH")}</dd></div>
                <div><dt>Not yet verified</dt><dd>{progress.notYetVerified.toLocaleString("en-PH")}</dd></div>
                <div><dt>Configured milestones</dt><dd>{progress.configured.toLocaleString("en-PH")}</dd></div>
            </dl>
        </details> : null}
    </figure>;
}
