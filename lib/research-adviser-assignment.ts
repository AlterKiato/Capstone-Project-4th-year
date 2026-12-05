// Presentation helpers; the repository independently validates every submitted group.
export type AssignmentGroup = { id: number; name: string; schoolYear: string; strand: string; section: string; designationId: number | null; revision: number };
export type AssignmentFilters = { schoolYear: string; strand: string; section: string };
export function filterAssignmentGroups(groups: AssignmentGroup[], filters: AssignmentFilters) {
    return groups.filter(g => (!filters.schoolYear || g.schoolYear === filters.schoolYear) && (!filters.strand || g.strand === filters.strand) && (!filters.section || g.section === filters.section));
}
export function defaultAssignmentYear(years: string[], date = new Date()) {
    // The catalog has no current-year flag: prefer the present calendar-year cohort, then latest available.
    const current = `${date.getFullYear()}-${date.getFullYear() + 1}`;
    return years.includes(current) ? current : [...years].sort().reverse()[0] ?? "";
}
export function assignmentChanges(groups: AssignmentGroup[], selected: number[], designationId: number | null) {
    return groups.filter(g => selected.includes(g.id) && g.designationId !== designationId);
}
