import styles from "./dashboard-skeleton.module.css";

type SkeletonPage = "student" | "submissions" | "workspace" | "group" | "messages" | "repository" | "announcements" | "reports" | "adviser" | "groups" | "admin" | "activity-logs";
const titles: Record<SkeletonPage, string> = {
    student: "Student Dashboard", submissions: "Research Submissions", workspace: "Group Workspace",
    group: "My Group", messages: "Messages", repository: "Research Repository",
    announcements: "Announcements", reports: "Research Supervision Reports",
    adviser: "Adviser Dashboard", groups: "Research Groups", admin: "Admin Dashboard", "activity-logs": "Activity Logs",
};

function Lines() {
    return <div className={styles.lines}><span className={styles.medium} /><span /><span className={styles.short} /></div>;
}

function Panel({ rows = 0 }: { rows?: number }) {
    return <div className={styles.panel}><span className={styles.sectionTitle} />
        {rows ? Array.from({ length: rows }, (_, index) => <div className={styles.row} key={index}><Lines /></div>) : <Lines />}
    </div>;
}

function Metrics({ count }: { count: 3 | 4 }) {
    return <div className={`${styles.metrics} ${count === 4 ? styles.four : ""}`}>
        {Array.from({ length: count }, (_, index) => <div className={styles.panel} key={index}>
            <span className={styles.medium} /><span className={styles.value} /><span className={styles.short} />
        </div>)}
    </div>;
}

function Selector() {
    return <div className={styles.selector}><span className={styles.short} /><span className={styles.field} /></div>;
}

/** Compact panel skeleton for client-fetched sections during initial load only. */
export function PanelSkeleton({ label, rows = 2 }: { label: string; rows?: number }) {
    return <div aria-busy="true">
        <p role="status" className={styles.status}>{label}</p>
        <div className={styles.panel} aria-hidden="true">
            <span className={styles.sectionTitle} />
            {Array.from({ length: rows }, (_, index) => <div className={styles.row} key={index}><Lines /></div>)}
        </div>
    </div>;
}

/** Layout-matched skeleton for Research Progress cards during initial load only. */
export function ProgressCardSkeleton({ label, student = false, quick = false }: { label: string; student?: boolean; quick?: boolean }) {
    return <div className={styles.progressSkeleton} aria-busy="true">
        <p role="status" aria-live="polite" className={styles.status}>{label}</p>
        <div className={styles.stack} aria-hidden="true">
            {student && !quick ? <div className={styles.studentProgress}><Lines /><span className={styles.studentRing} /></div>
                : <div className={styles.metrics}>{Array.from({ length: 3 }, (_, index) => <div className={styles.panel} key={index}><span className={styles.short} /><span className={styles.value} /></div>)}</div>}
            <div className={styles.row}><Lines /></div>
            <div className={styles.row}><Lines /></div>
        </div>
    </div>;
}

/** Layout-matched skeleton for MRA/RA Research Tracker tabs during initial load only. */
export function TrackerTabSkeleton({ label, tab, main }: { label: string; tab: "overview" | "queue" | "templates"; main: boolean }) {
    return <section className={`${styles.panel} ${styles.trackerSkeleton}`} aria-busy="true" aria-label={label}>
        <p role="status" aria-live="polite" className={styles.status}>{label}</p>
        <div aria-hidden="true">
            <span className={styles.sectionTitle} />
            {tab === "overview" && <>
                <div className={`${styles.metrics} ${styles.four}`}>
                    {Array.from({ length: 4 }, (_, index) => <div className={styles.panel} key={index}><span className={styles.short} /><span className={styles.value} /></div>)}
                </div>
                {main ? <div className={styles.activityScroll}>
                    <div className={styles.activityTable}>
                        <div className={styles.activityTableHeader}>{Array.from({ length: 4 }, (_, index) => <div key={index}><span className={styles.medium} /></div>)}</div>
                        {Array.from({ length: 4 }, (_, index) => <div className={styles.activityTableRow} key={index}>
                            <div><span className={styles.medium} /><span className={styles.short} /></div>
                            <div><span className={styles.short} /></div>
                            <div><span className={styles.short} /></div>
                            <div><span className={styles.short} /></div>
                        </div>)}
                    </div>
                </div> : Array.from({ length: 3 }, (_, index) => <div className={styles.row} key={index}><Lines /></div>)}
            </>}
            {tab === "queue" && <>
                <span className={styles.medium} />
                {Array.from({ length: 3 }, (_, index) => <div className={styles.row} key={index}><Lines /></div>)}
            </>}
            {tab === "templates" && <div className={styles.templateSkeleton}>
                <div className={styles.stack}>{Array.from({ length: 3 }, (_, index) => <div className={styles.row} key={index}><Lines /></div>)}</div>
                <div className={styles.panel}><span className={styles.sectionTitle} /><Lines /><div className={styles.row}><Lines /></div></div>
            </div>}
        </div>
    </section>;
}

