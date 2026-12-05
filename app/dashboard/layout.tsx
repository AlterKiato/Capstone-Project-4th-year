import { findCurrentResearchAdviser } from "@/lib/repositories/research-adviser.repository";
import LogoutButton from "@/components/auth/logout-button";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import NotificationProvider from "@/components/dashboard/notification-provider";
import { dashboardLinks } from "@/lib/constants/dashboard-navigation";
import { notificationHistoryHref } from "@/lib/constants/notification";
import { getDashboardAccount } from "@/lib/services/dashboard-account.service";
import { ResearchPushProvider } from "@/components/dashboard/research-push-enrollment";
import { pushConfiguration } from "@/lib/push/config";
import { ROLE_IDS } from "@/lib/auth/roles";
import { DashboardMessaging } from "@/components/dashboard/messaging/messaging-provider";
import { DashboardIdentityProvider } from "@/components/dashboard/dashboard-header";
import { findCurrentMainAdviserId } from "@/lib/repositories/research-supervision.repository";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
    const account = await getDashboardAccount();
    if (!account) return <main className="dashboard-page">
        <h1>Workspace unavailable</h1>
        <p role="alert">Your account access could not be verified. Log out and sign in again, or contact your Admin.</p>
        <LogoutButton />
    </main>;
    let canViewAdviserReports = false;
    if (account.roleId === ROLE_IDS.ADVISER) {
        try {
            canViewAdviserReports = await findCurrentMainAdviserId() === account.id;
        } catch { /* Designation unavailable: hide the presentation-only Reports link. */ }
    }
    const isResearchAdviser = account.roleId === ROLE_IDS.ADVISER && await findCurrentResearchAdviser(account.id).catch(() => null);
    const adviserLinks = dashboardLinks(account.roleId);
    if (isResearchAdviser) adviserLinks.push({ href: "/dashboard/adviser/tracker", label: "Research Tracker", icon: "checklist" });
    const workspace = <DashboardIdentityProvider displayName={account.displayName} roleId={account.roleId}><NotificationProvider historyHref={notificationHistoryHref(account.roleId)}>
        <DashboardShell links={adviserLinks.filter(link => account.roleId !== ROLE_IDS.ADVISER || canViewAdviserReports || isResearchAdviser || !["/dashboard/adviser/groups", "/dashboard/adviser/submissions", "/dashboard/adviser/evaluation-criteria", "/dashboard/adviser/messages"].includes(link.href))} canViewAdviserReports={canViewAdviserReports}>{children}</DashboardShell>
    </NotificationProvider></DashboardIdentityProvider>;
    return account.roleId === ROLE_IDS.STUDENT || account.roleId === ROLE_IDS.ADVISER
        ? <ResearchPushProvider userId={account.id} roleId={account.roleId} expiresAt={account.expiresAt} configured={pushConfiguration().available}>
            <DashboardMessaging userId={account.id} roleId={account.roleId} expiresAt={account.expiresAt}>{workspace}</DashboardMessaging>
        </ResearchPushProvider>
        : workspace;
}
