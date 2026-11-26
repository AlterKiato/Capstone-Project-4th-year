"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isDashboardLinkActive, type DashboardLink } from "@/lib/constants/dashboard-navigation";
import { MessageNavigationBadge, unreadLabel, useMessageUnread } from "./messaging/unread-indicators";
import NavigationIcon from "./navigation-icon";

type DashboardNavigationProps = {
    links: DashboardLink[];
    onNavigate?: () => void;
};

export default function DashboardNavigation({ links, onNavigate }: DashboardNavigationProps) {
    const pathname = usePathname(), unread = useMessageUnread();
    return (
        <nav aria-label="Dashboard pages">
            {links.map(link => {
                const { href, label, icon } = link;
                return (
                    <Link key={href} href={href} prefetch={false} aria-label={icon === "messages" && unread?.totalUnread ? `${label}, ${unreadLabel(unread.totalUnread)}` : label} title={label} onNavigate={onNavigate}
                        aria-current={isDashboardLinkActive(pathname, link) ? "page" : undefined}>
                        <NavigationIcon name={icon} /><span>{label}</span>{icon === "messages" && <MessageNavigationBadge />}
                    </Link>
                );
            })}
        </nav>
    );
}
