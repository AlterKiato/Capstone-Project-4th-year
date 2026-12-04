"use client";
import { useEffect, useState } from "react";
import { rememberActiveProject } from "@/lib/hooks/use-student-active-project";
import { activeProjectUrl } from "@/lib/student-active-project";
import { replaceResearchUrl } from "@/lib/hooks/use-research-location";

/** Remember only a committed, authorized project, including an intentional deep link. */
export default function StudentActiveProjectMemory({ studentId, projectId }: { studentId: number; projectId?: number }) {
    const [result, setResult] = useState({ key: "", message: "" });
    const key = `${studentId}:${projectId}`;
    useEffect(() => {
        if (!studentId) return;
        if (!projectId) { void rememberActiveProject(studentId, null).catch(() => {}); return; }
        const canonical = activeProjectUrl(new URL(window.location.href), projectId);
        if (canonical.href !== window.location.href) replaceResearchUrl(url => { url.search = canonical.search; });
        let active = true;
        rememberActiveProject(studentId, projectId).then(result => {
            if (active) setResult({ key: `${studentId}:${projectId}`, message: result.success ? "" : "This project could not be remembered. Reload to check your current access." });
        }).catch(() => { if (active) setResult({ key: `${studentId}:${projectId}`, message: "Project selection could not be remembered. Select the project again to retry." }); });
        return () => { active = false; };
    }, [studentId, projectId]);
    // A browser preference is background work, not an unsaved academic operation.
    return result.key === key && result.message ? <p role="status">{result.message}</p> : null;
}
