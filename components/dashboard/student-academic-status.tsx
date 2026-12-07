"use client";
import { useEffect, useState } from "react";
import { readAcademicPresentationAction } from "@/lib/actions/academic-presentation.action";
import type { AcademicPresentation } from "@/lib/academic-presentation";
import AcademicStatusSummary from "./academic-status-summary";
import styles from "./academic-status-summary.module.css";

export default function StudentAcademicStatus({ paperId }: { paperId: number }) {
    const [state, setState] = useState<{ paperId: number; data: AcademicPresentation | null } | null>(null);
    useEffect(() => {
        let cancelled = false;
        readAcademicPresentationAction(paperId).then(data => { if (!cancelled) setState({ paperId, data }); })
            .catch(() => { if (!cancelled) setState({ paperId, data: null }); });
        return () => { cancelled = true; };
    }, [paperId]);
    return <details className={styles.disclosure}>
        <summary>View academic status</summary>
        {state?.paperId !== paperId ? <p role="status" className="form-help">Loading academic status…</p>
            : state.data ? <AcademicStatusSummary data={state.data} /> : <p role="status" className="form-help">Academic status is unavailable. Reload to check current access and records.</p>}
    </details>;
}
