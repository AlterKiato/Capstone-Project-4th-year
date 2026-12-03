"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import NavigationIcon from "./navigation-icon";
import ResearchProgressWidget from "./research-progress-widget";
import RevisionWidget from "./revision-widget";
import GroupWorkspaceWidget from "./group-workspace-widget";
import styles from "./student-progress-widgets.module.css";
import { useRouter } from "next/navigation";

type DashboardProject = { id: number; title: string; status: string; submissionCount: number; latestVersion: string | null; groupContext?: string };

export default function StudentProgressWidgets({ projects, initialProjectId, groupOverview, announcement, children }: { projects: DashboardProject[]; initialProjectId?: number; groupOverview: ReactNode; announcement?: ReactNode; children: ReactNode }) {
    const [selected, setSelected] = useState(initialProjectId ?? projects[0]?.id);
    const router = useRouter();
    const project = projects.find(row => row.id === (initialProjectId ?? selected)) ?? projects[0];
    return <div className={styles.widgets}>
        {project ? <section className={styles.projectCard} aria-label="Current project summary">
            <div className={styles.projectHeading}>
                <div>
                    <p className="form-help">Current Research Project</p>
                    <h2>{project.title}</h2>
                    {project.groupContext && <p className={styles.projectCohort}>{project.groupContext}</p>}
                </div>
                <span className="academic-status" data-status={project.status}>{project.status}</span>
            </div>
            {projects.length > 1 && <div className={styles.selector}>
                <label htmlFor="dashboard-progress-project">Switch project</label>
                <select id="dashboard-progress-project" value={project.id} onChange={event => { const next = Number(event.target.value); setSelected(next); router.push(`/dashboard/student?project=${next}`, { scroll: false }); }}>
                    {projects.map(row => <option key={row.id} value={row.id}>{row.title}</option>)}
                </select>
            </div>}
            <div className={styles.projectFooter}>
                <dl className={styles.compactSummary} aria-label="Selected project summary">
                    <div><dt><NavigationIcon name="history" size={16} />Submissions</dt><dd>{project.submissionCount}</dd></div>
                    {project.latestVersion && <div><dt>Latest</dt><dd>{project.latestVersion}</dd></div>}
                </dl>
                <Link className="context-detail" href={`/dashboard/student/submissions?project=${project.id}`}>View submissions <span aria-hidden="true">→</span></Link>
            </div>
        </section> : <section className={styles.projectCard}><h2>No research projects yet</h2><p>Your research project summary will appear here once a project is available.</p><Link className="context-detail" href="/dashboard/student/submissions">View submissions <span aria-hidden="true">→</span></Link></section>}
        {announcement}
        <ResearchProgressWidget key={`progress:${project?.id ?? "none"}`} project={project} />
        {children}
        <div className={styles.secondary}>
            <RevisionWidget project={project} />
            <GroupWorkspaceWidget key={`workspace:${project?.id ?? "none"}`} project={project} />
        </div>
        {groupOverview}
    </div>;
}
