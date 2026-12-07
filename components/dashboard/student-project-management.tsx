"use client";
import { useState } from "react";
import Link from "next/link";
import { mayArchiveProject } from "@/lib/project-archive";
import ProjectArchiveControl from "./project-archive-control";
import shared from "./student-ui.module.css";
import styles from "./student-project-management.module.css";
import NavigationIcon from "./navigation-icon";

export type ManagedStudentProject = { id: number; groupId: number; title: string; status: string; archivedAt: string | null };

/** The server supplies current group authority; every mutation rechecks it independently. */
export default function StudentProjectManagement({ projects, leaderGroups, selectedProjectId }: { projects: ManagedStudentProject[]; leaderGroups: number[]; selectedProjectId?: number }) {
    const [archived, setArchived] = useState(false);
    const visible = projects.filter(project => Boolean(project.archivedAt) === archived);
    return <section className={`dashboard-panel ${styles.panel}`} aria-labelledby="manage-projects-heading">
        <h2 id="manage-projects-heading">Manage Projects</h2>
        <p className={styles.help}>Group Leaders archive Draft or Approved projects; Leaders or the Main Adviser restore archived ones.</p>
        <div className={styles.filters} role="group" aria-label="Project lifecycle">
            {[false, true].map(value => <button key={String(value)} type="button" aria-pressed={archived === value} onClick={() => setArchived(value)}>
                {value ? "Archived" : "Active"} ({projects.filter(project => Boolean(project.archivedAt) === value).length})
            </button>)}
        </div>
        <p role="status" className={styles.srOnly}>{visible.length} {archived ? "archived" : "active"} {visible.length === 1 ? "project" : "projects"}</p>
        {!visible.length && <p>{archived ? "No archived research projects." : "No active research projects. Check Archived for preserved history and restoration."}</p>}
        <ul className={styles.list}>
            {visible.map(project => {
                const allowed = leaderGroups.includes(project.groupId);
                return <li key={project.id}>
                    <div className={styles.details}>
                        <h3>{project.title}</h3>
                        <div className={styles.badges}><span className={shared.badge}><span className={styles.srOnly}>Academic status: </span>{project.status}</span><span className={styles.lifecycle}>{project.archivedAt ? "Archived · Read-only" : "Active project"}</span>{selectedProjectId === project.id && <span className={styles.lifecycle}>Currently selected</span>}</div>
                        {!project.archivedAt && !mayArchiveProject(project.status) && <p className={styles.help}>Only Draft or Approved projects can be archived.</p>}
                    </div>
                    <div className={styles.actions}>
                        <Link href={`/dashboard/student/submissions?project=${project.id}`} aria-label={project.archivedAt ? "View history" : "View research"} title={project.archivedAt ? "View history" : "View research"}><NavigationIcon name="eye" size={18} /></Link>
                        <ProjectArchiveControl project={project} allowed={allowed} selected={selectedProjectId === project.id} />
                    </div>
                </li>;
            })}
        </ul>
        {visible.some(project => !leaderGroups.includes(project.groupId)) && <p className={styles.help}>{archived ? "Ask your Group Leader or Main Adviser to restore projects you do not lead." : "Group Leader permission is required to archive projects you do not lead."}</p>}
        {!archived && visible.some(project => mayArchiveProject(project.status)) && <p className={styles.help}>Finish or cancel open PDF uploads and complete any pending manuscript review before archiving.</p>}
    </section>;
}
