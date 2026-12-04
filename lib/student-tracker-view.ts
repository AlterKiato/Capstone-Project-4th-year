import type { TrackerDirectory } from "@/lib/services/research-tracker.service";

export type StudentTrackerProject = TrackerDirectory["papers"][number];

/** Wait for additional bounded choices before resolving a deep link to a fallback. */
export function selectedStudentTrackerProject(projects: StudentTrackerProject[], requestedId: number | undefined, hasMore: boolean) {
    void hasMore;
    return requestedId === undefined ? projects[0] : projects.find(project => project.id === requestedId);
}

export function appendStudentTrackerProjects(current: StudentTrackerProject[], incoming: StudentTrackerProject[]) {
    return [...new Map([...current, ...incoming].map(project => [project.id, project])).values()];
}
