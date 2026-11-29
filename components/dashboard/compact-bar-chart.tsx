import styles from "./compact-bar-chart.module.css";

export default function CompactBarChart({ label, rows, emptyMessage, vertical = false, scrollable = false }: {
    label: string;
    rows: { id?: string; label: string; value: number }[];
    emptyMessage: string;
    vertical?: boolean; scrollable?: boolean;
}) {
    const largest = rows.reduce((max, row) => Math.max(max, row.value), 0);
    return <figure className={styles.chart} aria-label={label}>
        <div className={scrollable || vertical ? styles.scroll : undefined} role={scrollable || vertical ? "region" : undefined}
            aria-label={scrollable || vertical ? `${label} categories` : undefined} tabIndex={scrollable || vertical ? 0 : undefined}>
        <dl className={vertical ? styles.vertical : styles.rows}>
            {rows.map(row => <div className={styles.row} key={row.id ?? row.label}>
                <dt>{row.label}</dt>
                <dd>
                    <span className={styles.track} aria-hidden="true"><span className={styles.bar} style={{ [vertical ? "height" : "width"]: `${largest ? row.value / largest * 100 : 0}%` }} /></span>
                    <span className={styles.value}>{row.value.toLocaleString("en-PH")}</span>
                </dd>
            </div>)}
        </dl>
        </div>
        {largest === 0 ? <p className="form-help">{emptyMessage}</p> : null}
    </figure>;
}
