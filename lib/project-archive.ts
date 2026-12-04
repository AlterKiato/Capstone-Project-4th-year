/** Archive lifecycle is independent of academic status and individual browser preferences. */
export function activeProjects<T extends { archivedAt?: unknown }>(projects: T[]): T[] {
    return projects.filter(project => !project.archivedAt);
}
export function mayArchiveProject(status: string) { return status === "Draft" || status === "Approved"; }
