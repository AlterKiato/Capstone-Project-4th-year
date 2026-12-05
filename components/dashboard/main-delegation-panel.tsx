"use client";
import { useEffect, useState } from "react";
import { getMainDelegationPanelAction } from "@/lib/actions/co-adviser.action";
import type { MainDelegationPanel as Panel } from "@/types/co-adviser";
import { CoAssessmentDetails } from "./co-adviser-evaluation";

/** Historical recommendations remain visible to Main; no live controls or draft import. */
export default function MainDelegationPanel({ submissionId }: { submissionId: number }) {
    const [panel, setPanel] = useState<Panel | null>(null);
    const [message, setMessage] = useState("Loading delegation history?");
    useEffect(() => {
        let current = true;
        getMainDelegationPanelAction(submissionId).then(result => {
            if (!current) return;
            if (result.success && result.data) { setPanel(result.data); setMessage(""); }
            else setMessage(result.message);
        }).catch(() => { if (current) setMessage("History could not be loaded. Reload to try again."); });
        return () => { current = false; };
    }, [submissionId]);
    return <section className="dashboard-panel" aria-label="Historical delegation">
        <h2>Delegation history</h2><p>Co-Adviser delegation is retired. Historical recommendations retain their original authors.</p>
        {message && <p role="status">{message}</p>}
        {panel && !panel.assignments.length && <p>No historical delegations for this version.</p>}
        {panel?.assignments.map(row => <article key={row.id}>
            <h3>{row.name} ? {row.state}</h3>
            {row.recommendation && <p style={{ whiteSpace: "pre-wrap" }}>{row.recommendation}</p>}
            {row.closureReason && <p>Closure: {row.closureReason}</p>}
            {row.assessment && <CoAssessmentDetails value={row.assessment} />}
        </article>)}
    </section>;
}
