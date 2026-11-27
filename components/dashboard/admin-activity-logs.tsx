import Link from "next/link";
import Form from "next/form";
import ActivityFilterSubmit from "./activity-filter-submit";
import ActivityLogExport from "./activity-log-export";
import { ACTIVITY_CATEGORIES, ACTIVITY_HISTORY_PATH, ACTIVITY_PAGE_SIZE, DEFAULT_ACTIVITY_QUERY, activityHistoryHref, formatActivityDescription, type AdminActivityResult } from "@/lib/validations/admin-activity";
import styles from "./admin-activity-logs.module.css";

export default function AdminActivityLogs({ result }: { result: AdminActivityResult }) {
    const query = result.success ? result.query : DEFAULT_ACTIVITY_QUERY;
    return <section className={`dashboard-panel ${styles.panel}`} aria-label="Activity history">
        <p className="form-help">Recorded history is incomplete. Actor names are current account information, not historical snapshots. Some descriptions are withheld to protect sensitive details.</p>
        <p className="form-help">Recorded timestamps have no timezone. Their historical timezone interpretation is unverified.</p>
        <Form action={ACTIVITY_HISTORY_PATH} prefetch={false} scroll={false} className={styles.filters}>
            <input type="hidden" name="page" value="1" />
            <label>Search activity<input type="search" name="q" maxLength={100} defaultValue={query.q} placeholder="Event, actor name or user ID" /></label>
            <label>Event category<select name="category" defaultValue={query.category}>
                {ACTIVITY_CATEGORIES.map(category => <option value={category.value} key={category.value}>{category.label}</option>)}
            </select></label>
            <ActivityFilterSubmit />
        </Form>
        {!result.success ? <p role="alert" className="form-message">{result.message}</p> : <>
            <ActivityLogExport key={JSON.stringify([query.q, query.category])} query={{ q: query.q, category: query.category }} />
            <p className="form-help">{result.total.toLocaleString("en-PH")} matching records. Up to {ACTIVITY_PAGE_SIZE} per page.</p>
            {result.records.length === 0 ? <p className={styles.empty}>No activity records match this page. Try different filters or return to the first page.</p>
                : <div className={styles.scroll} role="region" aria-label="Scrollable activity table" tabIndex={0}>
                    <table><caption>Recorded activity</caption><thead><tr>
                        <th scope="col">Event</th><th scope="col">Actor (current account)</th><th scope="col">Description</th><th scope="col">Recorded timestamp</th>
                    </tr></thead><tbody>{result.records.map(record => <tr key={record.id}>
                        <th scope="row">{record.action}</th>
                        <td>{record.actorName ?? "Account name unavailable"}<span className={styles.actorId}>User ID {record.actorId}</span></td>
                        <td>{formatActivityDescription(record.action, record.description) ?? "Description unavailable."}</td>
                        <td>{record.recordedAt}</td>
                    </tr>)}</tbody></table>
                </div>}
            <nav className={styles.pagination} aria-label="Activity history pages">
                {result.hasPrevious ? <Link href={activityHistoryHref(query, query.page - 1)} prefetch={false}>Previous</Link> : <span aria-disabled="true">Previous</span>}
                <span>Page {query.page}</span>
                {result.hasNext ? <Link href={activityHistoryHref(query, query.page + 1)} prefetch={false}>Next</Link> : <span aria-disabled="true">Next</span>}
                {query.page > 1 ? <Link href={activityHistoryHref(query)} prefetch={false}>First page</Link> : null}
            </nav>
        </>}
    </section>;
}
