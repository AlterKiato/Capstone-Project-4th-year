import type { RepositorySearchCriteria } from "@/types/repository";

/** Build only the repository's supported criteria; never accept a navigation URL. */
export function repositoryHref(criteria: RepositorySearchCriteria, page = criteria.page) {
    const params = new URLSearchParams();
    for (const key of ["search", "category", "schoolYear", "strand"] as const) {
        if (criteria[key]) params.set(key, criteria[key]);
    }
    if (page > 1) params.set("page", String(page));
    const query = params.toString();
    return `/dashboard/repository${query ? `?${query}` : ""}`;
}
