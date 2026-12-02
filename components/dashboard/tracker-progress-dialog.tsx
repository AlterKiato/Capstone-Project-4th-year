"use client";

import { useEffect, useId, useRef } from "react";
import NavigationIcon from "./navigation-icon";
import ResearchProgress from "./research-progress";
import styles from "./research-tracker.module.css";

export default function TrackerProgressDialog({ paperId, onClose, onChanged }: {
    paperId: number; onClose: () => void; onChanged: () => void;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const heading = useId();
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
            event.preventDefault(); onClose();
        }}>
        <header className={styles.progressDialogHeader}>
            <h2 id={heading}>Paper progress</h2>
            <button type="button" aria-label="Close paper progress" title="Close paper progress" onClick={onClose}>
                <NavigationIcon name="close" size={18} />
            </button>
        </header>
        <ResearchProgress paperId={paperId} onChanged={onChanged} />
    </dialog>;
}
