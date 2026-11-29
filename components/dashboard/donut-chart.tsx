import styles from "./native-charts.module.css";

export type DonutRow = { label: string; value: number; color: string };
export default function DonutChart({ label, rows, totalLabel, emptyMessage }: {
    label: string; rows: DonutRow[]; totalLabel: string; emptyMessage: string;
}) {
    const total = rows.reduce((sum, row) => sum + row.value, 0);
    let offset = 0;
    return <figure className={styles.distribution} aria-label={label}>
        <div className={styles.ring}>
            <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
                <circle cx="60" cy="60" r="48" className={styles.track} />
                {total > 0 ? rows.filter(row => row.value > 0).map(row => {
                    const proportion = row.value / total * 100;
                    const start = offset; offset += proportion;
                    return <circle key={row.label} cx="60" cy="60" r="48" pathLength="100" fill="none"
                        stroke={row.color} strokeWidth="14" strokeDasharray={`${proportion} ${100 - proportion}`}
                        strokeDashoffset={-start} transform="rotate(-90 60 60)" />;
                }) : null}
            </svg>
            <div className={styles.center}><strong>{total.toLocaleString("en-PH")}</strong><span>{totalLabel}</span></div>
        </div>
        <dl className={styles.legend}>{rows.map(row => <div key={row.label}>
            <dt><span aria-hidden="true" className={styles.swatch} style={{ background: row.color }} />{row.label}</dt>
            <dd>{row.value.toLocaleString("en-PH")} ({total ? (row.value / total * 100).toLocaleString("en-PH", { maximumFractionDigits: 1 }) : "0"}%)</dd>
        </div>)}</dl>
        {total === 0 ? <p className="form-help">{emptyMessage}</p> : null}
    </figure>;
}

export function researchStatusColor(status: string) {
    switch (status) {
        case "Approved": return "var(--feedback)";
        case "Revision Required": return "var(--revision)";
        case "Under Review": return "var(--brand)";
        case "Submitted": return "var(--brand-gold)";
        default: return "var(--muted)";
    }
}
