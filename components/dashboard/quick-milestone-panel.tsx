"use client";
import { useRef } from "react";
import Link from "next/link";
import Sheet from "@/components/ui/sheet";
import { confirmResearchNavigation } from "@/lib/utils/research-navigation";
import ResearchProgress from "./research-progress";
import styles from "./research-tracker.module.css";

export default function QuickMilestonePanel({ paper, opener, onClose }: { paper: { id: number; title: string }; opener?: HTMLButtonElement | null; onClose: () => void }) {
    const body = useRef<HTMLDivElement>(null);
    return <Sheet open title="Milestones" variant="context" onOpenChange={open => {
        if (!open && (!body.current || confirmResearchNavigation(body.current))) onClose();
    }} onCloseAutoFocus={event => {
        event.preventDefault();
        const target = opener?.isConnected && !opener.disabled ? opener : document.querySelector<HTMLButtonElement>('[data-milestones-opener]:not(:disabled)');
        (target ?? document.getElementById("project-heading"))?.focus();
    }}>
        <div ref={body} className={styles.quickPanel}><h3>{paper.title}</h3>
            <ResearchProgress key={paper.id} paperId={paper.id} presentation="student" quick embedded />
            <Link className="context-detail" href={`/dashboard/student/tracker?paper=${paper.id}`}>Open full Research Tracker →</Link>
        </div>
    </Sheet>;
}
