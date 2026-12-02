"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import NavigationIcon from "./navigation-icon";
import type { AnnouncementRecord } from "@/lib/services/announcement.service";
import styles from "./student-announcements.module.css";

const date = (value: string, full = false) => new Date(value).toLocaleString("en-PH", {
    timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric",
    ...(full ? { hour: "numeric", minute: "2-digit" } as const : {}),
});

export default function StudentAnnouncements({ records, error, hasMore, search, page, direct, toolbar, actions, archived = false }: {
    records: AnnouncementRecord[]; error?: string; hasMore: boolean; search: string; page: number; direct: boolean;
    toolbar?: ReactNode; actions?: Record<number, ReactNode>; archived?: boolean;
}) {
    const [selectedId, setSelectedId] = useState(records[0]?.id);
    const selected = records.find(record => record.id === selectedId) ?? records[0];
    const baseUrl = `/dashboard/announcements${archived ? "?view=archived" : ""}`;
    return <div className={styles.workspace}>
        {toolbar}
        <div className={styles.toolbar}>
            <form className={styles.search}>
                {archived && <input type="hidden" name="view" value="archived" />}
                <label htmlFor="student-announcement-search">Search announcements</label>
                <div><input id="student-announcement-search" type="search" name="search" maxLength={100} defaultValue={search} autoComplete="off" placeholder="Search titles or messages…" />
                    <button type="submit">Search<NavigationIcon name="arrow-right" size={16} /></button></div>
            </form>
            {(direct || search) && <Link className={styles.clear} href={baseUrl}>{direct ? "All announcements" : "Clear search"}</Link>}
        </div>
        {error ? <section className={styles.empty}><NavigationIcon name="bell" size={24} /><h2>Announcements unavailable</h2><p role="alert">{error}</p><Link href="/dashboard/announcements">Reload announcements</Link></section> : !selected ?
            <section className={styles.empty}><NavigationIcon name="bell" size={24} /><h2>{direct ? "Announcement unavailable" : "No announcements found"}</h2><p>{direct ? "This announcement may be archived or no longer available to your account." : search ? "Try another search to find an update." : archived ? "No archived announcements match this view." : "Updates for your role and academic affiliation will appear here."}</p></section> : <>
                <div className={styles.summary}><p>{records.length} {records.length === 1 ? "update" : "updates"} on this page</p><span>Newest first</span></div>
                <div className={styles.layout}>
                    <section className={styles.directory} aria-labelledby="student-updates-heading">
                        <div className={styles.directoryHeading}><h2 id="student-updates-heading">{archived ? "Archived updates" : "Latest updates"}</h2><Link href="#student-announcement-reader">Skip to message</Link></div>
                        <ul className={styles.list}>{records.map(record => <li key={record.id}>
                            <button type="button" className={styles.entry} aria-pressed={record.id === selected.id} aria-controls="student-announcement-reader" onClick={() => setSelectedId(record.id)}>
                                <span className={styles.entryDate}><time dateTime={record.publishedAt}>{date(record.publishedAt)}</time><NavigationIcon name="arrow-right" size={16} /></span>
                                <span className={styles.entryTitle}>{record.title}</span>
                                <span className={styles.excerpt}>{record.message.slice(0, 100)}{record.message.length > 100 ? "…" : ""}</span>
                                <span className={styles.entryAuthor}>{record.author}</span>
                            </button>
                        </li>)}</ul>
                    </section>
                    <div className={styles.mobileSelector}><label htmlFor="student-announcement-selection">Choose an announcement</label><select id="student-announcement-selection" value={selected.id} onChange={event => setSelectedId(Number(event.target.value))}>{records.map(record => <option key={record.id} value={record.id}>{record.title}</option>)}</select></div>
                    <article id="student-announcement-reader" tabIndex={-1} className={styles.reader} aria-labelledby="student-announcement-title">
                        <div className={styles.readerLabel}><NavigationIcon name={selected.archived ? "archive" : "bell"} size={18} /><span>{selected.archived ? "Archived announcement · Read-only" : "Institutional announcement"}</span></div>
                        <h2 id="student-announcement-title">{selected.title}</h2>
                        <div className={styles.byline}><span className={styles.avatar} aria-hidden="true">{selected.author.trim().slice(0, 1).toUpperCase()}</span><div><p className={styles.author}>{selected.author}</p><p className={styles.published}>Published <time dateTime={selected.publishedAt}>{date(selected.publishedAt, true)}</time></p></div></div>
                        <p className={styles.message}>{selected.message}</p>
                        <footer className={styles.audience}><span>Audience</span><p>{selected.audience}</p></footer>
                        {actions?.[selected.id] && <div className={styles.management}>{actions[selected.id]}</div>}
                    </article>
                </div>
            </>}
        {!error && !direct && (page > 1 || hasMore) && <nav className={styles.pagination} aria-label="Announcement pages">
            {page > 1 ? <Link href={`?${archived ? "view=archived&" : ""}search=${encodeURIComponent(search)}&page=${page - 1}`}><NavigationIcon name="arrow-left" size={16} />Previous</Link> : <span />}
            <span>Page {page}</span>{hasMore ? <Link href={`?${archived ? "view=archived&" : ""}search=${encodeURIComponent(search)}&page=${page + 1}`}>Next<NavigationIcon name="arrow-right" size={16} /></Link> : <span />}
        </nav>}
    </div>;
}
