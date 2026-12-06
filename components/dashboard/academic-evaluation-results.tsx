"use client";
import { useState } from "react";
import ResearchDialog from "./research-dialog";
import NavigationIcon from "./navigation-icon";
import { recordAcademicResultAction } from "@/lib/actions/academic-result.action";
import { academicRecommendations, academicResultKinds, type AcademicResult, type AcademicResultsView } from "@/lib/academic-results";
import styles from "./academic-evaluation-results.module.css";

export default function AcademicEvaluationResults({ initial, submissionId, embedded = false, latestVersion, children }: { children?: React.ReactNode; initial: AcademicResultsView; submissionId: number; embedded?: boolean; latestVersion?: string }) {
    const [view, setView] = useState(initial), [open, setOpen] = useState(false), [uncertain, setUncertain] = useState(false);
    const [kind, setKind] = useState<AcademicResult["kind"]>("initial");
    const current = view.current, sameDefense = Boolean(current && kind !== "subsequent_defense");
    function showForm(next: AcademicResult["kind"] = "initial") { setKind(next); setOpen(true); }
    function historyEntry(result: AcademicResult) {
        return <details key={result.id} className={styles.historyEntry}>
            <summary><span>{result.evaluationDate} &middot; {academicResultKinds[result.kind]}</span><strong>{result.recommendation}</strong><span>{result.score === null ? "Score pending" : `${result.score.toFixed(2)} / 100`} &middot; {view.submissions.find(row => row.id === result.submissionId)?.version ?? `Submission ${result.submissionId}`}</span></summary>
            <p className="form-help">Academic record {result.version} &middot; Evaluated submission #{result.submissionId}</p>
            {result.requiresRedefense && <p className={styles.warning}>Re-defense was required by this record.</p>}
            <p className={styles.remarks}>{result.remarks}</p>
            <p className="form-help">Recorded by {result.recorder} &middot; {new Date(result.recordedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</p>
        </details>;
    }
    return <section className={`${embedded ? "" : "dashboard-panel"} ${styles.section}`} aria-labelledby="academic-result-heading">
        <div className={styles.header}><h2 id="academic-result-heading">{current ? "Current official academic result" : "Official Academic Evaluation"}</h2></div>
        {current ? <div className={styles.currentResult}>
            <div className={styles.resultHeading}>
                <h3>{current.recommendation}</h3>
                <div className={`${styles.score} ${current.score === null ? styles.pending : ""}`}><span>Official score</span><strong>{current.score === null ? "Pending" : <>{current.score.toFixed(2)} <small>/ 100</small></>}</strong>
                    {!view.archived && current.score === null && <button type="button" className={styles.recordButton} disabled={uncertain} onClick={() => showForm("score_completion")}>Complete pending score</button>}
                </div>
            </div>
            <dl className={styles.resultFacts}>
                <div><dt>Evaluated manuscript</dt><dd>{view.submissions.find(row => row.id === current.submissionId)?.version ?? `Submission ${current.submissionId}`}</dd></div>
                <div><dt>Defense / evaluation date</dt><dd>{current.evaluationDate}</dd></div>
                <div><dt>Result type</dt><dd>{academicResultKinds[current.kind]} &middot; Record {current.version}</dd></div>
            </dl>
            {latestVersion && <p className="form-help">Latest manuscript: {latestVersion} &middot; Reviewing: {view.submissions.find(row => row.id === submissionId)?.version}</p>}
            {current.requiresRedefense && <p className={styles.warning}>Re-defense remains required. Score completion or reassessment does not resolve it; record a subsequent actual defense outcome separately.</p>}
            <details className={styles.currentRemarks} open><summary>Official academic remarks</summary><p className={styles.remarks}>{current.remarks}</p></details>
            <p className="form-help">Recorded by {current.recorder} &middot; {new Date(current.recordedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</p>
        </div> : <p>No official external academic result has been recorded.</p>}
        {view.archived && <p className="form-help">Archived project: academic history is read-only.</p>}
        {uncertain && <p role="alert" className="form-message">The last write is unconfirmed. Reload this page and check the current history before attempting another record.</p>}
        {!view.archived && <div className={styles.outcomeToolbar}>{!current ? <button type="button" className={styles.recordButton} disabled={uncertain || !view.submissions.length} onClick={() => showForm()}><NavigationIcon name="plus" size={16} />Record initial official result</button>
            : <details className={styles.outcomeActions}><summary>Other official outcome actions</summary><div className={styles.exceptionalActions}>
                <div><button type="button" disabled={uncertain} onClick={() => showForm("reassessment")}>Record reassessment / correction</button><p className="form-help">Same defense: retain its manuscript and date.</p></div>
                <div><button type="button" disabled={uncertain} onClick={() => showForm("subsequent_defense")}>Record subsequent actual defense</button><p className="form-help">New actual defense: record its manuscript, date and outcome.</p></div>
            </div></details>}
            <p className="form-help">Official defense results are separate from internal rubric evaluations. Routine manuscript corrections do not require a new result.</p>
        </div>}
        {children}
        {view.results.length > 1 && <details className={styles.history}><summary>Academic result history ({view.results.length - 1} previous)</summary>{view.results.slice(1).map(historyEntry)}</details>}
        {open && <ResearchDialog title="Record Academic Evaluation Result" submitLabel="Record official result" showCancel cancelFirst iconClose initialFocus="first" className={styles.dialog}
            submitDisabled={uncertain} onClose={() => setOpen(false)} onSuccess={() => setOpen(false)}
            action={async form => {
                const result = await recordAcademicResultAction({ paperId: view.paperId, expectedVersion: current?.version ?? 0, kind,
                    submissionId: sameDefense ? current!.submissionId : Number(form.get("submissionId")),
                    evaluationDate: sameDefense ? current!.evaluationDate : String(form.get("evaluationDate") ?? ""),
                    recommendation: kind === "score_completion" ? current!.recommendation : String(form.get("recommendation") ?? ""),
                    score: String(form.get("score") ?? "").trim() === "" ? null : Number(form.get("score")), remarks: String(form.get("remarks") ?? "") });
                if (result.success && "data" in result) setView(result.data);
                if (!result.success && "uncertain" in result && result.uncertain) setUncertain(true);
                return result;
            }}>
            <p className="form-help">Record the institution&apos;s consolidated decision. Defense and panelist evaluation take place outside ThesiSHS AI. Every save adds to history.</p>
            {current && <label>Recording purpose<select name="kind" value={kind} onChange={event => setKind(event.target.value as AcademicResult["kind"])}>
                {current.score === null && <option value="score_completion">Complete pending score (same recommendation)</option>}
                <option value="reassessment">Official reassessment / correction (same defense)</option><option value="subsequent_defense">Subsequent actual defense</option>
            </select></label>}
            {sameDefense ? <p className="form-help">Evaluated manuscript: {view.submissions.find(row => row.id === current!.submissionId)?.version} · Defense/evaluation date: {current!.evaluationDate}</p>
                : <div className={styles.fields}><label>Evaluated manuscript<select name="submissionId" required defaultValue={submissionId}>{view.submissions.map(row => <option key={row.id} value={row.id}>{row.version}</option>)}</select></label>
                    <label>Defense / evaluation date<input name="evaluationDate" type="date" autoComplete="off" required /></label></div>}
            <div className={styles.fields}><label>Official consolidated score (0–100)<input key={kind} name="score" type="number" inputMode="decimal" autoComplete="off" min={0} max={100} step="0.01" required={kind === "score_completion"} defaultValue={kind === "reassessment" ? current?.score ?? "" : ""} placeholder="Pending" /></label>
                {kind === "score_completion" ? <div><strong>Recommendation retained</strong><p>{current!.recommendation}</p></div>
                    : <label>Academic recommendation<select key={kind} name="recommendation" required defaultValue={kind === "reassessment" ? current?.recommendation ?? "" : ""}><option value="" disabled>Choose official recommendation</option>{academicRecommendations.map(value => <option key={value}>{value}</option>)}</select></label>}</div>
            <p className="form-help">An empty score means pending. Recommendations are never calculated from scores.</p>
            {current?.requiresRedefense && <p className={styles.warning}>Re-defense is outstanding. Only an explicitly recorded subsequent actual defense can resolve this requirement.</p>}
            <label>Academic remarks<textarea name="remarks" autoComplete="off" required maxLength={4000} rows={5} placeholder="Official academic remarks and the reason for this record or reassessment" /></label>
        </ResearchDialog>}
    </section>;
}
