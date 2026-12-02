import type { TrackerDirectory } from "@/lib/services/research-tracker.service";
import ring from "./student-progress-widgets.module.css";
import styles from "./research-tracker.module.css";

/** Presentation of the existing active-group aggregate; never average paper percentages. */
export default function MainResearchProgress({ summary }: { summary: TrackerDirectory["summary"] }) {
    const percentage = summary.configured ? Math.round(summary.verified / summary.configured * 100) : null;
    return <div className={styles.progressSummary}>
        <div className={ring.completion}>
            {percentage === null ? <p className={styles.summary}>Not configured</p> : <div className={ring.completionRing} role="progressbar" aria-label="Active-group milestone verification"
                aria-valuemin={0} aria-valuemax={summary.configured} aria-valuenow={summary.verified}
                aria-valuetext={`${summary.verified} of ${summary.configured} milestones verified, ${percentage}%`}>
                <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                    <circle className={ring.ringTrack} cx="50" cy="50" r="44" />
                    <circle className={ring.ringValue} cx="50" cy="50" r="44" pathLength="100" strokeDasharray="100"
                        strokeDashoffset={100 - summary.verified / summary.configured * 100} transform="rotate(-90 50 50)" />
                </svg>
                <span aria-hidden="true">{percentage}<small>%</small></span>
            </div>}
            <p className="form-help">{summary.verified.toLocaleString("en-PH")} / {summary.configured.toLocaleString("en-PH")} milestones verified</p>
        </div>
        <dl className={styles.stats}>
            <div><dt>Active-group papers</dt><dd>{summary.papers.toLocaleString("en-PH")}</dd></div>
            <div><dt>Overdue requirements</dt><dd>{summary.overdue.toLocaleString("en-PH")}</dd></div>
            <div><dt>Awaiting verification</dt><dd>{summary.awaiting.toLocaleString("en-PH")}</dd></div>
            <div><dt>Unconfigured papers</dt><dd>{summary.unconfigured.toLocaleString("en-PH")}</dd></div>
        </dl>
    </div>;
}
