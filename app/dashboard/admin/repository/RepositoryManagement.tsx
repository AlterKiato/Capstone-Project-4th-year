"use client";
import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { publishRepositoryPaperAction, updateRepositoryPublicationAction } from "@/lib/actions/repository.action";
import type { getRepositoryManagementData } from "@/lib/services/repository.service";
import AdminMutationDialog from "@/components/dashboard/admin-mutation-dialog";
import styles from "@/components/dashboard/admin-management.module.css";
import workspace from "./publication-workspace.module.css";
import NavigationIcon from "@/components/dashboard/navigation-icon";

type Data = NonNullable<Awaited<ReturnType<typeof getRepositoryManagementData>>>;
type Selection = { kind: "publish" | "unpublish" | "republish"; id: number; paperId: number; groupName: string; title: string };
type Inspection = { view: "ready" | "entries"; id: number };
const date = (value: Date | string) => new Date(value).toLocaleDateString("en-PH", { timeZone: "Asia/Manila", year: "numeric", month: "short", day: "numeric" });

export default function RepositoryManagement({ eligiblePapers, repositoryEntries, awaitingClearance = [] }: Data) {
    const router = useRouter();
    const directoryHeading = useRef<HTMLHeadingElement>(null);
    const [refreshing, startRefresh] = useTransition();
    const [view, setView] = useState<"ready" | "entries">("ready");
    const [readySearch, setReadySearch] = useState("");
    const [visibility, setVisibility] = useState("");
    const [selected, setSelected] = useState<Selection | null>(null);
    const [inspected, setInspected] = useState<Inspection | null>(null);
    const [notice, setNotice] = useState("");
    const [verify, setVerify] = useState(false);
    const published = repositoryEntries.filter(entry => entry.isPublished).length;
    const entries = repositoryEntries.filter(entry => !visibility || entry.isPublished === (visibility === "published"));
    const normalizedReadySearch = readySearch.trim().toLocaleLowerCase();
    const readyPapers = useMemo(() => normalizedReadySearch
        ? eligiblePapers.filter(paper => [paper.title, paper.groupName].some(value => value.toLocaleLowerCase().includes(normalizedReadySearch)))
        : eligiblePapers, [eligiblePapers, normalizedReadySearch]);
    // Resolve inspection from current, visible props; never retain a stale record snapshot.
    const readyPaper = inspected?.view === view && view === "ready" ? readyPapers.find(paper => paper.paperId === inspected.id) : undefined;
    const entry = inspected?.view === view && view === "entries" ? entries.find(item => item.id === inspected.id) : undefined;
    const detail = readyPaper ? { title: readyPaper.title, groupName: readyPaper.groupName, date: readyPaper.createdAt, dateLabel: "Created", status: "Finally approved · Eligible for publication", paperId: readyPaper.paperId, blocked: false, kind: "publish" as const, id: readyPaper.paperId }
        : entry ? { title: entry.title, groupName: entry.groupName, date: entry.publishedAt, dateLabel: "Published", status: entry.isPublished ? "Published" : "Hidden", paperId: entry.paperId, blocked: !entry.isPublished && !entry.canRepublish, kind: entry.isPublished ? "unpublish" as const : "republish" as const, id: entry.id } : null;
    const detailAction = detail?.kind === "unpublish" ? "Unpublish" : detail?.kind === "republish" ? "Republish" : "Publish";
    const label = selected?.kind === "unpublish" ? "Unpublish" : selected?.kind === "republish" ? "Republish" : "Publish";
    function updateReadySearch(next: string) {
        setReadySearch(next);
        if (inspected?.view === "ready") {
            const query = next.trim().toLocaleLowerCase();
            const remainsVisible = !query || eligiblePapers.some(paper => paper.paperId === inspected.id
                && [paper.title, paper.groupName].some(value => value.toLocaleLowerCase().includes(query)));
            if (!remainsVisible) setInspected(null);
        }
    }
    function clearanceFormLink(paperId: number, title: string) {
        return <Link href={`/research-clearance/${paperId}`} target="_blank" rel="noopener" className={workspace.formLink}>
            <NavigationIcon name="document" size={16} />
            <span>View / print Research Clearance Form</span>
            <span className="sr-only">for {title} (opens a new tab)</span>
        </Link>;
    }
    return <>
        <dl className={`${styles.metrics} dashboard-metrics ${workspace.summary}`} aria-label="Repository management summary">{[
            ["Awaiting Final Clearance", awaitingClearance.length, "awaiting"],
            ["Ready to Publish", eligiblePapers.length, "ready"],
            ["Published", published, "published"],
            ["Hidden", repositoryEntries.length - published, "hidden"],
        ].map(([title, count, state]) => <div className="dashboard-panel" data-state={state} key={title}><dt>{title}</dt><dd>{count}</dd></div>)}</dl>
        <p role="status" className={notice || refreshing ? "research-notice" : undefined}>{refreshing ? "Updating repository management…" : notice}</p>
        {verify && <p role="alert" className="form-message">Changes are paused until you refresh and verify repository visibility. <button onClick={() => window.location.reload()}>Refresh and verify</button></p>}
        {awaitingClearance.length > 0 && <details className={workspace.academicReadiness}><summary>Awaiting Final Research Clearance <span className={workspace.readinessCount}>{awaitingClearance.length}</span></summary>
            <ul>{awaitingClearance.map(paper => <li key={paper.paperId}>
                <div>
                    <strong>{paper.title}</strong>
                    <p>{paper.groupName} · {paper.version}</p>
                    <div className={workspace.academicStatuses} aria-label={`Academic status for ${paper.title}`}>
                        <span className={workspace.academicStatus} data-state="approved">Manuscript approved</span>
                        <span className={workspace.academicStatus} data-state={paper.renewal ? "renewal" : "awaiting"}>{paper.renewal ? "Clearance renewal required" : "Final Research Clearance pending"}</span>
                    </div>
                    {clearanceFormLink(paper.paperId, paper.title)}
                </div>
            </li>)}</ul>
        </details>}
        <div role="group" aria-label="Repository views" className={styles.views}>
            <button aria-pressed={view === "ready"} aria-controls="repository-directory" onClick={() => { setView("ready"); setInspected(null); }}>Ready to Publish</button>
            <button aria-pressed={view === "entries"} aria-controls="repository-directory" onClick={() => { setView("entries"); setInspected(null); }}>Repository Entries</button>
        </div>
        <div className={workspace.container}>
        <div className={workspace.workspace}>
        <section id="repository-directory" className={`dashboard-panel ${styles.directory}`} aria-labelledby="repository-directory-heading" aria-busy={refreshing}>
            <h2 ref={directoryHeading} tabIndex={-1} id="repository-directory-heading">{view === "ready" ? "Ready to Publish" : "Repository Entries"}</h2>
            {view === "ready" ? <>
                <div className={workspace.search}>
                    <label htmlFor="ready-research-search">Search ready-to-publish research
                        <input id="ready-research-search" type="search" value={readySearch} onChange={event => updateReadySearch(event.target.value)} placeholder="Title or research group…" autoComplete="off" />
                    </label>
                    {readySearch && <button type="button" className={workspace.clearSearch} onClick={() => updateReadySearch("")}>Clear search</button>}
                </div>
                {!eligiblePapers.length ? <p className={styles.empty}>No eligible research is ready to publish.</p>
                    : !readyPapers.length ? <p className={styles.empty}>No ready-to-publish research matches “{readySearch.trim()}”.</p>
                    : <ul className={styles.list}>{readyPapers.map(paper => <li key={paper.paperId} className={`${styles.row} ${readyPaper?.paperId === paper.paperId ? workspace.selected : ""}`}>
                <div className={styles.identity}>
                    <h3>{paper.title}</h3>
                    <p className={styles.metadata}>{paper.groupName}{paper.createdAt && <> · Created <time dateTime={new Date(paper.createdAt).toISOString()}>{date(paper.createdAt)}</time></>}</p>
                    <div className={workspace.academicStatuses} aria-label={`Academic status for ${paper.title}`}>
                        <span className={workspace.academicStatus} data-state="approved">Manuscript approved</span>
                        <span className={workspace.academicStatus} data-state="valid">Final Research Clearance valid</span>
                    </div>
                </div>
                <div className={styles.actions}>
                    <button className={workspace.inspect} aria-label={`Inspect ${paper.title}`} title={`Inspect ${paper.title}`} aria-pressed={readyPaper?.paperId === paper.paperId} aria-controls="publication-details" onClick={() => setInspected({ view: "ready", id: paper.paperId })}><NavigationIcon name="eye" size={18} /></button>
                    <button className={workspace.publish} disabled={refreshing || verify} aria-label={`Publish ${paper.title}`} onClick={() => setSelected({ kind: "publish", id: paper.paperId, paperId: paper.paperId, groupName: paper.groupName, title: paper.title })}>Publish</button>
                </div>
            </li>)}</ul>}
            </> : <>
                <label className={styles.visibility}>Repository visibility<select aria-label="Repository visibility" value={visibility} onChange={event => { setVisibility(event.target.value); setInspected(null); }}><option value="">All Entries</option><option value="published">Published</option><option value="hidden">Hidden</option></select></label>
                {!repositoryEntries.length ? <p className={styles.empty}>No repository entries have been created.</p> : !entries.length ? <p className={styles.empty}>No {visibility === "published" ? "Published" : "Hidden"} entries.</p> : <ul className={styles.list}>{entries.map(entry => <li key={entry.id} className={`${styles.row} ${inspected?.view === "entries" && inspected.id === entry.id ? workspace.selected : ""}`}>
                    <div className={styles.identity}><h3>{entry.title}</h3><p className={styles.metadata}>{entry.groupName}</p>{entry.publishedAt && <p className={styles.metadata}>Published: <time dateTime={new Date(entry.publishedAt).toISOString()}>{date(entry.publishedAt)}</time></p>}</div>
                    <div className={styles.actions}><span className={workspace.publicationStatus} data-state={entry.isPublished ? "published" : "hidden"}>{entry.isPublished ? "Published" : "Hidden"}</span>
                        {!entry.isPublished && !entry.canRepublish && <p className={workspace.blocker}>Republishing unavailable. Check that the research group is active and Final Research Clearance is current.</p>}
                        <button className={workspace.inspect} aria-label={`Inspect ${entry.title}`} title={`Inspect ${entry.title}`} aria-pressed={inspected?.view === "entries" && inspected.id === entry.id} aria-controls="publication-details" onClick={() => setInspected({ view: "entries", id: entry.id })}><NavigationIcon name="eye" size={18} /></button>
                        <button className={workspace.publish} disabled={refreshing || verify || (!entry.isPublished && !entry.canRepublish)} aria-label={`${entry.isPublished ? "Unpublish" : "Republish"} ${entry.title}`} onClick={() => setSelected({ kind: entry.isPublished ? "unpublish" : "republish", id: entry.id, paperId: entry.paperId, groupName: entry.groupName, title: entry.title })}>{entry.isPublished ? "Unpublish" : "Republish"}</button></div>
                </li>)}</ul>}
            </>}
        </section>
        <section id="publication-details" className={`dashboard-panel ${workspace.details}`} aria-labelledby="publication-details-heading" aria-busy={refreshing}>
            <h2 id="publication-details-heading">Publication details</h2>
            {detail ? <>
                <h3>{detail.title}</h3>
                <dl className={workspace.metadata}>
                    <div><dt>Research group</dt><dd>{detail.groupName}</dd></div>
                    {detail.kind === "publish" ? <>
                        <div><dt>Manuscript approval</dt><dd><span className={workspace.academicStatus} data-state="approved">Approved</span></dd></div>
                        <div><dt>Final Research Clearance</dt><dd className={workspace.clearanceValue}>
                            <span className={workspace.academicStatus} data-state="valid">Valid</span>
                            {clearanceFormLink(detail.paperId, detail.title)}
                        </dd></div>
                        <div><dt>Repository readiness</dt><dd>Ready to publish</dd></div>
                        <div><dt>Publication status</dt><dd>Not yet published</dd></div>
                    </> : <>
                        <div><dt>Publication status</dt><dd><span className={workspace.publicationStatus} data-state={entry?.isPublished ? "published" : "hidden"}>{entry?.isPublished ? "Published" : "Hidden"}</span></dd></div>
                        <div><dt>Final Research Clearance form</dt><dd>{clearanceFormLink(detail.paperId, detail.title)}</dd></div>
                        {!entry?.isPublished && !entry?.canRepublish && <div><dt>Republishing</dt><dd>Unavailable</dd></div>}
                    </>}
                    {detail.date && <div><dt>{detail.dateLabel}</dt><dd><time dateTime={new Date(detail.date).toISOString()}>{date(detail.date)}</time></dd></div>}
                </dl>
                <p className={styles.metadata}>{detail.kind === "unpublish" ? "Unpublishing hides this entry. Previously issued document links may remain usable until they expire." : "Publication rechecks the valid Final Research Clearance and exact approved private PDF."}</p>
                {detail.blocked && <p className="form-help">Republishing requires an active research group and current Final Research Clearance. The private PDF is checked again when you confirm.</p>}
                <button disabled={refreshing || verify || detail.blocked} aria-label={`${detailAction} ${detail.title}`} onClick={() => setSelected({ kind: detail.kind, id: detail.id, paperId: detail.paperId, groupName: detail.groupName, title: detail.title })}>{detailAction}</button>
            </> : <p>{inspected ? "The selected research is no longer available in this view. Select another paper to inspect." : "Select Inspect beside a paper to view its publication details."}</p>}
        </section>
        </div>
        </div>
        {selected && <AdminMutationDialog title={`${label} ${selected.title}${selected.kind === "publish" ? " to the repository" : ""}?`} label={label}
            explanation={selected.kind === "unpublish"
                ? `Research paper #${selected.paperId} · ${selected.groupName}. This entry will be hidden from the repository. Previously issued document links may remain usable until they expire.`
                : `Research paper #${selected.paperId} · ${selected.groupName}. This manuscript will be visible in the repository if it still meets the Final Research Clearance and exact private PDF requirements.`}
            action={async () => {
                const data = new FormData();
                if (selected.kind === "publish") { data.set("paperId", String(selected.id)); return publishRepositoryPaperAction({ success: false, message: "" }, data); }
                data.set("repositoryId", String(selected.id)); data.set("publish", String(selected.kind === "republish"));
                return updateRepositoryPublicationAction({ success: false, message: "" }, data);
            }} onClose={() => setSelected(null)} onUncertain={() => setVerify(true)} onComplete={message => {
                setSelected(null); setInspected(null); setNotice(message); startRefresh(() => router.refresh());
                // The detail action disappears when selection clears. Restore focus after dialog cleanup.
                requestAnimationFrame(() => directoryHeading.current?.focus());
            }} />}
    </>;
}
