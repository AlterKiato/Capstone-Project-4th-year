import styles from "./student-progress-widgets.module.css";

/** Shared Student dashboard/Tracker visual; callers supply the approved summary. */
export default function VerifiedMilestoneRing({ completed, total }: { completed: number; total: number }) {
    if (!total) return null;
    const percent = Math.round(completed / total * 100);
    return <div className={styles.completion}>
        <div className={styles.completionRing} role="progressbar" aria-label="Verified milestone completion"
            aria-valuemin={0} aria-valuemax={total} aria-valuenow={completed}
            aria-valuetext={`${completed} of ${total} milestones verified, ${percent}%`}>
            <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                <circle className={styles.ringTrack} cx="50" cy="50" r="44" />
                <circle className={styles.ringValue} cx="50" cy="50" r="44" pathLength="100" strokeDasharray="100"
                    strokeDashoffset={100 - completed / total * 100} transform="rotate(-90 50 50)" />
            </svg>
            <span aria-hidden="true">{percent}<small>%</small></span>
        </div>
        <p className="form-help">Milestone completion</p>
    </div>;
}
