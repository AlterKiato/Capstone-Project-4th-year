export const ACTIVE_PROJECT_COOKIE = "thesishs-student-project";
type Target = string | string[] | undefined;
const positiveId = (value: string) => /^[1-9]\d*$/.test(value) && Number(value) <= 2147483647 ? Number(value) : undefined;

/** A browser preference is never authority. Explicit links retain their own validation. */
export function activeProjectTarget(studentId: number, projects: { id: number; archivedAt?: unknown }[], explicit: Target, saved?: string): Target {
    if (explicit !== undefined) return explicit;
    projects = projects.filter(project => !project.archivedAt);
    const parts = saved?.split(":");
    const remembered = parts?.length === 2 && positiveId(parts[0]) === studentId ? positiveId(parts[1]) : undefined;
    return String(projects.find(project => project.id === remembered)?.id ?? projects[0]?.id ?? "") || undefined;
}

/** Stamp implicit entries so Back/Forward can restore the project originally shown. */
export function activeProjectUrl(location: URL, projectId: number) {
    const url = new URL(location);
    const parameter = url.pathname === "/dashboard/student/tracker" ? "paper"
        : ["/dashboard/student", "/dashboard/student/submissions", "/dashboard/student/workspace"].includes(url.pathname) ? "project" : null;
    if (parameter && !url.searchParams.has(parameter)) url.searchParams.set(parameter, String(projectId));
    return url;
}
