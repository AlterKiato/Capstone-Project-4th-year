"use client";
import { useDesktopTools } from "./platform-availability";
import { useEffect, useId, useRef, useState } from "react";
import { usePageRefresh } from "@/lib/hooks/use-page-refresh";
import { readResearchTrackerAction } from "@/lib/actions/research-tracker.action";
import type { TrackerDirectory } from "@/lib/services/research-tracker.service";
import MainResearchProgress from "./main-research-progress";
import ResearchProgress from "./research-progress";
import ResearchTrackerTemplates from "./research-tracker-templates";
import ReloadControl from "./reload-control";
import NavigationIcon from "./navigation-icon";
import TrackerProgressDialog from "./tracker-progress-dialog";
import { TrackerTabSkeleton } from "./dashboard-skeleton";
import styles from "./research-tracker.module.css";
import { useRouter } from "next/navigation";
import { trackerHref, type TrackerLocation } from "@/lib/utils/tracker-navigation";
import ResearchNavigationGuard from "./research-navigation-guard";
import { confirmResearchNavigation } from "@/lib/utils/research-navigation";
type TrackerSortField = NonNullable<TrackerLocation["sortBy"]>;
type TrackerQueryState = { page: number; schoolYear: string; strand: string; section: string; archived: boolean; sortBy?: TrackerSortField; sortDirection?: "asc" | "desc" };
const defaultTrackerQuery: TrackerQueryState = { page: 1, schoolYear: "", strand: "", section: "", archived: false, sortDirection: "asc" };
function isTrackerSortField(value: string | null): value is TrackerSortField {
    return value === "paper" || value === "verified" || value === "overdue" || value === "awaiting";
}
function parseTrackerQuery(search: string): TrackerQueryState {
    const params = new URLSearchParams(search);
    const requestedPage = Number(params.get("page") ?? "1");
    const schoolYear = params.get("schoolYear")?.trim() ?? "";
    const strand = params.get("strand")?.trim() ?? "";
    const section = params.get("section")?.trim() ?? "";
    const sortBy = params.get("sortBy");
    return {
        page: Number.isInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 10000 ? requestedPage : 1,
        schoolYear: schoolYear.length <= 20 ? schoolYear : "",
        strand: strand.length <= 50 ? strand : "",
        section: section.length <= 50 ? section : "",
        archived: params.get("archived") === "true",
        sortBy: isTrackerSortField(sortBy) ? sortBy : undefined,
        sortDirection: params.get("sortDirection") === "desc" ? "desc" : "asc",
    };
}
export default function ResearchTracker({ main, canConfigure: authorizedConfigure = main, initialPaperId, initialMilestoneId, initialView = "overview", initialQuery }: {
    main: boolean; canConfigure?: boolean; initialPaperId?: number; initialMilestoneId?: number; initialView?: "overview" | "queue" | "templates";
    initialQuery?: TrackerQueryState;
}) {
    const desktop = useDesktopTools();
    const canConfigure = authorizedConfigure && desktop;
    const router = useRouter();
    const id = useId();
    const [tab, setTab] = useState<"overview" | "queue" | "templates">(main ? initialView === "templates" && !canConfigure ? "overview" : initialView : "overview");
    const [query, setQuery] = useState<TrackerQueryState>(initialQuery ?? defaultTrackerQuery);
    const [data, setData] = useState<TrackerDirectory | null>(null), [error, setError] = useState("");
    const [paperId, setPaperId] = useState(initialPaperId), [version, setVersion] = useState(0), [loading, setLoading] = useState(true);
    const { page, schoolYear, strand, section, archived, sortBy, sortDirection } = query;
    const reads = useRef(0);
    const cohortRows = data?.filterOptions?.cohorts ?? [];
    const schoolYearOptions = [...new Set(cohortRows.map(row => row.schoolYear))].sort((a, b) => b.localeCompare(a));
    const strandOptions = [...new Set(cohortRows.map(row => row.strand))].sort((a, b) => a.localeCompare(b));
    const sectionOptions = [...new Set(cohortRows.map(row => row.section))].sort((a, b) => a.localeCompare(b));
    const location: TrackerLocation = { ...query, view: tab, ...(paperId ? { paper: paperId } : {}), ...(initialMilestoneId ? { milestone: initialMilestoneId } : {}) };
    function navigate(patch: TrackerLocation) { router.push(trackerHref({ ...location, ...patch }), { scroll: false }); }
    useEffect(() => {
        if (tab === "templates") return;
        let active = true;
        reads.current++;
        readResearchTrackerAction({ page, schoolYear, strand, section, archived, view: tab, sortBy, sortDirection, includeCohortOptions: canConfigure && tab === "overview" }).then(result => {
            if (!active) return; setData(result.success ? result.data : null); setError(result.success ? "" : result.message); setLoading(false);
        }).catch(() => { if (active) { setData(null); setError("Tracker could not be loaded. Reload to try again."); setLoading(false); } }).finally(() => { reads.current--; });
        return () => { active = false; };
    }, [tab, page, schoolYear, strand, section, archived, sortBy, sortDirection, canConfigure, version]);
    usePageRefresh(() => { setVersion(value => value + 1); }, tab === "overview" && !paperId,
        () => !loading && reads.current === 0, JSON.stringify(query));
    useEffect(() => {
        if (!main || !authorizedConfigure) return;
        function restoreFromHistory() {
            const params = new URLSearchParams(window.location.search);
            const requestedPaper = params.get("paper");
            const parsedPaper = requestedPaper && /^[1-9][0-9]*$/.test(requestedPaper) ? Number(requestedPaper) : undefined;
            const view = params.get("view");
            const nextTab = view === "queue" ? "queue" : view === "templates" ? "templates" : "overview";
            setQuery(parseTrackerQuery(window.location.search));
            setTab(nextTab);
            setPaperId(parsedPaper && parsedPaper <= 2147483647 ? parsedPaper : undefined);
            setLoading(nextTab !== "templates");
            setError("");
            if (nextTab !== "templates") setVersion(value => value + 1);
        }
        window.addEventListener("popstate", restoreFromHistory);
        return () => window.removeEventListener("popstate", restoreFromHistory);
    }, [main, authorizedConfigure]);
    function reload() { if (!confirmResearchNavigation()) return; setLoading(true); setData(null); setVersion(v => v + 1); }
    function updateOverviewFilter(patch: Pick<TrackerLocation, "schoolYear" | "strand" | "section" | "archived">) {
        updateOverviewQuery(patch);
    }
    function changeSort(field: TrackerSortField) {
        const nextDirection = sortBy === field && sortDirection === "asc" ? "desc" : "asc";
        updateOverviewQuery({ sortBy: field, sortDirection: nextDirection });
    }
    function updateOverviewQuery(patch: Partial<Pick<TrackerQueryState, "schoolYear" | "strand" | "section" | "archived" | "sortBy" | "sortDirection">>) {
        const nextQuery = { ...query, ...patch, page: 1 };
        if (main) {
            window.history.pushState(null, "", trackerHref({ ...location, ...patch, page: 1, paper: undefined, milestone: undefined }));
        }
        setPaperId(undefined);
        setLoading(true);
        setError("");
        setQuery(nextQuery);
        if (!main) setVersion(value => value + 1);
    }
    function sortHeader(field: TrackerSortField, label: string) {
        const direction = sortBy === field ? sortDirection ?? "asc" : undefined;
        const nextDirection = direction === "asc" ? "desc" : "asc";
        const orderLabel = field === "paper" ? (nextDirection === "asc" ? "A to Z" : "Z to A")
            : (nextDirection === "asc" ? "lowest to highest" : "highest to lowest");
        const directionClass = direction === "asc" ? styles.sortUp : styles.sortDown;
        return <th scope="col" aria-sort={direction ? direction === "asc" ? "ascending" : "descending" : "none"}>
            <div className={styles.sortHeading}><span>{label}</span><button type="button" className={styles.sortButton}
                aria-label={`Sort by ${label}, ${orderLabel}`} title={`Sort ${orderLabel.toLowerCase()}`} onClick={() => changeSort(field)}>
                <span className={styles.sortIndicators} aria-hidden="true">{direction
                    ? <span className={directionClass}><NavigationIcon name="arrow-right" size={16} /></span>
                    : <><span className={styles.sortUp}><NavigationIcon name="arrow-right" size={10} /></span><span className={styles.sortDown}><NavigationIcon name="arrow-right" size={10} /></span></>}</span>
            </button></div>
        </th>;
    }
    function changeTab(value: typeof tab) { if (value === tab) return; if (main) navigate({ view: value, page: 1, paper: undefined, milestone: undefined, archived: value === "queue" ? false : archived }); else { setTab(value); setPaperId(undefined); setLoading(true); setData(null); } }
    useEffect(() => {
        if (main && !loading && data && tab === "queue" && !data.queue.length && page > 1)
            router.replace(trackerHref({ ...query, view: "queue", page: Math.max(1, page - 1) }), { scroll: false });
    }, [main, loading, data, tab, page, query, router]);
    return <div className={styles.panel} data-tracker-main={main || undefined}>
        <ResearchNavigationGuard />
        {main && desktop && <nav className={styles.tabs} aria-label="Research Tracker views">{(["overview", "queue", ...(canConfigure ? ["templates" as const] : [])] as const).map(value => <button key={value} type="button" aria-pressed={tab === value} onClick={() => changeTab(value)}>
            {value === "overview" ? "Overview" : value === "queue" ? "Verification queue" : "Template management"}</button>)}</nav>}
        {tab === "templates" ? <ResearchTrackerTemplates /> : <>
            {canConfigure && tab === "overview" ? <div className={styles.filters} role="group" aria-label="Filter research overview">
                <label htmlFor={`${id}-year`}>Group school year<select id={`${id}-year`} name="schoolYear" value={schoolYear} disabled={!data}
                    onChange={event => updateOverviewFilter({ schoolYear: event.target.value })}><option value="">All school years</option>
                    {schoolYearOptions.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                <label htmlFor={`${id}-strand`}>Group strand<select id={`${id}-strand`} name="strand" value={strand} disabled={!data}
                    onChange={event => updateOverviewFilter({ strand: event.target.value })}><option value="">All strands</option>
                    {strandOptions.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                <label htmlFor={`${id}-section`}>Group section<select id={`${id}-section`} name="section" value={section} disabled={!data}
                    onChange={event => updateOverviewFilter({ section: event.target.value })}><option value="">All sections</option>
                    {sectionOptions.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
                <div className={styles.filterFooter}>
                    <label className={styles.checkbox}><input type="checkbox" name="archived" checked={archived} disabled={!data}
                        onChange={event => updateOverviewFilter({ archived: event.target.checked })} /> Show archived papers (read-only)</label>
                    <div className={styles.filterActions}><ReloadControl label="Reload Tracker" loading={loading} onClick={reload} /></div>
                </div>
            </div> : <form className={styles.filters} onSubmit={event => { event.preventDefault(); const form = new FormData(event.currentTarget); setPaperId(undefined); setLoading(true); setData(null);
                const next = { page: 1, schoolYear: String(form.get("schoolYear") ?? ""), strand: String(form.get("strand") ?? ""), section: String(form.get("section") ?? ""), archived: form.get("archived") === "on" };
                if (main) navigate({ ...next, paper: undefined, milestone: undefined }); else { setQuery(q => ({ ...q, ...next })); setVersion(v => v + 1); } }}>
                <label htmlFor={`${id}-year`}>Group school year<input id={`${id}-year`} name="schoolYear" maxLength={20} placeholder="All school years" defaultValue={schoolYear} /></label>
                <label htmlFor={`${id}-strand`}>Group strand<input id={`${id}-strand`} name="strand" maxLength={50} placeholder="All strands" defaultValue={strand} /></label>
                <label htmlFor={`${id}-section`}>Group section<input id={`${id}-section`} name="section" maxLength={50} placeholder="All sections" defaultValue={section} /></label>
                <div className={styles.filterFooter}>
                {main && tab === "overview" && <label className={styles.checkbox}><input type="checkbox" name="archived" defaultChecked={archived} /> Show archived papers (read-only)</label>}
                <div className={styles.filterActions}><button type="submit" disabled={loading}>Apply cohort filters</button><ReloadControl label="Reload Tracker" loading={loading} onClick={reload} /></div>
                </div>
            </form>}
            {loading && !data ? <TrackerTabSkeleton label="Loading Research Tracker…" tab={tab} main={main} />
                : <p className={loading && data ? styles.loadingStatus : undefined} role="status" aria-live="polite">{loading ? "Updating results…" : error}</p>}
            {data && <section className={`dashboard-panel ${styles.panel}`} data-tracker-main={main || undefined} aria-busy={loading || undefined} aria-label={tab === "queue" ? "Verification queue" : "Research overview"}>
                <h2>{main ? tab === "queue" ? "Verification Priorities" : "Active-group Research Progress" : "Your active-group research progress"}</h2>
                {main && <p className="form-help">{tab === "queue" ? "Manual requests and approved manuscript evidence awaiting verification. " : "Verified milestones across all active-group papers in these cohorts. "}Overdue uses Manila dates and is independent of verification.</p>}
                {main ? tab === "queue" ? <p className={styles.summary}>{data.summary.awaiting} awaiting verification · {data.summary.overdue} overdue requirements</p> : <MainResearchProgress summary={data.summary} /> : <>
                <p className={styles.summary}>{data.summary.configured ? `${data.summary.verified} / ${data.summary.configured} verified · ${Math.round(data.summary.verified / data.summary.configured * 100)}%` : "Not configured"}</p>
                <dl className={styles.stats}><div><dt>Papers</dt><dd>{data.summary.papers}</dd></div><div><dt>Overdue requirements</dt><dd>{data.summary.overdue}</dd></div>
                    <div><dt>Awaiting verification</dt><dd>{data.summary.awaiting}</dd></div><div><dt>Unconfigured papers</dt><dd>{data.summary.unconfigured}</dd></div></dl>
                </>}
                {archived && tab === "overview" && <p>Archived papers below are read-only and excluded from the active-group summary above.</p>}
                {tab === "overview" && main ? <table className={styles.supervisionTable}><caption className="sr-only">Authorized research papers</caption><thead><tr>
                    {canConfigure ? sortHeader("paper", "Paper / group") : <th scope="col">Paper / group</th>}
                    {canConfigure ? sortHeader("verified", "Verified") : <th scope="col">Verified</th>}
                    {canConfigure ? sortHeader("overdue", "Overdue") : <th scope="col">Overdue</th>}
                    {canConfigure ? sortHeader("awaiting", "Awaiting") : <th scope="col">Awaiting</th>}
                    <th scope="col">Action</th></tr></thead><tbody>{data.papers.map(paper => <tr key={paper.id}>
                    <th scope="row"><strong>{paper.title}</strong><span>{paper.groupName} · {paper.schoolYear} · {paper.strand} · {paper.section}</span></th>
                    <td data-label="Verified">{paper.configured ? `${paper.verified}/${paper.configured}` : "Not configured"}</td><td data-label="Overdue">{paper.overdue}</td><td data-label="Awaiting">{paper.awaiting}</td>
                    <td><button type="button" onClick={() => navigate({ paper: paper.id, milestone: undefined })} aria-label={`Open progress for ${paper.title}`}>Open</button></td>
                </tr>)}</tbody></table> : tab === "overview" ? <ul className={`${styles.directory} ${main ? styles.paperDirectory : ""}`}>{data.papers.map(paper => <li key={paper.id}><h3>{paper.title}</h3>
                    <p>{paper.groupName} · {paper.schoolYear} · {paper.strand} · {paper.section}</p>
                    <p>{paper.configured ? `${paper.verified} / ${paper.configured} verified` : "Not configured"} · {paper.overdue} overdue · {paper.awaiting} awaiting verification</p>
                    <button type="button" aria-label={`Open progress for ${paper.title}`} onClick={() => setPaperId(paper.id)}>{main ? <>Open progress <span aria-hidden="true">&#8594;</span></> : <>Open progress for {paper.title}</>}</button>
                </li>)}</ul> : <ul className={`${styles.directory} ${main ? styles.paperDirectory : ""}`}>{data.queue.map(row => <li key={row.id}><h3>{row.title}</h3><p>{row.paperTitle} · {row.groupName}</p>
                    <p>{row.schoolYear} · {row.strand} · {row.section} · {row.verificationType === "manual" ? "Pending manual request" : "Approved evidence awaiting verification"}</p>
                    <button type="button" aria-label={`Review ${row.title}`} onClick={() => main ? navigate({ paper: row.paperId, milestone: row.id }) : setPaperId(row.paperId)}>{main ? <>Review requirement <span aria-hidden="true">&#8594;</span></> : <>Review {row.title}</>}</button>
                </li>)}</ul>}
                {!(tab === "overview" ? data.papers.length : data.queue.length) && <p>{tab === "overview" ? "No authorized papers match these cohort filters." : "No requirements await verification in these cohorts."}</p>}
                <div className={styles.pagination} data-icon-pagination={main || undefined} role="navigation" aria-label="Tracker pages"><button type="button" aria-label="Previous page" title="Previous page" disabled={page === 1 || loading} onClick={() => { if (main) navigate({ page: page - 1, paper: undefined, milestone: undefined }); else { setPaperId(undefined); setLoading(true); setData(null); setQuery(q => ({ ...q, page: q.page - 1 })); } }}>{main ? <NavigationIcon name="arrow-left" size={18} /> : "Previous page"}</button>
                    <span aria-current="page">Page {page}</span><button type="button" aria-label="Next page" title="Next page" disabled={!data.hasMore || loading} onClick={() => { if (main) navigate({ page: page + 1, paper: undefined, milestone: undefined }); else { setPaperId(undefined); setLoading(true); setData(null); setQuery(q => ({ ...q, page: q.page + 1 })); } }}>{main ? <NavigationIcon name="arrow-right" size={18} /> : "Next page"}</button></div>
            </section>}
            {paperId && (main ? <TrackerProgressDialog key={`${paperId}:${initialMilestoneId}`} paperId={paperId} milestoneId={initialMilestoneId} returnHref={trackerHref(location)} onClose={() => navigate({ paper: undefined, milestone: undefined })} onChanged={() => { if (initialMilestoneId) navigate({ paper: undefined, milestone: undefined }); else { setLoading(true); setData(null); setVersion(value => value + 1); } }} />
                : <section aria-label="Selected paper progress"><button type="button" onClick={() => setPaperId(undefined)}>Close selected paper</button><ResearchProgress key={paperId} paperId={paperId} onChanged={reload} /></section>)}
        </>}
    </div>;
}
