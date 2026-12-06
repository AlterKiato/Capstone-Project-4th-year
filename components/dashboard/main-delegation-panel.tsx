"use client";
import { useEffect, useState } from "react";
import { getMainDelegationPanelAction } from "@/lib/actions/co-adviser.action";
import type { MainDelegationPanel as Panel } from "@/types/co-adviser";
import styles from "./academic-completion.module.css";
import { CoAssessmentDetails } from "./co-adviser-evaluation";

/** Historical recommendations remain visible to Main; no live controls or draft import. */
export default function MainDelegationPanel({ submissionId }: { submissionId: number }) {
    const [panel, setPanel] = useState<Panel | null>(null);
    const [message, setMessage] = useState("Loading historical records...");
    useEffect(() => {
        let current = true;
        getMainDelegationPanelAction(submissionId).then(result => {
            if (!current) return;
            if (result.success && result.data) { setPanel(result.data); setMessage(""); }
            else setMessage(result.message);
        }).catch(() => { if (current) setMessage("History could not be loaded. Reload to try again."); });
        return () => { current = false; };
    }, [submissionId]);
    if (message) return <p role="status" className="form-help">{message}</p>;
    if (!panel?.assignments.length) return null;
    return <details className={styles.delegationHistory}>
        <summary>Historical delegation records ({panel.assignments.length})</summary>
        <p className="form-help">Co-Adviser delegation is retired. Recommendations retain their original authors.</p>
        {panel.assignments.map(row => <article key={row.id}>
            <h3>{row.name} &middot; {row.state}</h3>
            {row.recommendation && <p style={{ whiteSpace: "pre-wrap" }}>{row.recommendation}</p>}
            {row.closureReason && <p>Closure: {row.closureReason}</p>}
            {row.assessment && <CoAssessmentDetails value={row.assessment} />}
        </article>)}
    </details>;
}
