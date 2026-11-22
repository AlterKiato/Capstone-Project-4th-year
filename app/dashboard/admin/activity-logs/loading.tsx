import styles from "@/components/dashboard/admin-management.module.css";

export default function LoadingActivityLogs() {
    return <main className={`dashboard-page admin-surface ${styles.page}`}>
        <h1>Activity Logs</h1>
        <section className="dashboard-panel" aria-label="Activity history" aria-busy="true">
            <p role="status" className="form-help">Loading activity history...</p>
        </section>
    </main>;
}
