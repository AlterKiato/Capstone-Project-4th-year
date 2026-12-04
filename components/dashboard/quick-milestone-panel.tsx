"use client";
import { useRef } from "react";
import Link from "next/link";
import Sheet from "@/components/ui/sheet";
import { confirmResearchNavigation } from "@/lib/utils/research-navigation";
import ResearchProgress from "./research-progress";
import NavigationIcon from "./navigation-icon";
import styles from "./quick-milestone-panel.module.css";

export default function QuickMilestonePanel({ paper, opener, onClose }: { paper: { id: number; title: string }; opener?: HTMLButtonElement | null; onClose: () => void }) {
    const body = useRef<HTMLDivElement>(null);
    return <Sheet open title="Milestones" variant="context" className={styles.sheet} onOpenChange={open => {
        if (!open && (!body.current || confirmResearchNavigation(body.current))) onClose();
    }} onCloseAutoFocus={event => {
        event.preventDefault();
        const target = opener?.isConnected && !opener.disabled ? opener : document.querySelector<HTMLButtonElement>('[data-milestones-opener]:not(:disabled)');
        (target ?? document.getElementById("project-heading"))?.focus();
    }}>
        <div ref={body} className={styles.panel}>
            <div className={styles.project}><NavigationIcon name="document" size={20} /><h3>{paper.title}</h3></div>
            <div className={styles.scrollBody}><ResearchProgress key={paper.id} paperId={paper.id} presentation="student" quick embedded /></div>
            <footer className={styles.footer}><Link href={`/dashboard/student/tracker?paper=${paper.id}`}>Open full Research Tracker <NavigationIcon name="arrow-right" size={16} /></Link></footer>
        </div>
    </Sheet>;
}
