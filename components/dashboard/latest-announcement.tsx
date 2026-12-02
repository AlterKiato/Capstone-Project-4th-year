import Link from "next/link";
import { readAnnouncements } from "@/lib/services/announcement.service";
import styles from "./announcements.module.css";
import adminStyles from "./admin-announcement.module.css";
import NavigationIcon from "./navigation-icon";

export default async function LatestAnnouncement({ variant = "default" }: { variant?: "default" | "admin" | "student" | "adviser" } = {}) {
    const result = await readAnnouncements({}, true);
    if (variant === "admin" || variant === "student" || variant === "adviser") {
        const record = result.success ? result.data.records[0] : undefined;
        if (result.success && !record) return null;
        const headingId = `${variant}-announcement-heading`;
        return <section className={`dashboard-panel ${adminStyles.card}`} aria-labelledby={headingId} data-announcement-variant={variant}>
            <span className={adminStyles.icon}><NavigationIcon name="bell" size={22} /></span>
            <div className={adminStyles.content}>
                <h2 id={headingId} className={adminStyles.label}>Latest Announcement</h2>
                {record ? <>
                    <h3 className={adminStyles.title}>{record.title}</h3>
                    <p className={adminStyles.preview}>{record.message.slice(0, 220)}{record.message.length > 220 ? "…" : ""}</p>
                    <p className={adminStyles.meta}>{record.author}<span aria-hidden="true"> · </span><time dateTime={record.publishedAt}>{new Date(record.publishedAt).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Manila" })}</time></p>
                </> : <p className={adminStyles.preview}>Announcements are temporarily unavailable. Open announcements to try again.</p>}
            </div>
            <Link className={adminStyles.action} href={record ? `/dashboard/announcements?id=${record.id}` : "/dashboard/announcements"}>
                {record ? "Read announcement" : "Open announcements"}<NavigationIcon name="arrow-right" size={16} />
            </Link>
        </section>;
    }
    if (!result.success) return <section className={`dashboard-panel ${styles.widget}`}><h2 className="dashboard-label">Latest Announcement</h2><p className="form-help">Announcements are temporarily unavailable. <Link href="/dashboard/announcements">Open announcements</Link>.</p></section>;
    const record = result.data.records[0];
    if (!record) return null;
    return <section className={`dashboard-panel ${styles.widget}`} aria-labelledby="latest-announcement-title">
        <h2 id="latest-announcement-title" className="dashboard-label">Latest Announcement</h2><h3>{record.title}</h3>
        <p>{record.message.slice(0, 220)}{record.message.length > 220 ? "…" : ""}</p>
        <p className={styles.meta}>{record.author} · <time dateTime={record.publishedAt}>{new Date(record.publishedAt).toLocaleDateString("en-PH", { timeZone: "Asia/Manila" })}</time></p>
        <Link className="context-detail" href={`/dashboard/announcements?id=${record.id}`}>Read announcement</Link>
    </section>;
}