/** Static presentation only. Placeholder shapes never represent records or controls. */
export default function DashboardSkeleton({ page }: { page: SkeletonPage }) {
    return <main className={`dashboard-page ${styles.page}`} aria-label={titles[page]} aria-busy="true" data-skeleton={page}>
        <p role="status" className={styles.status}>Loading {page === "activity-logs" ? "activity history" : titles[page].toLowerCase()}…</p>
        <div aria-hidden="true">
            <div className={styles.header}><span className={styles.heading} /><div className={styles.headerTools}><span /><span /></div></div>
            {page !== "student" && <span className={styles.context} />}
            {page === "student" && <div className={styles.studentFlow}>
                <div className={styles.studentProject}><span className={styles.sectionTitle} /><span className={styles.heading} /><Selector /><Lines /></div>
                <div className={styles.studentProgress}><Lines /><span className={styles.studentRing} /></div>
                <Panel />
                <div className={styles.studentSecondary}><Panel /><Panel /></div>
                <Panel rows={2} />
            </div>}
            {page === "submissions" && <>
                <div className={styles.toolbar}><Selector /><span className={styles.action} /></div>
                <Panel />
                <div className={styles.toolbar}><span className={styles.sectionTitle} /><span className={styles.action} /></div>
                <Panel rows={3} />
            </>}
            {page === "workspace" && <>
                <Selector /><div className={styles.tabs}><span /><span /></div>
                <span className={styles.sectionTitle} />
                <div className={styles.stack}><Panel rows={1} /><Panel rows={1} /><Panel rows={1} /></div>
            </>}
            {page === "group" && <div className={styles.stack}>
                <div className={styles.panel}>
                    <span className={styles.sectionTitle} />
                    <div className={styles.columns}><Lines /><Lines /></div>
                </div>
                <Panel rows={3} />
            </div>}
            {page === "messages" && <div className={styles.messagesWorkspace}>
                <div className={styles.messagesHeader}><span className={styles.sectionTitle} /><span className={styles.short} /></div>
                <div className={styles.messagesBody}><Lines /><Lines /><Lines /></div>
                <div className={styles.messagesComposer}><span className={styles.field} /><span className={styles.action} /></div>
            </div>}
            {page === "repository" && <>
                <div className={styles.toolbar}><Selector /><span className={styles.action} /></div>
                <Panel rows={3} />
            </>}
            {page === "announcements" && <>
                <div className={styles.toolbar}><span className={styles.medium} /><span className={styles.action} /></div>
                <Panel rows={3} />
            </>}
            {page === "reports" && <>
                <div className={styles.stack}><Panel rows={2} /><Panel rows={2} /></div>
            </>}
            {page === "adviser" && <><Metrics count={3} /><Panel rows={2} /><Panel rows={2} /></>}
            {page === "groups" && <>
                <Metrics count={3} /><div className={styles.toolbar}><span className={styles.medium} /><span className={styles.action} /></div>
                <div className={styles.panel}><Selector /><div className={styles.row}><Lines /></div><div className={styles.row}><Lines /></div></div>
            </>}
            {page === "activity-logs" && <div className={styles.panel}>
                <div className={styles.activityNotices}><span /><span className={styles.medium} /><span className={styles.short} /></div>
                <div className={styles.activityFilters}><Selector /><Selector /></div>
                <span className={styles.action} />
                <div className={styles.activityCount}><span className={styles.medium} /><span className={styles.sectionTitle} /></div>
                <div className={styles.activityScroll}>
                    <div className={styles.activityTable}>
                        <div className={styles.activityTableHeader}>{Array.from({ length: 4 }, (_, index) => <div key={index}><span className={styles.medium} /></div>)}</div>
                        {Array.from({ length: 5 }, (_, index) => <div className={styles.activityTableRow} key={index}>
                            <div><span className={styles.medium} /></div>
                            <div><span className={styles.medium} /><span className={styles.short} /></div>
                            <div><span /></div>
                            <div><span className={styles.medium} /></div>
                        </div>)}
                    </div>
                </div>
                <div className={styles.activityPagination}><span className={styles.action} /><span className={styles.action} /></div>
            </div>}
            {page === "admin" && <>
                <Metrics count={4} />
                <div className={styles.columns}><Panel rows={3} /><Panel rows={3} /></div>
                <div className={styles.secondary}><span /><span /></div>
                <Panel rows={5} />
                <div className={styles.toolbar}><span className={styles.medium} /><span className={styles.action} /></div>
            </>}
        </div>
    </main>;
}
