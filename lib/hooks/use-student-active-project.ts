"use client";
import { useEffect, useRef, useState } from "react";
import { rememberStudentProjectAction } from "@/lib/actions/student-active-project.action";
import { confirmResearchNavigation } from "@/lib/utils/research-navigation";

// Serialize preference writes, including committed deep links, to avoid stale responses
// overwriting a newer selection. The server checks the expected account on every write.
let writes = Promise.resolve();
export function rememberActiveProject(studentId: number, projectId: number | null) {
    const result = writes.then(() => rememberStudentProjectAction({ studentId, projectId }));
    writes = result.then(() => {}, () => {});
    return result;
}
export function useStudentActiveProject(studentId: number) {
    const [switching, setSwitching] = useState(false), lock = useRef(false);
    const mounted = useRef(true);
    useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
    async function switchProject(projectId: number, navigate: () => void) {
        if (lock.current || !confirmResearchNavigation()) return;
        const origin = window.location.href;
        lock.current = true; setSwitching(true);
        try {
            const result = await rememberActiveProject(studentId, projectId);
            if (!mounted.current || window.location.href !== origin) return;
            // New drafts/academic operations may have started while the preference saved.
            if (result.success) { if (confirmResearchNavigation()) navigate(); }
            else window.alert("This project is no longer available. Reload your projects before switching.");
        } catch { if (mounted.current && window.location.href === origin) window.alert("Project selection could not be remembered. Try selecting the project again."); }
        finally { lock.current = false; if (mounted.current) setSwitching(false); }
    }
    return { switching, switchProject };
}
