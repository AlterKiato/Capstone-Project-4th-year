import { ROLE_IDS } from "@/lib/auth/roles";

export function notificationHistoryHref(roleId: number): string | null {
    switch (roleId) {
        case ROLE_IDS.ADMIN: return "/dashboard/admin/notifications";
        case ROLE_IDS.ADVISER: return "/dashboard/adviser/notifications";
        case ROLE_IDS.STUDENT: return "/dashboard/student/notifications";
        default: return null;
    }
}

/**
 * Notification titles used by the system.
 *
 * Centralizing notification titles keeps
 * notification messages consistent across
 * application features.
 */
export const NOTIFICATION_TITLE = {
    PROJECT_ARCHIVED: "Research Project Archived",
    SUBMISSION_APPROVED:
        "Research Submission Approved",

    SUBMISSION_REVISION_REQUIRED:
        "Research Submission Revision Required",

    NEW_SUBMISSION:
        "New Research Submission",
} as const;

/**
 * Type representing a valid system notification title.
 */
export type NotificationTitle =
    (typeof NOTIFICATION_TITLE)[keyof typeof NOTIFICATION_TITLE];

/** Fixed destinations only; review text is never parsed for resource IDs. */
export function notificationTarget(notification: { title: string; announcementId?: number | null }, roleId?: number) {
    if (notification.announcementId && Number.isSafeInteger(notification.announcementId) && notification.announcementId > 0)
        return { href: `/dashboard/announcements?id=${notification.announcementId}`, label: "Open announcement" };
    if (roleId === ROLE_IDS.STUDENT && (notification.title === NOTIFICATION_TITLE.SUBMISSION_APPROVED || notification.title === NOTIFICATION_TITLE.SUBMISSION_REVISION_REQUIRED))
        return { href: "/dashboard/student/submissions", label: "View submissions" };
    if (notification.title === NOTIFICATION_TITLE.PROJECT_ARCHIVED) {
        if (roleId === ROLE_IDS.STUDENT) return { href: "/dashboard/student/workspace?tab=projects", label: "Manage projects" };
        if (roleId === ROLE_IDS.ADVISER) return { href: "/dashboard/adviser/groups", label: "View research groups" };
    }
    return null;
}
export function notificationTime(value: string | Date) {
    return new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(value));
}
