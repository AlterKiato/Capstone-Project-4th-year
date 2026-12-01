import Link from "next/link";
import Form from "next/form";
import ActivityCategoryFilter from "./activity-category-filter";
import ActivitySearchInput from "./activity-search-input";
import ActivityLogTitleGuard from "./activity-log-title-guard";
import ActivityLogExport from "./activity-log-export";
import { ACTIVITY_CATEGORIES, ACTIVITY_HISTORY_PATH, ACTIVITY_PAGE_SIZE, DEFAULT_ACTIVITY_QUERY, activityHistoryHref, formatActivityDescription, type AdminActivityResult } from "@/lib/validations/admin-activity";
import styles from "./admin-activity-logs.module.css";

export default function AdminActivityLogs({ result }: { result: AdminActivityResult }) {
    const query = result.success ? result.query : DEFAULT_ACTIVITY_QUERY;
    return <section className={`dashboard-panel ${styles.panel}`} aria-label="Activity history">
        <ActivityLogTitleGuard pathname={ACTIVITY_HISTORY_PATH} />
        <p className="form-help">Recorded history is incomplete. Actor names are current account information, not historical snapshots. Some descriptions are withheld to protect sensitive details.</p>
        <p className="form-help">Recorded timestamps have no timezone. Their historical timezone interpretation is unverified.</p>
        <p id="activity-filter-help" className="form-help">Event categories filter automatically. Press Enter to search.</p>
        <Form action={ACTIVITY_HISTORY_PATH} prefetch={false} scroll={false} className={styles.filters}>
            <input type="hidden" name="page" value="1" />
            <label>Search activity<ActivitySearchInput query={query} /></label>
            <label>Event category<ActivityCategoryFilter category={query.category}>
                {ACTIVITY_CATEGORIES.map(category => <option value={category.value} key={category.value}>{category.label}</option>)}
            </ActivityCategoryFilter></label>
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
