"use client";
import { useEffect, useId, useState } from "react";
import { readResearchTrackerAction } from "@/lib/actions/research-tracker.action";
import type { TrackerDirectory } from "@/lib/services/research-tracker.service";
import ResearchProgress from "./research-progress";
import ResearchTrackerTemplates from "./research-tracker-templates";
import ReloadControl from "./reload-control";
import styles from "./research-tracker.module.css";
export default function ResearchTracker({ main, initialPaperId }: { main: boolean; initialPaperId?: number }) {
    const id = useId();
    const [tab, setTab] = useState<"overview" | "queue" | "templates">("overview");
    const [query, setQuery] = useState({ page: 1, schoolYear: "", strand: "", section: "", archived: false });
    const [data, setData] = useState<TrackerDirectory | null>(null), [error, setError] = useState("");
    const [paperId, setPaperId] = useState(initialPaperId), [version, setVersion] = useState(0), [loading, setLoading] = useState(true);
    const { page, schoolYear, strand, section, archived } = query;
    useEffect(() => {
        if (tab === "templates") return;
        let active = true;
        readResearchTrackerAction({ page, schoolYear, strand, section, archived, view: tab }).then(result => {
            if (!active) return; setData(result.success ? result.data : null); setError(result.success ? "" : result.message); setLoading(false);
        }).catch(() => { if (active) { setError("Tracker could not be loaded. Reload to try again."); setLoading(false); } });
        return () => { active = false; };
    }, [tab, page, schoolYear, strand, section, archived, version]);
    function reload() { setLoading(true); setData(null); setVersion(v => v + 1); }
    function changeTab(value: typeof tab) { if (value === tab) return; setTab(value); setPaperId(undefined); setLoading(true); setData(null); }
    return <div className={styles.panel}>
        {main && <nav className={styles.tabs} aria-label="Research Tracker views">{(["overview", "queue", "templates"] as const).map(value => <button key={value} type="button" aria-pressed={tab === value} onClick={() => changeTab(value)}>
            {value === "overview" ? "Overview" : value === "queue" ? "Verification queue" : "Template management"}</button>)}</nav>}
        {tab === "templates" ? <ResearchTrackerTemplates /> : <>
            <form className={styles.filters} onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); setPaperId(undefined); setLoading(true); setData(null);
                setQuery({ page: 1, schoolYear: String(form.get("schoolYear") ?? ""), strand: String(form.get("strand") ?? ""), section: String(form.get("section") ?? ""), archived: form.get("archived") === "on" }); setVersion(v => v + 1); }}>
                <label htmlFor={`${id}-year`}>Group school year<input id={`${id}-year`} name="schoolYear" maxLength={20} placeholder="All school years" defaultValue={schoolYear} /></label>
                <label htmlFor={`${id}-strand`}>Group strand<input id={`${id}-strand`} name="strand" maxLength={50} placeholder="All strands" defaultValue={strand} /></label>
                <label htmlFor={`${id}-section`}>Group section<input id={`${id}-section`} name="section" maxLength={50} placeholder="All sections" defaultValue={section} /></label>
                {main && tab === "overview" && <label><input type="checkbox" name="archived" defaultChecked={archived} /> Show archived papers (read-only)</label>}
                <button type="submit" disabled={loading}>Apply cohort filters</button><ReloadControl label="Reload Tracker" loading={loading} onClick={reload} />
            </form>
            <p role="status" aria-live="polite">{loading ? "Loading Research Tracker…" : error}</p>
            {data && <section className={`dashboard-panel ${styles.panel}`} aria-label={tab === "queue" ? "Verification queue" : "Research overview"}>
                <h2>{main ? "Active-group research progress" : "Your active-group research progress"}</h2>
                <p className={styles.summary}>{data.summary.configured ? `${data.summary.verified} / ${data.summary.configured} verified · ${Math.round(data.summary.verified / data.summary.configured * 100)}%` : "Not configured"}</p>
                <dl className={styles.stats}><div><dt>Papers</dt><dd>{data.summary.papers}</dd></div><div><dt>Overdue requirements</dt><dd>{data.summary.overdue}</dd></div>
                    <div><dt>Awaiting verification</dt><dd>{data.summary.awaiting}</dd></div><div><dt>Unconfigured papers</dt><dd>{data.summary.unconfigured}</dd></div></dl>
                {archived && tab === "overview" && <p>Archived papers below are read-only and excluded from the active-group summary above.</p>}
                {tab === "overview" ? <ul className={styles.directory}>{data.papers.map(paper => <li key={paper.id}><h3>{paper.title}</h3>
                    <p>{paper.groupName} · {paper.schoolYear} · {paper.strand} · {paper.section}</p>
                    <p>{paper.configured ? `${paper.verified} / ${paper.configured} verified` : "Not configured"} · {paper.overdue} overdue · {paper.awaiting} awaiting verification</p>
                    <button type="button" onClick={() => setPaperId(paper.id)}>Open progress for {paper.title}</button>
                </li>)}</ul> : <ul className={styles.directory}>{data.queue.map(row => <li key={row.id}><h3>{row.title}</h3><p>{row.paperTitle} · {row.groupName}</p>
                    <p>{row.schoolYear} · {row.strand} · {row.section} · {row.verificationType === "manual" ? "Pending manual request" : "Approved evidence awaiting verification"}</p>
                    <button type="button" onClick={() => setPaperId(row.paperId)}>Review {row.title}</button>
                </li>)}</ul>}
                {!(tab === "overview" ? data.papers.length : data.queue.length) && <p>{tab === "overview" ? "No authorized papers match these cohort filters." : "No requirements await verification in these cohorts."}</p>}
                <div className={styles.pagination}><button type="button" disabled={page === 1 || loading} onClick={() => { setPaperId(undefined); setLoading(true); setData(null); setQuery(q => ({ ...q, page: q.page - 1 })); }}>Previous page</button>
                    <span>Page {page}</span><button type="button" disabled={!data.hasMore || loading} onClick={() => { setPaperId(undefined); setLoading(true); setData(null); setQuery(q => ({ ...q, page: q.page + 1 })); }}>Next page</button></div>
            </section>}
            {paperId && <section aria-label="Selected paper progress"><button type="button" onClick={() => setPaperId(undefined)}>Close selected paper</button><ResearchProgress key={paperId} paperId={paperId} onChanged={reload} /></section>}
        </>}
    </div>;
}
