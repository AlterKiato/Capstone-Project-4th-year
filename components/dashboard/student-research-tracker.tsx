"use client";
import { useEffect, useId, useRef, useState } from "react";
import { usePageRefresh } from "@/lib/hooks/use-page-refresh";
import { useRouter } from "next/navigation";
import { readResearchTrackerAction } from "@/lib/actions/research-tracker.action";
import { appendStudentTrackerProjects, selectedStudentTrackerProject, type StudentTrackerProject } from "@/lib/student-tracker-view";
import ResearchProgress from "./research-progress";
import ReloadControl from "./reload-control";
import common from "./student-ui.module.css";
import styles from "./student-research-tracker.module.css";
import StudentProjectLinks from "./student-project-links";
import { confirmResearchNavigation } from "@/lib/utils/research-navigation";
import { useStudentActiveProject } from "@/lib/hooks/use-student-active-project";
import StudentActiveProjectMemory from "./student-active-project-memory";

type ProjectState = { projects: StudentTrackerProject[]; page: number; hasMore: boolean; loaded: boolean; error: string };
const empty: ProjectState = { projects: [], page: 0, hasMore: false, loaded: false, error: "" };

export default function StudentResearchTracker({ studentId, initialProject, initialPaperId, invalidPaperTarget = false }: { studentId: number; initialProject?: { id: number; title: string }; initialPaperId?: number; invalidPaperTarget?: boolean }) {
    const { switching, switchProject } = useStudentActiveProject(studentId);
    const router = useRouter(), id = useId();
    const [state, setState] = useState<ProjectState>(empty), [loading, setLoading] = useState(true);
    const [request, setRequest] = useState({ page: 1, attempt: 0 });
    const [progressVersion, setProgressVersion] = useState(0);
    const reads = useRef(0);
    useEffect(() => {
        let active = true;
        reads.current++;
        // Same authorized source and 25-project server bound; no Student cohort filters.
        readResearchTrackerAction({ page: request.page, view: "overview" }).then(result => {
            if (!active) return;
            if (result.success) setState(previous => ({ projects: request.page === 1 ? result.data.papers : appendStudentTrackerProjects(previous.projects, result.data.papers),
                page: request.page, hasMore: result.data.hasMore, loaded: true, error: "" }));
            else setState(previous => ({ ...previous, error: result.message }));
            setLoading(false);
        }).catch(() => { if (active) { setState(previous => ({ ...previous, error: "Research projects could not be loaded. Reload to try again." })); setLoading(false); } }).finally(() => { reads.current--; });
        return () => { active = false; };
    }, [request]);
    usePageRefresh(() => { setRequest(current => ({ ...current, attempt: current.attempt + 1 })); }, request.page === 1,
        () => !loading && reads.current === 0 && !switching);
    const project = invalidPaperTarget ? undefined : selectedStudentTrackerProject(state.projects, initialPaperId, state.hasMore) ?? initialProject;
    const missingSelection = invalidPaperTarget || initialPaperId !== undefined && !project;
    function reload() { setLoading(true); setState(empty); setRequest(current => ({ page: 1, attempt: current.attempt + 1 })); }
    return <div className={styles.tracker}>
        <StudentActiveProjectMemory studentId={studentId} projectId={project?.id} />
        <section className={styles.projectContext} aria-label="Research project controls" aria-busy={loading}>
            <div className={styles.projectToolbar}>
            {loading && <p role="status">Loading research projects…</p>}
            {(state.projects.length > 0 || project) && <div className={common.researchProjectSelector}>
                <label htmlFor={`${id}-project`}>Research project</label>
                <select id={`${id}-project`} value={project?.id ?? ""} disabled={switching} aria-busy={switching} onChange={event => {
                    const next = state.projects.find(row => row.id === Number(event.target.value));
                    if (next) void switchProject(next.id, () => router.push(`/dashboard/student/tracker?paper=${next.id}`, { scroll: false }));
                }}>
                    {!project && <option value="" disabled>Select a loaded project</option>}
                    {project && !state.projects.some(row => row.id === project.id) && <option value={project.id}>{project.title}</option>}
                    {state.projects.map(row => <option key={row.id} value={row.id}>{row.title}</option>)}
                </select>
            </div>}
            <ReloadControl label="Reload Tracker" loading={loading} onClick={() => { if (confirmResearchNavigation()) { reload(); setProgressVersion(value => value + 1); } }} />
            {project && <StudentProjectLinks paperId={project.id} current="tracker" />}
            </div>
            {state.error && <p role="alert" className="form-message">{state.error}</p>}
            {missingSelection && state.loaded && <p className="form-help">{state.hasMore ? "The linked project is not among the loaded choices. Load more projects or select one above." : "The linked project is unavailable among your authorized projects. Select an available project explicitly."}</p>}
            {state.loaded && !state.projects.length && !state.error && <p>No authorized research projects. Projects appear here when your active research group has a research paper.</p>}
            {state.hasMore && <button className="button-secondary" type="button" disabled={loading || state.page >= 10000} onClick={() => {
                setLoading(true); setRequest(current => ({ page: state.page + 1, attempt: current.attempt + 1 }));
            }}>Load more projects</button>}
        </section>
        {project && <ResearchProgress key={project.id} paperId={project.id} presentation="student" refreshKey={progressVersion} showReload={false} autoRefresh />}
    </div>;
}
