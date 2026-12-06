"use client";
import { useId, useState } from "react";
import MainDelegationPanel from "@/components/dashboard/main-delegation-panel";
import AdviserRevisionReview from "./AdviserRevisionReview";
import { RevisionDraftEditor } from "./RevisionDraft";
import styles from "./review-workspace.module.css";
import NavigationIcon from "@/components/dashboard/navigation-icon";

const allLabels = ["Review", "Revisions", "Academic Completion"];
export default function ReviewTabs({ submissionId, paperId, version, versions, editable, children, academicCompletion, showHistory = true }: { academicCompletion?: React.ReactNode; showHistory?: boolean; submissionId: number; paperId: number; version: string; versions: { id: number; version: string }[]; editable: boolean; children: React.ReactNode }) {
    const labels = allLabels;
    const [selected, setSelected] = useState(0);
    const [visited, setVisited] = useState(labels.map((_, index) => index === 0));
    const id = useId();
    function select(index: number) { setSelected(index); setVisited(previous => previous.map((value, i) => value || i === index)); }
    return <>
        <div role="tablist" aria-label="Submission review" className={styles.reviewTabs}>
            {labels.map((label, index) => <button key={label} id={`${id}-tab-${index}`} type="button" role="tab" aria-selected={selected === index}
                aria-controls={`${id}-panel-${index}`} tabIndex={selected === index ? 0 : -1} onClick={() => select(index)} onKeyDown={event => {
                    const next = event.key === "ArrowRight" ? (index + 1) % labels.length : event.key === "ArrowLeft" ? (index + labels.length - 1) % labels.length : event.key === "Home" ? 0 : event.key === "End" ? labels.length - 1 : null;
                    if (next === null) return;
                    event.preventDefault(); select(next); document.getElementById(`${id}-tab-${next}`)?.focus();
                }}><NavigationIcon name={index === 0 ? "feedback" : index === 1 ? "checklist" : "guide"} size={16} /><span>{label}</span></button>)}
        </div>
        <div id={`${id}-panel-0`} className={styles.tabPanel} role="tabpanel" aria-labelledby={`${id}-tab-0`} hidden={selected !== 0} tabIndex={0}>{children}{showHistory && <MainDelegationPanel key={submissionId} submissionId={submissionId} />}</div>
        <div id={`${id}-panel-1`} className={styles.tabPanel} role="tabpanel" aria-labelledby={`${id}-tab-1`} hidden={selected !== 1} tabIndex={0}>
            {visited[1] && <AdviserRevisionReview key={`${submissionId}:${editable}`} paperId={paperId} submissionId={submissionId} version={version} versions={versions} />}
            {editable && <RevisionDraftEditor version={version} onReview={() => { select(0); document.getElementById(`${id}-tab-0`)?.focus(); }} />}
        </div>
        <div id={`${id}-panel-2`} data-review-view="academic" className={styles.tabPanel} role="tabpanel" aria-labelledby={`${id}-tab-2`} hidden={selected !== 2} tabIndex={0}>
            {academicCompletion}
        </div>
    </>;
}
