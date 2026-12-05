"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import ResearchDialog from "./research-dialog";
import { grantFinalResearchClearanceAction } from "@/lib/actions/research-clearance.action";
import type { AcademicClearanceEligibility } from "@/lib/academic-clearance";
import type { ResearchClearance } from "@/lib/research-clearance";
import styles from "./academic-evaluation-results.module.css";

export default function FinalResearchClearance({ eligibility, history, current, embedded = false }: {
    eligibility: AcademicClearanceEligibility; history: ResearchClearance[]; current: ResearchClearance | null; embedded?: boolean;
}) {
    const [open, setOpen] = useState(false), [uncertain, setUncertain] = useState(false), [saved, setSaved] = useState(false);
    const router = useRouter();
    const eligible = eligibility.eligible && !current && !saved && !uncertain;
    function entry(row: ResearchClearance) {
        return <article className={styles.entry} key={row.id}>
            <strong>{row.invalidatedAt ? "Invalidated — renewed clearance required" : "Valid clearance — Final Research Paper Approved"}</strong>
            <p className="form-help">Clearance #{row.id} · Submission #{row.submissionId} · Academic result #{row.academicResultId}</p>
            <p className={styles.remarks}>{row.remarks}</p>
            <p className="form-help">External academic conditions and physical institutional approvals confirmed by {row.adviser} · {new Date(row.clearedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</p>
            {row.invalidatedAt && <p className="form-help">{row.invalidationReason} · {new Date(row.invalidatedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</p>}
        </article>;
    }
    return <section className={`${embedded ? "" : "dashboard-panel"} ${styles.section}`} aria-labelledby="final-clearance-heading">
        <div className={styles.header}><div><h2 id="final-clearance-heading">Final Research Clearance</h2>
            <p className="form-help">Manuscript approval accepts a PDF. Valid clearance represents final academic approval. Admin publication remains separate.</p></div>
            {!current && <button type="button" className={styles.recordButton} disabled={!eligible} onClick={() => setOpen(true)}>Grant Clearance and Final Approval</button>}
        </div>
        {current ? entry(current) : <p>{saved ? "Clearance granted. Refreshing current history…" : history.length ? "Previous clearance is invalidated. A new authorized clearance decision is required." : "No Final Research Clearance has been granted."}</p>}
        {eligibility.archived && <p className="form-help">Archived project or inactive group: clearance decisions are unavailable.</p>}
        {uncertain && <p role="alert" className="form-message">The decision is unconfirmed. Reload and verify clearance history before another attempt.</p>}
        {history.some(row => row.invalidatedAt) && <details className={styles.history}><summary>Clearance history ({history.filter(row => row.invalidatedAt).length})</summary>{history.filter(row => row.invalidatedAt).map(entry)}</details>}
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
