import { requireRole } from "@/lib/auth/authorization";
import { ROLE_IDS } from "@/lib/auth/roles";
import { getUserNotifications } from "@/lib/services/notification.service";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import NotificationList from "@/components/dashboard/notification-list";

export default async function NotificationsPage() {
    const session = await requireRole([ROLE_IDS.STUDENT]);
    const result = await getUserNotifications(session.userId);
    return (
        <main className="dashboard-page notification-page">
            <DashboardHeader title="Notifications" description="View and manage notifications belonging to your account." />
            <section className="dashboard-panel">
                {!result.success || !result.data ? <p role="alert" className="form-message">{result.message}</p> :
                    <NotificationList notifications={result.data} roleId={session.roleId} />}
            </section>
        </main>
    );
}
