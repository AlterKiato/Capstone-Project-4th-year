"use client";
import { useEffect, useState } from "react";
import { readAcademicPresentationAction } from "@/lib/actions/academic-presentation.action";
import type { AcademicPresentation } from "@/lib/academic-presentation";
import AcademicStatusSummary from "./academic-status-summary";

export default function StudentAcademicStatus({ paperId }: { paperId: number }) {
    const [state, setState] = useState<{ paperId: number; data: AcademicPresentation | null } | null>(null);
    useEffect(() => {
        let cancelled = false;
        readAcademicPresentationAction(paperId).then(data => { if (!cancelled) setState({ paperId, data }); })
            .catch(() => { if (!cancelled) setState({ paperId, data: null }); });
        return () => { cancelled = true; };
    }, [paperId]);
    if (state?.paperId !== paperId) return <p role="status" className="form-help">Loading academic status…</p>;
    return state.data ? <AcademicStatusSummary data={state.data} /> : <p role="status" className="form-help">Academic status is unavailable. Reload to check current access and records.</p>;
}
