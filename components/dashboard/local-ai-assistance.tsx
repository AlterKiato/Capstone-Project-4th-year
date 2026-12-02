"use client";

import { useEffect, useState, useTransition } from "react";
import { ConsentDialog } from "@/components/dashboard/ai-governance-dialogs";
import { getLocalAdminAssistanceAction } from "@/lib/actions/ai-foundation.action";
import { getAdminInterpretationAction, getAdminInterpretationAvailabilityAction } from "@/lib/actions/admin-ai-report.action";
import type { AdminAIResult } from "@/types/ai-foundation";
import DeveloperAIEvaluation from "@/components/dashboard/developer-ai-evaluation";
import styles from "./admin-ai-assistance.module.css";

const metricLabels: Record<string, string> = {
    totalUsers: "Accounts", totalGroups: "Research groups",
    totalResearchPapers: "Research papers", totalPublishedPapers: "Published papers",
};

export default function LocalAIAssistance({ feature }: { feature: "admin" }) {
    const [result, setResult] = useState<AdminAIResult | null>(null);
    const [liveAvailable, setLiveAvailable] = useState(false);
    const [loadingLive, setLoadingLive] = useState(false);
    const [pending, startTransition] = useTransition();
    useEffect(() => {
        let current = true;
        getAdminInterpretationAvailabilityAction().then(value => { if (current) setLiveAvailable(value.available); })
            .catch(() => { if (current) setLiveAvailable(false); });
        return () => { current = false; };
    }, [feature]);
    function consentChanged() {
        setResult(null);
        setLiveAvailable(false);
        getAdminInterpretationAvailabilityAction().then(value => setLiveAvailable(value.available)).catch(() => setLiveAvailable(false));
    }
    function interpretLive() {
        setResult(null);
        setLoadingLive(true);
        startTransition(async () => {
            try { setResult(await getAdminInterpretationAction({ reportId: "admin-overview-v1" })); }
            catch { setResult({ success: false, mode: "unavailable", message: "Live AI could not complete the request. Verified static guidance remains available." }); }
            finally { setLoadingLive(false); }
        });
    }
    function select() {
        setResult(null);
        setLoadingLive(false);
        startTransition(async () => {
            try {
                setResult(await getLocalAdminAssistanceAction({ reportId: "admin-overview-v1" }));
            } catch {
                setResult({ success: false, mode: "unavailable", message: "Local assistance is unavailable. Please try again later." });
            }
        });
    }
    return (
        <section id="admin-report-assistance" aria-label="Admin report assistance" tabIndex={-1} className={`dashboard-panel ${styles.panel}`}>
            <header>
                <h2>Report Assistance</h2>
                <p>Understand the definitions and limits of your report metrics.</p>
            </header>
            <div className={styles.primary}>
                <button type="button" disabled={pending} onClick={select} aria-describedby="admin-static-description">Explain report metrics</button>
                <p id="admin-static-description">Reviewed explanations. No AI provider is used.</p>
            </div>
            <div className={styles.result} role="status" aria-live="polite" aria-busy={pending}>
                {pending ? <p>{loadingLive ? "Interpreting count bands…" : "Loading static guidance…"}</p> : result && <>
                    <h3>{result.mode === "generated" ? "AI-generated interpretation" : result.mode === "static" ? "Report metric explanations" : "Assistance unavailable"}</h3>
                    <p>{result.message}</p>
                    {result.mode === "generated" ? <>
                        <p>{result.output.overview}</p>
                        <ul>{result.output.explanations.map(item => <li key={item.metricId}>
                            <h4>{metricLabels[item.metricId]} ({item.band})</h4>
                            <p>{item.text}</p>
                        </li>)}</ul>
                        <p>Coarse bands are not exact counts. Withheld metrics cannot be inferred.</p>
                    </> : result.mode === "static" && <p>{result.guidance}</p>}
                </>}
            </div>
            <section className={styles.institutional} aria-labelledby="admin-institutional-title">
                <div className={styles.modeHeader}>
                    <h3 id="admin-institutional-title">Institutional AI interpretation</h3>
                    <span className={styles.availability}>{liveAvailable ? "Available for approved use" : "Unavailable"}</span>
                </div>
                <p>Coarse report counts only. AI output may be inaccurate and requires human review; it makes no administrative or academic decisions.</p>
                <div className={styles.secondaryActions}>
                    <button type="button" disabled={pending || !liveAvailable} onClick={interpretLive}>Interpret count bands with Live AI</button>
                    <ConsentDialog onChange={consentChanged} />
                </div>
            </section>
            <details className={styles.help}>
                <summary>About report assistance</summary>
                <p>Static explanations remain available without AI consent. Institutional interpretation requires separate approval, eligibility and current consent. Accepting terms does not enable it. Synthetic evaluation uses a separate restricted testing path.</p>
            </details>
            <div className={styles.evaluation}>
                <h3>Synthetic AI Evaluation</h3>
                <p>Fictional aggregate data for restricted testing, separate from current institutional reports.</p>
                <DeveloperAIEvaluation feature="admin" />
            </div>
        </section>
    );
}
