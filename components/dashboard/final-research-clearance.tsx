"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import ResearchDialog from "./research-dialog";
import { grantFinalResearchClearanceAction } from "@/lib/actions/research-clearance.action";
import type { AcademicClearanceEligibility } from "@/lib/academic-clearance";
import type { ResearchClearance } from "@/lib/research-clearance";
import styles from "./academic-evaluation-results.module.css";

export default function FinalResearchClearance({ eligibility, history, current, embedded = false, versions = [] }: {
    versions?: { id: number; version: string }[]; eligibility: AcademicClearanceEligibility; history: ResearchClearance[]; current: ResearchClearance | null; embedded?: boolean;
}) {
    const [open, setOpen] = useState(false), [uncertain, setUncertain] = useState(false), [saved, setSaved] = useState(false);
    const router = useRouter();
    const eligible = eligibility.eligible && !current && !saved && !uncertain;
    const previous = history.filter(row => row.id !== current?.id);
    const lastInvalidated = history.find(row => row.invalidatedAt);
    function manuscript(row: ResearchClearance) { return versions.find(version => version.id === row.submissionId)?.version ?? `Submission #${row.submissionId}`; }
    function recordDetails(row: ResearchClearance) {
        return <><p className="form-help">Clearance #{row.id} &middot; {manuscript(row)} &middot; Submission #{row.submissionId} &middot; Academic result #{row.academicResultId}</p>
            <p className={styles.remarks}>{row.remarks}</p>
            <p className="form-help">External academic conditions and physical institutional approvals confirmed by {row.adviser} &middot; {new Date(row.clearedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</p>
            {row.invalidatedAt && <p className={styles.warning}>{row.invalidationReason} &middot; {new Date(row.invalidatedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</p>}</>;
    }
    return <section className={`${embedded ? "" : "dashboard-panel"} ${styles.section} ${styles.clearanceSection}`} aria-labelledby="final-clearance-heading">
        <div className={styles.header}><h2 id="final-clearance-heading">Final Research Clearance</h2></div>
        <p className={`${styles.clearanceState} ${current ? styles.valid : ""}`}>{current ? "Valid clearance - Final Research Paper Approved" : saved ? "Clearance granted. Refreshing current history..." : lastInvalidated ? "Renewed clearance required" : "Not yet granted"}</p>
        {current ? recordDetails(current) : <>
            {lastInvalidated && <p className={styles.warning}>Previous clearance invalidated: {lastInvalidated.invalidationReason} &middot; {new Date(lastInvalidated.invalidatedAt!).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</p>}
            {eligibility.finalManuscript && <p className="form-help">For {eligibility.finalManuscript.version} &middot; Official academic result {eligibility.academicResultId ? `#${eligibility.academicResultId}` : "unavailable"}</p>}
        </>}
        {eligibility.archived && <p className="form-help">Archived project or inactive group: clearance decisions are unavailable.</p>}
        {uncertain && <p role="alert" className="form-message">The decision is unconfirmed. Reload and verify clearance history before another attempt.</p>}
        {!current && <div className={styles.clearanceDecision}>
            {!eligibility.eligible && <p id="clearance-decision-help">Resolve the <a href="#clearance-eligibility-heading">outstanding requirements ({eligibility.unmetConditions.length})</a> before granting clearance.</p>}
            {eligibility.eligible && !saved && <p id="clearance-decision-help">System prerequisites are satisfied. Verify external academic conditions and physical institutional approvals before granting clearance.</p>}
            <button type="button" className={styles.recordButton} aria-describedby={saved ? undefined : "clearance-decision-help"} disabled={!eligible} onClick={() => setOpen(true)}>Grant Clearance and Final Approval</button>
        </div>}
        <p className="form-help">Clearance grants final academic approval. Manuscript approval and Admin publication remain separate.</p>
        <div className={styles.clearanceDocument}>
            <Link href={`/research-clearance/${eligibility.paperId}`} target="_blank" rel="noopener">View or Print Clearance Form <span className="sr-only">(opens a new tab)</span></Link>
            <p className="form-help">Available before clearance; preparing the signature form does not grant approval.</p>
        </div>
        {previous.length > 0 && <details className={styles.history}><summary>Clearance history ({previous.length} previous)</summary>{previous.map(row => <details className={styles.historyEntry} key={row.id}>
            <summary><span>{new Date(row.clearedAt).toLocaleDateString("en-PH", { timeZone: "Asia/Manila" })} &middot; {manuscript(row)}</span><strong>{row.invalidatedAt ? "Invalidated clearance" : "Valid clearance"}</strong><span>Clearance #{row.id}</span></summary>
            {recordDetails(row)}
        </details>)}</details>}
        {open && <ResearchDialog title="Grant Final Research Clearance" submitLabel="Grant Clearance and Final Approval" iconClose showCancel cancelFirst initialFocus="first" className={styles.dialog}
            submitDisabled={!eligible} onClose={() => setOpen(false)} onSuccess={() => { setOpen(false); setSaved(true); router.refresh(); }}
            action={async form => {
                const result = await grantFinalResearchClearanceAction({ paperId: eligibility.paperId,
                    submissionId: eligibility.finalManuscript?.id, academicResultId: eligibility.academicResultId,
                    expectedLatestId: history[0]?.id ?? null, externalConfirmed: form.get("externalConfirmed") === "on",
                    physicalConfirmed: form.get("physicalConfirmed") === "on", remarks: String(form.get("remarks") ?? "") });
                if (!result.success && "uncertain" in result && result.uncertain) setUncertain(true);
                return result;
            }}>
            <p>This grants final academic approval for {eligibility.finalManuscript?.version} using official academic result #{eligibility.academicResultId}. It does not publish the paper.</p>
            <label><input name="externalConfirmed" type="checkbox" required /> I verified that all applicable external academic conditions are fulfilled.</label>
            <label><input name="physicalConfirmed" type="checkbox" required /> I obtained and verified the required physical institutional approvals and signatures.</label>
            <label>Verification and clearance remarks<textarea name="remarks" required maxLength={4000} rows={5} /></label>
            <p className="form-help">Record the basis of verification. Institutional signature and reassessment policies are not inferred by the system. Relevant academic evidence changes require a new clearance.</p>
        </ResearchDialog>}
    </section>;
}
