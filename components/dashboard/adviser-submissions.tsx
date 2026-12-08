"use client";

import Link from "next/link";
import { useDesktopTools } from "./platform-availability";
import { useMemo, useState } from "react";
import { filterAdviserProjects, groupAdviserSubmissions, matchesSubmissionFilter, submissionDetailsHref, type SubmissionDirectoryItem, type SubmissionFilter } from "@/lib/utils/adviser-submissions";
import SubmissionStatus from "./submission-status";
import styles from "./adviser-submissions.module.css";
import NavigationIcon from "./navigation-icon";

export function SubmissionDate({ value }: { value: string }) {
    return <time dateTime={value}>{new Date(value).toLocaleString("en-PH", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" })}</time>;
}

function VersionRow({ item }: { item: SubmissionDirectoryItem }) {
    const desktop = useDesktopTools();
    return <div className={styles.versionRow}><div className={styles.versionMeta}><strong>{item.version}</strong><SubmissionStatus status={item.status} /><span className="form-help"><SubmissionDate value={item.submittedAt} /></span></div>
        <Link className={`${styles.link} context-row`} href={submissionDetailsHref(item.id)} aria-label={`${desktop ? "View Details" : "AI Assistant"}: ${item.researchTitle}, ${item.version}`} title={`View details for ${item.researchTitle}, ${item.version}`}><NavigationIcon name="eye" size={18} />{!desktop && "AI Assistant"}</Link></div>;
}

export default function AdviserSubmissions({ submissions }: { submissions: SubmissionDirectoryItem[] }) {
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState<SubmissionFilter>("all");
    const [expanded, setExpanded] = useState<number | null>(null);
    const { projects, counts } = useMemo(() => groupAdviserSubmissions(submissions), [submissions]);
    const visible = filterAdviserProjects(projects, search, filter);
    return <>
        <dl className={`${styles.metrics} dashboard-metrics`} aria-label="Submission versions">
            {[["Submitted", counts.submitted], ["Under Review", counts.underReview], ["Reviewed", counts.reviewed]].map(([label, count]) => <div className="dashboard-panel" key={label} data-priority={(label === "Submitted" || label === "Under Review") && typeof count === "number" && count > 0 ? "pending" : undefined}><dt>{label}</dt><dd>{count}</dd></div>)}
        </dl>
        <section className={`dashboard-panel ${styles.directory}`} aria-labelledby="directory-heading">
            <h2 id="directory-heading">Research projects</h2>
            <p className="form-help">Projects needing review first, then newest submission. Counts above include all submission versions.</p>
            <div className={styles.toolbar}><div className={styles.search}><label htmlFor="submission-search">Search submissions</label>
                <input id="submission-search" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Research, group or student" /></div>
                <div><label htmlFor="submission-filter">Status filter</label><select id="submission-filter" value={filter} onChange={event => setFilter(event.target.value as SubmissionFilter)}>
                    <option value="all">All Submissions</option><option value="pending">Needs Review</option><option value="reviewed">Reviewed</option>
                </select></div>
                {(search || filter !== "all") && <button className={styles.clear} onClick={() => { setSearch(""); setFilter("all"); }}>Clear filters</button>}
            </div>
            <p className="form-help" role="status">{visible.length} {visible.length === 1 ? "project" : "projects"}</p>
            {!visible.length ? <p className={styles.empty}>{!projects.length ? "No research submissions from your groups yet. Submitted versions will appear when a Student uploads a document." : search.trim() ? "No projects match your search and filters." : filter === "pending" ? "No submissions currently require review." : "No reviewed submissions yet."}</p> :
                <ul className={styles.projects}>{visible.map(project => {
                    const open = expanded === project.paperId;
                    const matchingHistory = filter === "all" ? [] : project.history.filter(item => matchesSubmissionFilter(item.status, filter));
                    return <li key={project.paperId} className={styles.project}>
                        <div className={styles.projectHeader}><div><h3>{project.latest.researchTitle}</h3><p className="form-help">{project.latest.groupName}</p></div><span className="form-help">Latest submission</span></div>
                        <VersionRow item={project.latest} />
                        {matchingHistory.length > 0 && !open && <div className={styles.matching}><h4>{filter === "pending" ? "Earlier versions needing review" : "Earlier reviewed versions"}</h4>{matchingHistory.map(item => <VersionRow key={item.id} item={item} />)}</div>}
                        {project.history.length > 0 ? <div className={styles.history} data-open={open || undefined}>
                            <h4 className={styles.historyTitle}>
                                <button type="button" id={`history-toggle-${project.paperId}`} className={styles.historyToggle} aria-expanded={open} aria-controls={`submission-history-${project.paperId}`} aria-label={`Version history (${project.history.length}) for ${project.latest.researchTitle}`} onClick={() => setExpanded(open ? null : project.paperId)}>
                                    <NavigationIcon name="history" size={18} /><span className={styles.historyLabel}>Version history</span><span className={styles.historyCount}>{project.history.length} earlier</span><NavigationIcon name={open ? "chevron-up" : "chevron-down"} size={18} />
                                </button>
                            </h4>
                            <div id={`submission-history-${project.paperId}`} className={styles.historyPanel} role="region" aria-labelledby={`history-toggle-${project.paperId}`} hidden={!open}>
                                <h5 className={styles.historyHeading}>Earlier submissions</h5>
                                <ul className={styles.historyList}>{project.history.map(item => <li key={item.id}>{filter !== "all" && matchesSubmissionFilter(item.status, filter) && <p className={styles.matchLabel}>Matches {filter === "pending" ? "Needs Review" : "Reviewed"}</p>}<VersionRow item={item} /></li>)}</ul>
                            </div>
                        </div> : <p className="form-help">No earlier versions.</p>}
                    </li>;
                })}</ul>}
        </section>
    </>;
}
