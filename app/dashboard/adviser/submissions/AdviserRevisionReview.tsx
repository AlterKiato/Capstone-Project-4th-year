"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { readRevisionsAction } from "@/lib/actions/revision.action";
import type { RevisionChecklist } from "@/lib/revisions";
import { adviserRevisionRows, filterAdviserRevisions, type AdviserRevisionScope } from "@/lib/adviser-revision-view";
import ReloadControl from "@/components/dashboard/reload-control";
import styles from "./review-workspace.module.css";

const timestamp = (value: string) => new Date(value).toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });
export default function AdviserRevisionReview({ paperId, submissionId, version, versions }: {
    paperId: number; submissionId: number; version: string; versions: { id: number; version: string }[];
}) {
    const [data, setData] = useState<RevisionChecklist | null>(null);
    const [loading, setLoading] = useState(true), [message, setMessage] = useState("");
    const [reload, setReload] = useState(0), [scope, setScope] = useState<AdviserRevisionScope>("submitted");
    const [query, setQuery] = useState(""), [filter, setFilter] = useState<"all" | "answered" | "unanswered">("all");
    const initialScope = useRef(true);
    useEffect(() => {
        let active = true;
        readRevisionsAction({ paperId }).then(result => {
            if (!active) return;
            if (result.success && result.data?.canManage) {
                const next = result.data;
                setData(next); setMessage("");
                if (initialScope.current) {
                    setScope(adviserRevisionRows(next, submissionId, "submitted").length ? "submitted"
                        : adviserRevisionRows(next, submissionId, "current").length ? "current" : "submitted");
                    initialScope.current = false;
                }
            } else { setData(null); setMessage(result.message || "Current Main Adviser authority is required."); }
            setLoading(false);
        }).catch(() => { if (active) { setData(null); setMessage("Revision responses could not be loaded. Check again to retry."); setLoading(false); } });
        return () => { active = false; };
    }, [paperId, submissionId, reload]);
    const rows = data ? adviserRevisionRows(data, submissionId, scope) : [];
    const visible = filterAdviserRevisions(rows, query, filter);
    const answered = rows.filter(row => row.item.officialResponse?.actionTaken.trim()).length;
    const frozenVersion = (id: number) => versions.find(entry => entry.id === id)?.version ?? `submission #${id}`;
    return <section className={styles.revisionReview} aria-labelledby="adviser-revisions-heading" aria-busy={loading}>
        <div className={styles.revisionHeading}><h3 id="adviser-revisions-heading">Revision review · {version}</h3>
            <ReloadControl label="Check latest revision responses" loading={loading} onClick={() => { setLoading(true); setData(null); setReload(value => value + 1); }} /></div>
        <p className="form-help">Responses are read-only. Answered means text was saved, not approved. Record approval or further revisions with the official decision in Review; milestone verification remains in Research Tracker.</p>
        <div className={styles.revisionFilters}>
            <label>Response context<select name="revisionContext" value={scope} onChange={event => setScope(event.target.value as AdviserRevisionScope)}>
                <option value="submitted">Submitted with {version}</option><option value="current">Corrections issued for {version}</option><option value="history">All correction history</option>
            </select></label>
            <label>Search corrections and responses<input type="search" name="revisionSearch" autoComplete="off" value={query} onChange={event => setQuery(event.target.value)} /></label>
            <label>Official response<select name="revisionResponseFilter" value={filter} onChange={event => setFilter(event.target.value as typeof filter)}>
                <option value="all">All responses</option><option value="answered">Answered</option><option value="unanswered">No saved answer</option>
            </select></label>
        </div>
        <p role="status">{loading ? "Loading revision responses…" : message || `${visible.length} of ${rows.length} corrections · ${answered} official answers saved`}</p>
        {!loading && !data && <p role="alert">Revision review is unavailable. Check your current authority and try again.</p>}
        {!loading && data && !visible.length && <p>{rows.length ? "No corrections match these filters." : scope === "submitted"
            ? `No revision responses were submitted with ${version}. Earlier responses are available in correction history.`
            : scope === "current" ? `No structured corrections were issued for ${version}.` : "No official correction history for this project."}</p>}
        <ol className={styles.revisionRows}>{visible.map(({ cycle, item }) => {
            const response = item.officialResponse;
            return <li key={`${scope}-${item.id}`}><details>
                <summary><strong>{cycle.version} · Correction {item.position + 1}</strong><span>{item.correction}</span>
                    <small>{response?.actionTaken.trim() ? response.frozenBySubmissionId ? "Answered · Submitted / Frozen" : "Answered · Saved, awaiting submission"
                        : item.responses.length ? "No official answer · Historical individual responses" : "Unanswered"}</small></summary>
                <div className={styles.revisionResponse}>
                    {item.reference && <p className="form-help">Page or section: {item.reference}</p>}
                    <p className="form-help">Issued {timestamp(cycle.createdAt)} (Asia/Manila) · <Link href={`/dashboard/adviser/submissions/${cycle.submissionId}`}>View {cycle.version} and recorded reviewer</Link></p>
                    <h4>Official group response</h4><p className={styles.revisionText}>{response?.actionTaken || "No official group response saved. Historical individual text is not an official group answer."}</p>
                    {response && <p className="form-help">Created by {response.creatorName} · {timestamp(response.createdAt)}; last edited by {response.editorName} · {timestamp(response.updatedAt)} (Asia/Manila) · Response revision {response.revision}
                        {response.frozenBySubmissionId ? ` · Frozen with ${frozenVersion(response.frozenBySubmissionId)}` : " · Not yet submitted with another manuscript"}</p>}
                    {item.responses.length > 0 && <details><summary>Historical individual responses ({item.responses.length})</summary>
                        {item.responses.map(legacy => <article key={legacy.studentId}><p className="form-help">{legacy.studentName} · Read-only · Updated {timestamp(legacy.updatedAt)} (Asia/Manila)
                            {legacy.frozenBySubmissionId ? ` · Frozen with ${frozenVersion(legacy.frozenBySubmissionId)}` : " · Historical, not submitted"}</p><p className={styles.revisionText}>{legacy.actionTaken || "No action recorded."}</p></article>)}
                    </details>}
                </div>
            </details></li>;
        })}</ol>
    </section>;
}
