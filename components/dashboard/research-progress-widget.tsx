"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePageRefresh } from "@/lib/hooks/use-page-refresh";
import { readResearchProgressAction } from "@/lib/actions/research-progress.action";
import { researchProgressSummary, type ResearchProgress } from "@/lib/research-progress";
import { taskDueDate } from "@/lib/workspace/task-board-view";
import ContextHelp from "./context-help";
import NavigationIcon from "./navigation-icon";
import VerifiedMilestoneRing from "./verified-milestone-ring";
import common from "./revisions.module.css";
import styles from "./student-progress-widgets.module.css";

export default function ResearchProgressWidget({ project }: { project?: { id: number; title: string } }) {
    const [state, setState] = useState<{ data?: ResearchProgress; error?: string } | null>(null);
    const [attempt, setAttempt] = useState(0);
    const paperId = project?.id;
    const reads = useRef(0);
    useEffect(() => {
        if (!paperId) return;
        let active = true;
        reads.current++;
        readResearchProgressAction({ paperId }).then(result => {
            if (active) setState(result.success && result.data ? { data: result.data } : { error: result.message });
        }).catch(() => { if (active) setState({ error: "Research progress could not be loaded." }); }).finally(() => { reads.current--; });
        return () => { active = false; };
    }, [paperId, attempt]);
    usePageRefresh(() => { setAttempt(value => value + 1); }, !!paperId, () => reads.current === 0, String(paperId));
    const summary = state?.data ? researchProgressSummary(state.data) : null;
    return <section className={`dashboard-panel ${common.widget}`} aria-labelledby="research-progress-widget-heading">
        <div className={common.heading}>
            <h2 id="research-progress-widget-heading" className="dashboard-label"><NavigationIcon name="report" size={18} />Research Progress</h2>
            <ContextHelp label="About research progress">Completion requires Main Adviser verification. Submitting or linking a PDF alone does not complete a milestone. Deadlines use Manila dates.</ContextHelp>
        </div>
        {!project ? <p>No active research project.</p> : <div aria-busy={!state}>
            {!state ? <p role="status">Loading research progress…</p> : state.error ? <>
                <p role="alert">{state.error}</p>
                <button type="button" onClick={() => { setState(null); setAttempt(value => value + 1); }}>Retry progress</button>
            </> : summary && (summary.total ? <>
                <div className={styles.progressLayout}>
                    <div className={styles.progressDetails}>
                        <p className={styles.count}><strong>{summary.completed} / {summary.total} completed</strong><span className="form-help">Verified milestones</span></p>
                    </div>
                    <VerifiedMilestoneRing completed={summary.completed} total={summary.total} />
                </div>
                <dl className={styles.deadlines}>
                    <div><dt>Next deadline</dt><dd>{summary.next ? <>
                        <time dateTime={summary.next.dueDate}>{taskDueDate(summary.next.dueDate)}</time>
                        <span className={styles.deadlineTitle}>{summary.next.title}</span>
                    </> : "No upcoming deadline"}</dd></div>
                    <div><dt>Overdue</dt><dd>{summary.overdue}</dd></div>
                </dl>
            </> : <p>Not configured. Milestones will appear here when configured by your Main Adviser.</p>)}
            <Link className={`context-detail ${styles.progressLink}`} href={`/dashboard/student/tracker?paper=${project.id}`}>View progress <span aria-hidden="true">→</span></Link>
        </div>}
    </section>;
}
