export type TrackerLocation = { view?: "overview" | "queue" | "templates"; page?: number; schoolYear?: string; strand?: string; section?: string; archived?: boolean; paper?: number; milestone?: number;
    sortBy?: "paper" | "verified" | "overdue" | "awaiting"; sortDirection?: "asc" | "desc" };
export function trackerHref(value: TrackerLocation) {
    const query = new URLSearchParams();
    for (const [key, item] of Object.entries(value)) if (item !== undefined && item !== "" && item !== false) query.set(key, String(item));
    return `/dashboard/adviser/tracker${query.size ? `?${query}` : ""}`;
}
export function safeTrackerReturn(value: unknown) {
    if (typeof value !== "string" || value.length > 2048) return undefined;
    try {
        const url = new URL(value, "https://local.invalid");
        return url.origin === "https://local.invalid" && url.pathname === "/dashboard/adviser/tracker" ? url.pathname + url.search : undefined;
    } catch { return undefined; }
}
