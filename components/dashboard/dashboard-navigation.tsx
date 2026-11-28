"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isDashboardLinkActive, type DashboardLink } from "@/lib/constants/dashboard-navigation";
import { MessageNavigationBadge, unreadLabel, useMessageUnread } from "./messaging/unread-indicators";
import NavigationIcon from "./navigation-icon";
import styles from "./dashboard-shell.module.css";

type DashboardNavigationProps = {
    links: DashboardLink[];
    onNavigate?: () => void;
};

export default function DashboardNavigation({ links, onNavigate }: DashboardNavigationProps) {
    const pathname = usePathname(), unread = useMessageUnread();
    const sections = [
        { label: links.some(link => link.href.startsWith("/dashboard/admin")) ? "Administration" : "Workspace", links: links.filter(link => !["book", "guide", "settings"].includes(link.icon)) },
        { label: "Resources", links: links.filter(link => ["book", "guide"].includes(link.icon)) },
        { label: "Preferences", links: links.filter(link => link.icon === "settings") },
    ];
    return (
        <nav aria-label="Dashboard pages">
            {sections.filter(section => section.links.length > 0).map(section => <div className={styles.navGroup} role="group" aria-label={section.label} key={section.label}>
                <p className={styles.navGroupTitle} aria-hidden="true">{section.label}</p>
                {section.links.map(link => {
                const { href, label, icon } = link;
                return (
                    <Link key={href} href={href} prefetch={false} aria-label={icon === "messages" && unread?.totalUnread ? `${label}, ${unreadLabel(unread.totalUnread)}` : label} title={label} onNavigate={onNavigate}
                        aria-current={isDashboardLinkActive(pathname, link) ? "page" : undefined}>
                        <NavigationIcon name={icon} /><span>{label}</span>{icon === "messages" && <MessageNavigationBadge />}
                    </Link>
                );
                })}
            </div>)}
        </nav>
    );
}
