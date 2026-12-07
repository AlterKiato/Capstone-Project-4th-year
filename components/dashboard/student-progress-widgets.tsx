"use client";

import type { ReactNode } from "react";
import { useResearchLocation } from "@/lib/hooks/use-research-location";
import { useStudentActiveProject } from "@/lib/hooks/use-student-active-project";
import StudentActiveProjectMemory from "./student-active-project-memory";
import Link from "next/link";
import NavigationIcon from "./navigation-icon";
import AcademicIllustration from "./academic-illustration";
import illusStyles from "./academic-illustration.module.css";
import ResearchProgressWidget from "./research-progress-widget";
import RevisionWidget from "./revision-widget";
import GroupWorkspaceWidget from "./group-workspace-widget";
import styles from "./student-progress-widgets.module.css";
import { useRouter } from "next/navigation";

type DashboardProject = { id: number; title: string; status: string; submissionCount: number; latestVersion: string | null; groupContext?: string };

export default function StudentProgressWidgets({ studentId, projects, initialProjectId, hasGroup, groupOverview, announcement, children }: { studentId: number; projects: DashboardProject[]; initialProjectId?: number; hasGroup: boolean; groupOverview: ReactNode; announcement?: ReactNode; children: ReactNode }) {
    const { switching, switchProject } = useStudentActiveProject(studentId);
    const location = useResearchLocation();
    const requestedValues = location ? new URL(location).searchParams.getAll("project") : [];
    const requested = requestedValues.length > 1 ? "invalid" : requestedValues[0] ?? (initialProjectId === undefined ? undefined : String(initialProjectId));
    const router = useRouter();
    const project = requested === undefined ? projects[0] : /^[1-9][0-9]*$/.test(requested) ? projects.find(row => String(row.id) === requested) : undefined;
    return <div className={styles.widgets}>
        <StudentActiveProjectMemory studentId={studentId} projectId={project?.id} />
        {requested !== undefined && !project && <p role="alert">The linked project is unavailable. <Link href="/dashboard/student">Choose from your available projects</Link>.</p>}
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
                <select id="dashboard-progress-project" value={project.id} disabled={switching} aria-busy={switching} onChange={event => { const next = Number(event.target.value); void switchProject(next, () => router.push(`/dashboard/student?project=${next}`, { scroll: false })); }}>
                    {projects.map(row => <option key={row.id} value={row.id}>{row.title}</option>)}
                </select>
            </div>}
            <div className={styles.projectFooter}>
                <dl className={styles.compactSummary} aria-label="Selected project summary">
                    <div><dt><NavigationIcon name="history" size={16} />Submissions</dt><dd>{project.submissionCount}</dd></div>
                    {project.latestVersion && <div><dt>Latest</dt><dd>{project.latestVersion}</dd></div>}
                </dl>
                <div className={illusStyles.decorativeRow}>
                    <Link className="context-detail" href={`/dashboard/student/submissions?project=${project.id}`}>View submissions <span aria-hidden="true">→</span></Link>
                    <AcademicIllustration variant="manuscript-folio" className={illusStyles.decorativeSlot} />
                </div>
            </div>
        </section> : <section className={styles.projectCard}><div className={illusStyles.decorativeRow}><div><h2>{hasGroup ? "No research projects yet" : "Awaiting group assignment"}</h2><p>{hasGroup ? "Create your group’s research project in Research Submissions to get started." : "Your Main Adviser must assign you to an active research group before you can create a project."}</p><Link className="context-detail" href={hasGroup ? "/dashboard/student/submissions" : "/dashboard/student/group"}>{hasGroup ? "Create a research project" : "View My Group"} <span aria-hidden="true">→</span></Link></div><AcademicIllustration variant="archive-seal" className={illusStyles.decorativeSlot} /></div></section>}
        <div className={styles.overview}>
            <ResearchProgressWidget key={`progress:${project?.id ?? "none"}`} project={project} />
            <RevisionWidget project={project} />
            <GroupWorkspaceWidget key={`workspace:${project?.id ?? "none"}`} project={project} />
        </div>
        <div className={styles.supporting}>
            {children}
            {announcement}
        </div>
        {groupOverview}
    </div>;
}
