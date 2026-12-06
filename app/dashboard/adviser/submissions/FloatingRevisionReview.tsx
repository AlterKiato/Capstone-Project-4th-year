"use client";

import { useCallback, useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import NavigationIcon from "@/components/dashboard/navigation-icon";
import AdviserRevisionReview from "./AdviserRevisionReview";
import styles from "./floating-revision-review.module.css";

type Manuscript = { paperId: number; submissionId: number; version: string; versions: { id: number; version: string }[] };

export default function FloatingRevisionReview(props: Manuscript) {
    const [openFor, setOpenFor] = useState<number | null>(null);
    const open = openFor === props.submissionId;
    const trigger = useRef<HTMLButtonElement>(null);
    const close = useCallback(() => { setOpenFor(null); trigger.current?.focus(); }, []);
    return <>
        <button ref={trigger} type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpenFor(props.submissionId)}><NavigationIcon name="checklist" size={16} />Review Revisions</button>
        {open && <RevisionReviewWindow version={props.version} onClose={close}>
            <AdviserRevisionReview key={props.submissionId} {...props} embedded />
        </RevisionReviewWindow>}
    </>;
}

export function RevisionReviewWindow({ version, onClose, children }: { version: string; onClose: () => void; children: React.ReactNode }) {
    const titleId = useId();
    const panel = useRef<HTMLDivElement>(null), handle = useRef<HTMLDivElement>(null);
    const drag = useRef<{ id: number; x: number; y: number; left: number; top: number } | null>(null);
    const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
    const [dragging, setDragging] = useState(false);
    const stop = useCallback(() => {
        const current = drag.current;
        drag.current = null;
        if (current && handle.current?.hasPointerCapture(current.id)) handle.current.releasePointerCapture(current.id);
        setDragging(false);
    }, []);
    const move = useCallback((left: number, top: number) => {
        const rect = panel.current?.getBoundingClientRect();
        if (!rect) return;
        const next = { left: Math.max(12, Math.min(left, window.innerWidth - rect.width - 12)), top: Math.max(12, Math.min(top, window.innerHeight - rect.height - 12)) };
        setPosition(previous => previous?.left === next.left && previous.top === next.top ? previous : next);
    }, []);
    useEffect(() => {
        handle.current?.focus();
        const resize = () => {
            stop();
            const rect = panel.current?.getBoundingClientRect();
            if (window.matchMedia("(max-width: 767px)").matches) setPosition(null);
            else if (rect && panel.current?.style.left) move(rect.left, rect.top);
        };
        window.addEventListener("resize", resize);
        window.addEventListener("blur", stop);
        const observer = new ResizeObserver(resize);
        if (panel.current) observer.observe(panel.current);
        return () => { window.removeEventListener("resize", resize); window.removeEventListener("blur", stop); observer.disconnect(); };
    }, [move, stop]);
    function start(event: PointerEvent<HTMLDivElement>) {
        if (!event.isPrimary || event.button !== 0 || window.matchMedia("(max-width: 767px)").matches) return;
        const rect = panel.current?.getBoundingClientRect();
        if (!rect) return;
        event.preventDefault();
        handle.current?.focus();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
        setDragging(true);
    }
    return createPortal(<>
        {dragging && <div className={styles.dragShield} aria-hidden="true" />}
        <div ref={panel} className={styles.window} style={position ? { ...position, right: "auto" } : undefined} role="dialog" aria-modal="false" aria-labelledby={titleId}
            onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); stop(); onClose(); } }}>
            <header className={styles.header}>
                <div ref={handle} className={styles.handle} tabIndex={0} aria-label={`Revision Review, ${version}. Arrow keys move the window on desktop.`}
                    onPointerDown={start} onPointerMove={event => { const current = drag.current; if (current?.id === event.pointerId) move(current.left + event.clientX - current.x, current.top + event.clientY - current.y); }}
                    onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
                    onKeyDown={event => {
                        if (window.matchMedia("(max-width: 767px)").matches || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
                        event.preventDefault();
                        const rect = panel.current?.getBoundingClientRect();
                        if (rect) move(rect.left + (event.key === "ArrowLeft" ? -24 : event.key === "ArrowRight" ? 24 : 0), rect.top + (event.key === "ArrowUp" ? -24 : event.key === "ArrowDown" ? 24 : 0));
                    }}><h2 id={titleId}>Revision Review <span>{version}</span></h2></div>
                <button type="button" onClick={() => { stop(); onClose(); }} aria-label="Close Revision Review" title="Close"><NavigationIcon name="close" size={18} /></button>
            </header>
            <div className={styles.body}>{children}</div>
        </div>
    </>, document.body);
}
