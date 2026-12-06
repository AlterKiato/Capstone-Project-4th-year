import Link from "next/link";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import AnnouncementControls from "@/components/dashboard/announcement-controls";
import { readAnnouncements } from "@/lib/services/announcement.service";
import styles from "@/components/dashboard/announcements.module.css";
import StudentAnnouncements from "@/components/dashboard/student-announcements";
import { getDashboardAccount } from "@/lib/services/dashboard-account.service";
import { ROLE_IDS } from "@/lib/auth/roles";

export default async function AnnouncementsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const query = await searchParams;
    const archived = query.view === "archived";
    const search = typeof query.search === "string" ? query.search : "";
    const page = query.page === undefined ? 1 : Number(query.page);
    const [result, account] = await Promise.all([
        readAnnouncements({ archived, search, page, ...(query.id !== undefined ? { id: Number(query.id) } : {}) }),
        getDashboardAccount(),
    ]);
    if (account?.roleId === ROLE_IDS.STUDENT) return <main className="dashboard-page">
        <DashboardHeader title="Announcements" description="Institutional updates for your current role, academic affiliation and research group." />
        <StudentAnnouncements key={`${page}:${search}:${query.id ?? "all"}:${archived}`} records={result.success ? result.data.records : []}
            error={result.success ? undefined : result.message} hasMore={result.success && result.data.hasMore}
            search={search} page={page} direct={query.id !== undefined} />
    </main>;
    if (account?.roleId === ROLE_IDS.ADVISER || account?.roleId === ROLE_IDS.ADMIN) return <main className="dashboard-page">
        <DashboardHeader title="Announcements" description={account.roleId === ROLE_IDS.ADMIN ? "Read, publish and manage institutional announcements." : result.success && result.data.groupOnly ? "Read updates and publish to your currently assigned research groups." : "Read updates and manage the announcements you publish."} />
        <StudentAnnouncements key={`${page}:${search}:${query.id ?? "all"}:${archived}`} records={result.success ? result.data.records : []}
            error={result.success ? undefined : result.message} hasMore={result.success && result.data.hasMore}
            search={search} page={page} direct={query.id !== undefined} archived={archived}
            toolbar={result.success && result.data.canPublish && <div className={styles.adviserToolbar}>
                <nav aria-label="Announcement views" className={styles.tabs}><Link href="/dashboard/announcements" aria-current={!archived ? "page" : undefined}>Active</Link><Link href="/dashboard/announcements?view=archived" aria-current={archived ? "page" : undefined}>Archived history</Link></nav>
                <AnnouncementControls catalog={result.data.catalog} groups={result.data.groups} groupOnly={result.data.groupOnly} variant="adviser" />
                {result.data.groupOnly && !result.data.groups.length && <p role="status" className={styles.assignmentNotice}>No assigned groups. Group announcements require a current group assignment.</p>}
            </div>}
            actions={result.success ? Object.fromEntries(result.data.records.filter(record => record.canManage).map(record => [record.id, <AnnouncementControls key={record.id} record={record} variant="adviser" />])) : undefined} />
    </main>;
    return <main className="dashboard-page"><DashboardHeader title="Announcements" description="Institutional updates for your current role, academic affiliation and research group." />
        {!result.success ? <p role="alert" className="form-message">{result.message}</p> : <>
            <div className={styles.toolbar}>
                {result.data.canPublish ? <nav aria-label="Announcement views" className={styles.tabs}><Link href="/dashboard/announcements" aria-current={!archived ? "page" : undefined}>Active</Link><Link href="/dashboard/announcements?view=archived" aria-current={archived ? "page" : undefined}>Archived history</Link></nav> : <span />}
                {result.data.canPublish && <AnnouncementControls catalog={result.data.catalog} groups={result.data.groups} groupOnly={result.data.groupOnly} />}
            </div>
            <div className={styles.toolbar}><form><label>Search announcements<input type="search" name="search" maxLength={100} defaultValue={search} /></label>{archived && <input type="hidden" name="view" value="archived" />}<button type="submit">Search</button></form>{query.id !== undefined && <Link href="/dashboard/announcements">All announcements</Link>}</div>
            {!result.data.records.length ? <section className="dashboard-panel"><h2>{query.id !== undefined ? "Announcement unavailable" : "No announcements found"}</h2><p>{query.id !== undefined ? "This announcement may be archived or no longer available to your account." : archived ? "No archived announcements match this view." : "Applicable announcements will appear here."}</p></section> :
                <ul className={styles.list}>{result.data.records.map(record => <li key={record.id}><article className={styles.record}>
                    <h2>{record.title}</h2><p className={styles.meta}>{record.author} · Published <time dateTime={record.publishedAt}>{new Date(record.publishedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</time>{record.archived ? " · Archived" : ""}</p>
                    <p className={styles.message}>{record.message}</p><p className={styles.meta}>Audience: {record.audience}</p>
                    {record.canManage && <AnnouncementControls record={record} />}
                </article></li>)}</ul>}
            {query.id === undefined && <nav className={styles.toolbar} aria-label="Announcement pages">{page > 1 && <Link href={`?view=${archived ? "archived" : "active"}&search=${encodeURIComponent(search)}&page=${page - 1}`}>Previous</Link>}{result.data.hasMore && <Link href={`?view=${archived ? "archived" : "active"}&search=${encodeURIComponent(search)}&page=${page + 1}`}>Next</Link>}</nav>}
        </>}
    </main>;
}
