"use client";

import { useEffect, useId, useRef } from "react";
import NavigationIcon from "./navigation-icon";
import ResearchProgress from "./research-progress";
import styles from "./research-tracker.module.css";
import { confirmResearchNavigation } from "@/lib/utils/research-navigation";

export default function TrackerProgressDialog({ paperId, milestoneId, returnHref, onClose, onChanged }: {
    paperId: number; milestoneId?: number; returnHref?: string; onClose: () => void; onChanged: () => void;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const heading = useId();
    function dismiss() { if (!ref.current || confirmResearchNavigation(ref.current)) onClose(); }
    useEffect(() => {
        const dialog = ref.current!;
        const previous = document.activeElement as HTMLElement | null;
        const overflow = document.body.style.overflow;
        dialog.showModal();
        document.body.style.overflow = "hidden";
        return () => {
            dialog.close();
            document.body.style.overflow = overflow;
            // A successful progress change may have refreshed the directory and removed the opener.
            if (previous?.isConnected) previous.focus();
            else document.querySelector<HTMLButtonElement>('[data-tracker-main] nav button[aria-pressed="true"]')?.focus();
        };
    }, []);
    return <dialog ref={ref} className={styles.progressDialog} aria-labelledby={heading}
        onCancel={event => {
            // Nested requirement forms own their own Escape/dirty/pending protections.
            if (event.target !== event.currentTarget) return;
            event.preventDefault(); dismiss();
        }}>
        <header className={styles.progressDialogHeader}>
            <h2 id={heading}>{milestoneId ? "Milestone verification" : "Paper progress"}</h2>
            <button type="button" aria-label="Close paper progress" title="Close paper progress" onClick={dismiss}>
                <NavigationIcon name="close" size={18} />
            </button>
        </header>
        <ResearchProgress paperId={paperId} targetMilestoneId={milestoneId} embedded returnHref={returnHref} onChanged={onChanged} />
    </dialog>;
}
