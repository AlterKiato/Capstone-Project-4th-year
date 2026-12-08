import { ROLE_IDS } from "../auth/roles";
import { type PwaPlatform } from "./platform";

/** Presentation only. Existing services remain the authority for every operation. */
export function specializedRole(roleId: number) { return roleId === ROLE_IDS.ADVISER || roleId === ROLE_IDS.ADMIN; }
export function desktopToolsAvailable(roleId: number, platform: PwaPlatform) {
    return !specializedRole(roleId) || platform === "desktop";
}
export function mobileRouteAvailable(roleId: number, href: string) {
    const url = new URL(href, "https://local.invalid");
    const path = url.pathname.replace(/\/$/, "");
    if (roleId === ROLE_IDS.ADMIN && /^\/dashboard\/admin\/(users|groups|repository|reports|activity-logs)(\/|$)/.test(path)) return false;
    if (roleId === ROLE_IDS.ADVISER) {
        if (/^\/dashboard\/adviser\/(evaluation-criteria|reports)(\/|$)/.test(path)) return false;
        if (/^\/dashboard\/adviser\/submissions\//.test(path)) return false;
        if (path === "/dashboard/adviser/tracker" && ["queue", "templates"].includes(url.searchParams.get("view") ?? "")) return false;
    }
    return true;
}
export function routeAvailable(roleId: number, platform: PwaPlatform, href: string) {
    return desktopToolsAvailable(roleId, platform) || mobileRouteAvailable(roleId, href);
}
