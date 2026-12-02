import Link from "next/link";
import styles from "./notification-list.module.css";
import NavigationIcon from "./navigation-icon";
import type { ManagedNotification } from "@/lib/services/notification.service";
import { markNotificationAsReadAction, deleteNotificationAction } from "@/lib/actions/notification.action";

export default function NotificationList({ notifications }: { notifications: ManagedNotification[] }) {
    if (!notifications.length) return <div className={styles.empty}><NavigationIcon name="bell" size={28} /><h2>No notifications yet</h2><p>Updates for your account will appear here.</p></div>;
    return <>
        <p className={styles.summary}>{notifications.length} notifications <span aria-hidden="true">&middot;</span> {notifications.filter(item => !item.isRead).length} unread in this list</p>
        <ul className={styles.records}>
        {notifications.map(notification => <li key={notification.id} data-unread={!notification.isRead || undefined}>
            <article className={styles.entry} aria-labelledby={`notification-${notification.id}`}>
                <div className={styles.content}>
                <div className={styles.heading}>
                <h2 id={`notification-${notification.id}`} className={styles.title}>{notification.title}</h2><span className={styles.state}>{notification.isRead ? "Read" : "Unread"}</span></div>
                <p className={styles.message}>{notification.message}</p>
                {notification.announcementId && <Link href={`/dashboard/announcements?id=${notification.announcementId}`}>Open announcement</Link>}
                <p className={styles.meta}>Received <time dateTime={notification.createdAt.toISOString()}>{notification.createdAt.toLocaleString()}</time></p>
                </div>
                <div className={styles.actions}>
                    {!notification.isRead && <form action={async () => {
                        "use server";
                        await markNotificationAsReadAction(notification.id);
                    }}><button type="submit" aria-label={`Mark as read: ${notification.title}`}><NavigationIcon name="checklist" size={16} />Mark read</button></form>}
                    <form action={async () => {
                        "use server";
                        await deleteNotificationAction(notification.id);
                    }}><button type="submit" className={styles.delete} aria-label={`Delete notification: ${notification.title}`}>Delete</button></form>
                </div>
            </article>
        </li>)}
    </ul></>;
}
