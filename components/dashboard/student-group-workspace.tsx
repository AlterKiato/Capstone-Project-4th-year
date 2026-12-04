"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { NotesBoard, TaskBoard, WorkspaceResult } from "@/lib/workspace/contract";
import type { TaskProject } from "@/lib/workspace/task-board-view";
import { workspaceHref, type WorkspaceTab } from "@/lib/workspace/workspace-view";
import StudentTaskBoard from "./student-task-board";
import StudentResearchNotes from "./student-research-notes";
import shared from "./student-ui.module.css";
import styles from "./student-research-notes.module.css";
import { confirmResearchNavigation } from "@/lib/utils/research-navigation";
import StudentProjectLinks from "./student-project-links";
import { useStudentActiveProject } from "@/lib/hooks/use-student-active-project";
import StudentActiveProjectMemory from "./student-active-project-memory";
import StudentProjectManagement, { type ManagedStudentProject } from "./student-project-management";

export default function StudentGroupWorkspace({ studentId, projects, leaderGroups, project, invalidProject, tab, deletedOnly, board, notes }: {
    studentId: number;
    projects: ManagedStudentProject[]; leaderGroups: number[]; project: TaskProject | null; invalidProject: boolean; tab: WorkspaceTab; deletedOnly: boolean;
    board: WorkspaceResult<TaskBoard> | null; notes: WorkspaceResult<NotesBoard> | null;
}) {
    const router = useRouter();
    const { switching, switchProject } = useStudentActiveProject(studentId);
    const [pending, startTransition] = useTransition();
    const [childBusy, setChildBusy] = useState(false);
    const tabs = useRef<(HTMLButtonElement | null)[]>([]);
    const focusTab = useRef<number | null>(null);
    const blocked = pending || childBusy || switching;
    const choices = ["tasks", "notes", "projects"] as const;
    useEffect(() => {
        if (!pending && focusTab.current !== null) {
            tabs.current[focusTab.current]?.focus(); focusTab.current = null;
        }
    }, [pending, tab]);
    return <>
        <StudentActiveProjectMemory studentId={studentId} projectId={project?.archivedAt ? undefined : project?.id} />
        {!projects.some(item => !item.archivedAt) && <p className="research-notice">No active research projects remain. Open Manage Projects to view archived history or restore a project if you are the Group Leader.</p>}
        {tab !== "projects" && project?.archivedAt && <p className="research-notice">Archived project - Tasks and Notes are read-only.</p>}
        {tab !== "projects" && project && <StudentProjectLinks paperId={project.id} current="workspace" archived={Boolean(project.archivedAt)} />}
        {tab !== "projects" && projects.some(item => !item.archivedAt) && <div className={`${shared.toolbar} ${styles.projectToolbar}`}><div className={shared.selector}>
            <label htmlFor="workspace-project">Research project</label>
            <select id="workspace-project" value={project?.archivedAt ? "" : project?.id ?? ""} disabled={blocked} aria-busy={switching} onChange={event => {
                const id = Number(event.target.value);
                if (projects.some(item => item.id === id)) void switchProject(id, () => startTransition(() => router.push(workspaceHref(id, tab, deletedOnly))));
            }}>
                {(!project || project.archivedAt) && <option value="" disabled>Choose a research project</option>}
                {projects.filter(item => !item.archivedAt).map(item => <option key={item.id} value={item.id}>{item.title}{item.archivedAt ? " (Archived - Read-only)" : ""}</option>)}
            </select>
        </div></div>}
        <div role="tablist" aria-label="Group workspace" className={styles.tabs}>
            {choices.map((choice, index) => <button key={choice} ref={element => { tabs.current[index] = element; }} type="button" role="tab"
                id={`workspace-${choice}-tab`} aria-controls={`workspace-${choice}-panel`} aria-selected={tab === choice} tabIndex={tab === choice ? 0 : -1}
                disabled={blocked} onClick={() => {
                    if (choice !== tab && confirmResearchNavigation()) { focusTab.current = index; startTransition(() => router.push(workspaceHref(project?.id ?? null, choice))); }
                }} onKeyDown={event => {
                    const next = event.key === "ArrowRight" ? (index + 1) % choices.length : event.key === "ArrowLeft" ? (index + choices.length - 1) % choices.length : event.key === "Home" ? 0 : event.key === "End" ? choices.length - 1 : null;
                    if (next !== null) { event.preventDefault(); tabs.current[next]?.focus(); }
                }}>{choice === "tasks" ? "Tasks" : choice === "notes" ? "Notes" : "Manage Projects"}</button>)}
        </div>
        <p role="status" className={styles.notice}>{pending ? "Loading workspace…" : ""}</p>
        {choices.map(choice => <div key={choice} role="tabpanel" id={`workspace-${choice}-panel`} aria-labelledby={`workspace-${choice}-tab`} hidden={choice !== tab}>
            {choice === tab && (tab === "projects" ? <StudentProjectManagement projects={projects} leaderGroups={leaderGroups} selectedProjectId={project?.id} /> : tab === "tasks" ? <StudentTaskBoard projects={projects} project={project} invalidProject={invalidProject} board={board}
                hideProjectSelector navigationBusy={pending} onBusyChange={setChildBusy} /> :
                <StudentResearchNotes key={String(deletedOnly)} project={project} invalidProject={invalidProject} result={notes} deletedOnly={deletedOnly} navigationBusy={pending} onBusyChange={setChildBusy} />)}
        </div>)}
    </>;
}
