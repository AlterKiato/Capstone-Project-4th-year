"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { readRevisionsAction } from "@/lib/actions/revision.action";
import type { RevisionChecklist } from "@/lib/revisions";
import { adviserRevisionRows, filterAdviserRevisions, type AdviserRevisionScope } from "@/lib/adviser-revision-view";
import ReloadControl from "@/components/dashboard/reload-control";
import styles from "./review-workspace.module.css";

const timestamp = (value: string) => new Date(value).toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });
export default function AdviserRevisionReview({ paperId, submissionId, version, versions, embedded = false }: { embedded?: boolean;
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
            } else { setData(null); setMessage(result.message || "Current Adviser authority is required."); }
            setLoading(false);
        }).catch(() => { if (active) { setData(null); setMessage("Revision responses could not be loaded. Check again to retry."); setLoading(false); } });
        return () => { active = false; };
    }, [paperId, submissionId, reload]);
    const rows = data ? adviserRevisionRows(data, submissionId, scope) : [];
    const visible = filterAdviserRevisions(rows, query, filter);
    const answered = rows.filter(row => row.item.officialResponse?.actionTaken.trim()).length;
    const frozenVersion = (id: number) => versions.find(entry => entry.id === id)?.version ?? `submission #${id}`;
    return <section className={styles.revisionReview} aria-labelledby={embedded ? undefined : "adviser-revisions-heading"} aria-label={embedded ? `Revision responses for ${version}` : undefined} aria-busy={loading}>
        <div className={styles.revisionHeading}>{!embedded && <h3 id="adviser-revisions-heading">Revision review · {version}</h3>}
            <ReloadControl label="Check latest revision responses" loading={loading} onClick={() => { setLoading(true); setData(null); setReload(value => value + 1); }} /></div>
        <p className="form-help">Read-only &middot; Answered does not mean approved.</p>
        <div className={styles.revisionFilters}>
            <label>Response context<select name="revisionContext" value={scope} onChange={event => setScope(event.target.value as AdviserRevisionScope)}>
                <option value="submitted">Submitted with {version}</option><option value="current">Corrections issued for {version}</option><option value="history">All correction history</option>
            </select></label>
            <label>Search<input type="search" name="revisionSearch" placeholder="Corrections or responses" autoComplete="off" value={query} onChange={event => setQuery(event.target.value)} /></label>
            <label>Response<select name="revisionResponseFilter" value={filter} onChange={event => setFilter(event.target.value as typeof filter)}>
                <option value="all">All responses</option><option value="answered">Answered</option><option value="unanswered">No saved answer</option>
            </select></label>
        </div>
        <p role="status">{loading ? "Loading revision responses…" : message || `${visible.length} of ${rows.length} corrections · ${answered} official answers saved`}</p>
        {!loading && !data && <p role="alert">Revision review is unavailable. Check your current authority and try again.</p>}
        {!loading && data && !visible.length && <p>{rows.length ? "No corrections match these filters." : scope === "submitted"
            ? `No revision responses were submitted with ${version}.`
            : scope === "current" ? `No structured corrections were issued for ${version}.` : "No official correction history for this project."}</p>}
        <ol className={styles.revisionRows}>{visible.map(({ cycle, item }) => {
            const response = item.officialResponse;
            const hasOfficialResponse = Boolean(response?.actionTaken.trim());
            const statusLabel = hasOfficialResponse
                ? response?.frozenBySubmissionId ? "Answered · Submitted / Frozen" : "Answered · Saved, awaiting submission"
                : item.responses.length ? "No official answer · Historical individual responses" : "Unanswered";
            const statusClass = hasOfficialResponse
                ? response?.frozenBySubmissionId ? styles.revisionStatusFrozen : styles.revisionStatusPending
                : styles.revisionStatusUnanswered;
            return <li key={`${scope}-${item.id}`}><details className={styles.revisionEntry}>
                <summary className={styles.revisionSummary}>
                    <span className={styles.revisionSummaryHeader}>
                        <strong className={styles.revisionId}>{cycle.version} · Correction {item.position + 1}</strong>
                        <span className={`${styles.revisionStatusBadge} ${statusClass}`}>{statusLabel}</span>
                    </span>
                    <span className={styles.revisionInstruction}>{item.correction}</span>
                </summary>
                <div className={styles.revisionResponse}>
                    {item.reference && <p className={styles.revisionReference}><span className={styles.revisionMetaLabel}>Page or section:</span> {item.reference}</p>}
                    <div className={`${styles.officialResponseBox} ${hasOfficialResponse ? styles.officialResponseAnswered : styles.officialResponseEmpty}`}>
                        <h4>Official group response</h4>
                        <p className={styles.revisionText}>{response?.actionTaken || "No official group response saved. Historical individual text is not an official group answer."}</p>
                    </div>
                    {response && <p className={styles.revisionFrozenContext}>
                        {response.frozenBySubmissionId ? `Frozen with ${frozenVersion(response.frozenBySubmissionId)}` : "Not yet submitted with another manuscript"}
                    </p>}
                    <details className={styles.recordDetails}>
                        <summary className={styles.recordDetailsSummary}>
                            <span>Record details</span>
                            {item.responses.length > 0 && <span className={styles.recordDetailsCount}>Historical individual responses ({item.responses.length})</span>}
                        </summary>
                        <div className={styles.recordDetailsBody}>
                            <dl className={styles.recordMetaList}>
                                <div><dt>Issued</dt><dd>{timestamp(cycle.createdAt)} (Asia/Manila)</dd></div>
                                <div><dt>Recorded reviewer</dt><dd><Link href={`/dashboard/adviser/submissions/${cycle.submissionId}`}>View {cycle.version} and recorded reviewer</Link></dd></div>
                                {response && <>
                                    <div><dt>Created by</dt><dd>{response.creatorName} · {timestamp(response.createdAt)} (Asia/Manila)</dd></div>
                                    <div><dt>Last edited by</dt><dd>{response.editorName} · {timestamp(response.updatedAt)} (Asia/Manila)</dd></div>
                                    <div><dt>Response revision</dt><dd>Response revision {response.revision}</dd></div>
                                </>}
                            </dl>
                            {item.responses.length > 0 && <div className={styles.legacyResponses}>
                                <h5>Historical individual responses ({item.responses.length})</h5>
                                {item.responses.map(legacy => <article key={legacy.studentId}>
                                    <p className={styles.legacyResponseMeta}>{legacy.studentName} · Read-only · Updated {timestamp(legacy.updatedAt)} (Asia/Manila)
                                        {legacy.frozenBySubmissionId ? ` · Frozen with ${frozenVersion(legacy.frozenBySubmissionId)}` : " · Historical, not submitted"}</p>
                                    <p className={styles.revisionText}>{legacy.actionTaken || "No action recorded."}</p>
                                </article>)}
                            </div>}
                        </div>
                    </details>
                </div>
            </details></li>;
        })}</ol>
    </section>;
}
