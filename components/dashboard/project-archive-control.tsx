"use client";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { changeProjectArchiveAction } from "@/lib/actions/project-archive.action";
import { confirmResearchNavigation } from "@/lib/utils/research-navigation";
import ResearchDialog from "./research-dialog";
import NavigationIcon from "./navigation-icon";
import styles from "./project-archive-control.module.css";

export default function ProjectArchiveControl({ project, allowed, selected = false }: { project: { id: number; title: string; status: string; archivedAt?: unknown }; allowed: boolean; selected?: boolean }) {
    const [open, setOpen] = useState(false), [unknown, setUnknown] = useState(false);
    const router = useRouter(), archived = Boolean(project.archivedAt);
    const [confirmation, setConfirmation] = useState(""), [reason, setReason] = useState(""), [completed, setCompleted] = useState(false);
    const id = useId();
    if (!allowed || !archived && !["Draft", "Approved"].includes(project.status)) return null;
    return <><button type="button" className={styles.trigger} aria-label={archived ? "Restore project" : "Archive project"} title={archived ? "Restore project" : "Archive project"} onClick={() => { if (confirmResearchNavigation()) { setConfirmation(""); setReason(""); setOpen(true); } }}><NavigationIcon name={archived ? "restore" : "archive"} size={18} /></button>
        {open && <ResearchDialog title={archived ? "Restore research project" : "Archive research project"} submitLabel={archived ? "Restore project" : "Archive for entire group"}
            className={styles.archiveDialog} iconClose cancelFirst showCancel initialFocus="cancel" scrollContent focusError onClose={() => { setOpen(false); if (completed) router.refresh(); }} onSuccess={() => { setOpen(false); router.refresh(); }}
            submitDisabled={unknown || completed || !archived && (confirmation !== "ARCHIVE" || !reason.trim() || reason.trim().length > 500)}
            action={async () => {
                if (unknown || completed) return { success: false, message: "Reload and verify this project first." };
                if (!archived && (confirmation !== "ARCHIVE" || !reason.trim() || reason.trim().length > 500)) return { success: false, message: "Type ARCHIVE and provide a reason of 1–500 characters." };
                try { const result = await changeProjectArchiveAction({ paperId: project.id, archive: !archived, expectedArchived: archived, expectedStatus: project.status,
                    ...(!archived ? { confirmation, reason: reason.trim() } : {}) });
                    if (result.success && result.notificationWarning) { setCompleted(true); return { ...result, keepOpen: true, clearDirty: true }; }
                    if (result.uncertain) setUnknown(true); return result;
                } catch { setUnknown(true); return { success: false, message: "The archive result could not be confirmed. Reload and verify before retrying." }; }
            }}>
            <div className={styles.project}><NavigationIcon name="document" size={22} /><div><p className={styles.projectTitle}>{project.title}</p><p className={styles.metadata}>Academic status: <strong>{project.status}</strong></p></div></div>
            <div className={styles.impact}><strong>{archived ? "Available to your group again" : "This affects the entire research group"}</strong><p>{archived ? "Restoring makes this shared project available to your group again. Academic status and all research history stay unchanged."
                : "Archiving this research project will affect all members of your research group. It will leave active project selections. Existing submissions, feedback and research history will be preserved."}</p></div>
            {!archived && selected && <p className={styles.selection}>This is your currently selected project. After archiving, your selection will fall back to another active project, or no project if none remain.</p>}
            {!archived && <>
                <div className={styles.field}>
                <label htmlFor={`${id}-reason`}>Archive reason (1–500 characters)</label>
                <textarea id={`${id}-reason`} name="reason" required maxLength={500} rows={3} value={reason} onChange={event => setReason(event.target.value)} aria-describedby={`${id}-reason-help`} />
                <div className={styles.fieldMeta}><p id={`${id}-reason-help`}>Recorded with your account in the Activity Log. Avoid sensitive personal information.</p><span>{reason.length}/500</span></div>
                </div><div className={styles.field}>
                <label htmlFor={`${id}-confirmation`}>Type ARCHIVE to confirm</label>
                <input id={`${id}-confirmation`} name="confirmation" required autoComplete="off" spellCheck={false} autoCapitalize="characters" value={confirmation} onChange={event => setConfirmation(event.target.value)} />
                </div>
            </>}
            {unknown && <p role="alert">Further changes are paused. Close this dialog and reload to check the project.</p>}
        </ResearchDialog>}
    </>;
}
