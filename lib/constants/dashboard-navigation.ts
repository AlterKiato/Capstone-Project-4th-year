import { ROLE_IDS } from "@/lib/auth/roles";

export type NavigationIcon = "home" | "document" | "group" | "book" | "bell" | "users" | "report" | "guide" | "menu" | "close" | "collapse" | "logout" | "settings" | "checklist" | "history" | "messages" | "eye" | "pencil" | "copy" | "archive" | "restore" | "refresh" | "chevron-down" | "chevron-up" | "minus" | "send" | "maximize" | "download" | "arrow-left" | "arrow-right" | "filter";
export type DashboardLink = { href: string; label: string; icon: NavigationIcon; exact?: boolean; bottomLabel?: string; bottomOrder?: number };
export const EVALUATION_CRITERIA_HREF = "/dashboard/adviser/evaluation-criteria";

// Presentation only; Reports independently verifies current designation server-side.
export function withAdviserReports(links: DashboardLink[], roleId: number, canViewAdviserReports = false): DashboardLink[] {
    const href = "/dashboard/adviser/reports";
    if (roleId !== ROLE_IDS.ADVISER || canViewAdviserReports !== true) return links;
    const withReports: DashboardLink[] = links.some(link => link.href === href) ? links : [...links, { href, label: "Reports", icon: "report" }];
    return withReports.some(link => link.href === "/dashboard/adviser/tracker") ? withReports
        : [...withReports, { href: "/dashboard/adviser/tracker", label: "Research Tracker", icon: "checklist" }];
}

// Presentation metadata only. The server still supplies the authorized role's links.
export function mobileNavigation(links: DashboardLink[]) {
    const primary = links.filter(link => link.bottomLabel !== undefined).sort((a, b) => (a.bottomOrder ?? 0) - (b.bottomOrder ?? 0));
    return { primary, secondary: links.filter(link => link.bottomLabel === undefined) };
}

export function isDashboardLinkActive(pathname: string, link: DashboardLink) {
    return pathname === link.href || (!link.exact && pathname.startsWith(`${link.href}/`));
}

export function dashboardDestination(roleId: number): string | null {
    switch (roleId) {
        case ROLE_IDS.STUDENT: return "/dashboard/student";
        case ROLE_IDS.ADVISER: return "/dashboard/adviser";
        case ROLE_IDS.ADMIN: return "/dashboard/admin";
        default: return null;
    }
}

export function dashboardLinks(roleId: number): DashboardLink[] {
    const announcements: DashboardLink = { href: "/dashboard/announcements", label: "Announcements", icon: "bell", exact: true };
    const repository: DashboardLink = { href: "/dashboard/repository", label: "Browse Repository", icon: "book" };
    const guide: DashboardLink = { href: "/dashboard/guide", label: "System Guide", icon: "guide" };
    const settings: DashboardLink = { href: "/dashboard/settings", label: "Settings", icon: "settings", exact: true };
    const destination = dashboardDestination(roleId);
    const home: DashboardLink = { href: destination ?? "/dashboard", label: "Dashboard", icon: "home", exact: true,
        ...(destination ? { bottomLabel: "Dashboard", bottomOrder: 0 } : {}) };
    switch (roleId) {
        case ROLE_IDS.STUDENT: return [home,
            { href: "/dashboard/student/tracker", label: "Research Tracker", icon: "checklist", exact: true },
            { href: "/dashboard/student/submissions", label: "My Research & Submissions", icon: "document", bottomLabel: "Submissions", bottomOrder: 1 },
            { href: "/dashboard/student/workspace", label: "Group Workspace", icon: "group", bottomLabel: "Workspace", bottomOrder: 2 },
            { href: "/dashboard/student/group", label: "My Group", icon: "users", exact: true },
            { href: "/dashboard/student/messages", label: "Messages", icon: "messages", exact: true },
            announcements, repository, guide, settings];
        case ROLE_IDS.ADVISER: return [home,
            { href: "/dashboard/adviser/groups", label: "Research Groups", icon: "group", bottomLabel: "Groups", bottomOrder: 2 },
            { href: "/dashboard/adviser/submissions", label: "Review Submissions", icon: "document", bottomLabel: "Submissions", bottomOrder: 1 },
            { href: EVALUATION_CRITERIA_HREF, label: "Evaluation Criteria", icon: "checklist", exact: true },
            { href: "/dashboard/adviser/messages", label: "Messages", icon: "messages", exact: true },
            announcements, repository, guide, settings];
        case ROLE_IDS.ADMIN: return [home,
            { href: "/dashboard/admin/users", label: "Manage Users", icon: "users", bottomLabel: "Users", bottomOrder: 1 },
            { href: "/dashboard/admin/groups", label: "Manage Groups", icon: "group", bottomLabel: "Groups", bottomOrder: 2 },
            { href: "/dashboard/admin/repository", label: "Repository Management", icon: "document", bottomLabel: "Repository", bottomOrder: 3 },
            { href: "/dashboard/admin/reports", label: "Reports", icon: "report" },
            { href: "/dashboard/admin/activity-logs", label: "Activity Logs", icon: "history" }, repository,
            announcements, guide, settings];
        case ROLE_IDS.PANEL: return [home, announcements, repository, settings];
        default: return [];
    }
}
